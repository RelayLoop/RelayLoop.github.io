// Shared timing model for the demo animation and the schedule figure.
// Segment times (ms) are an A100 profile of the compiled engine (8-row block, CUDA graphs), scaled from the
// per-segment H100 profile in NOTES Q22 to the A100 totals in NOTES Q24. With them a block of single-GPU
// DFlash2 SD costs 20.2 ms (measured 20.3) and an RelayLoop block 12.55 ms on a hit / +8.45 ms on a miss
// (measured: 12.6 ms verify on GPU A, ~7.7 ms recompute on GPU B, 14.4 ms mean at a 0.78 hit rate).
(function () {
  const SEG = {
    draft: 2.05,     // DFlash2 drafter, one 8-token block
    prelude: 2.10,   // pre-loop layers (layers 0-5)
    p1: 3.80,        // loop iteration 1 (layers 6-17)
    p2: 4.75,        // loop iteration 2 (with message gate)
    p3: 4.75,        // loop iteration 3
    coda: 2.55,      // post-loop layers (layers 18-23) + LM head (also the cost of an early exit)
    write: 0.20,     // drafter context write
    ship: 0.50,      // send the next block's loop-1 hidden states (~23 KB) from GPU B to GPU A
  };

  // Stage palette shared by every diagram: lavender = prepare, blue ramp = loops, apricot = readouts.
  const STAGE = {
    draft:   { name: "Draft",            color: "#cdc8f6", ink: "#312a6b" },
    prelude: { name: "Pre-loop",         color: "#9d95e8", ink: "#ffffff" },
    p1:      { name: "Loop 1",           color: "#a5c8fb", ink: "#123463" },
    p2:      { name: "Loop 2",           color: "#5b92f3", ink: "#ffffff" },
    p3:      { name: "Loop 3",           color: "#345fc9", ink: "#ffffff" },
    review:  { name: "Early exit",       color: "#fad09c", ink: "#5a340a" },
    coda:    { name: "Post-loop + head", color: "#f0a05f", ink: "#ffffff" },
  };

  /** Single-GPU block SD: every block runs draft -> prelude -> pass 1..3 -> coda serially. */
  function plainSchedule(nBlocks) {
    const segs = [];
    let t = 0;
    for (let b = 0; b < nBlocks; b++) {
      for (const k of ["draft", "prelude", "p1", "p2", "p3", "coda"]) {
        segs.push({ lane: "single", kind: k, block: b, t0: t, t1: t + SEG[k] });
        t += SEG[k];
      }
      t += SEG.write;
    }
    return { segs, end: t };
  }

  /**
   * RelayLoop, split point s = 1. GPU A verifies block k (passes 2-3 + coda). Meanwhile GPU B reviews block k at
   * pass-1 depth, drafts block k+1 from the predicted (cut, anchor) and runs its prelude + pass 1 into a shadow
   * cache. Hit: ship block k+1 to A right after A's verdict. Miss: B rebuilds block k+1 from the verdict.
   */
  function splitSchedule(hits) {
    const segs = [], events = [];
    let a = 0;
    for (let k = 0; k < hits.length; k++) {
      const v = a + SEG.p2 + SEG.p3 + SEG.coda;
      segs.push({ lane: "A", kind: "p2", block: k, t0: a, t1: a + SEG.p2 });
      segs.push({ lane: "A", kind: "p3", block: k, t0: a + SEG.p2, t1: a + SEG.p2 + SEG.p3 });
      segs.push({ lane: "A", kind: "coda", block: k, t0: a + SEG.p2 + SEG.p3, t1: v });
      let t = a;
      for (const kk of ["review", "draft", "prelude", "p1"]) {
        const d = kk === "review" ? SEG.coda : SEG[kk];
        segs.push({ lane: "B", kind: kk, block: k + 1, t0: t, t1: t + d, speculative: true, wasted: !hits[k] });
        t += d;
      }
      let ready = v;
      if (!hits[k]) {
        let r = v;
        for (const kk of ["draft", "prelude", "p1"]) {
          segs.push({ lane: "B", kind: kk, block: k + 1, t0: r, t1: r + SEG[kk], recompute: true });
          r += SEG[kk];
        }
        ready = r;
      }
      events.push({ block: k, verdict: v, hit: hits[k], ship0: ready, ship1: ready + SEG.ship });
      a = ready + SEG.ship;
    }
    return { segs, events, end: a };
  }

  /** Commit times for the race: returns [{t, n}] = cumulative pieces committed at simulated time t (ms). */
  function commitsAR(nPieces, msPerToken) {
    const out = [];
    for (let i = 0; i < nPieces; i++) out.push({ t: (i + 1) * msPerToken, n: i + 1, block: [i, i + 1] });
    return out;
  }

  function commitsBlocks(rounds, nPieces, blockMs) {
    const out = [];
    let t = 0, n = 0;
    for (let k = 0; k < rounds.length && n < nPieces; k++) {
      t += blockMs(rounds[k], k);
      const n0 = n;
      n = Math.min(nPieces, n + rounds[k].j + 1);
      out.push({ t, n, block: [n0, n], hit: rounds[k].hit });
    }
    return out;
  }

  // Batch-2 (C = 2 concurrent requests) A100 segment profile calibrated to M13 equal-weight 6-benchmark means:
  //   DFlash2 (DP=2): 374.7 tok/s -> 20.35 ms/block per GPU (GPU A serves Req 1, GPU B serves Req 2 -> 2 blocks / 20.35 ms)
  //   SSD (C=2, B=2): 344.4 tok/s -> 19.85 ms hit (+4.80 ms to redraft and rerun the pre-loop on a miss) per 2-block step
  //   RelayLoop (C=2, B=2): 434.2 tok/s -> 14.85 ms hit on GPU A (+0.55 ms ship; 12.60 ms lookahead on GPU B; +9.45 ms miss)
  const SEG_B2 = {
    draft: 2.25,
    prelude: 2.55,
    p1: 4.65,
    p2: 5.85,
    p3: 5.85,
    coda: 3.15,
    ship: 0.55,
    ssdShip: 0.35,
  };

  /** DFlash2 (DP=2) at C = 2: GPU A serves Req 1 (B=1) and GPU B serves Req 2 (B=1) in parallel. */
  function plainScheduleC2(nBlocksPerGpu) {
    const segs = [], events = [];
    let t = 0;
    const write = 0.35; // 20.35 ms total per block matching M13 C=2
    for (let b = 0; b < nBlocksPerGpu; b++) {
      let cur = t;
      for (const k of ["draft", "prelude", "p1", "p2", "p3", "coda"]) {
        segs.push({ lane: "dp0", kind: k, block: b, t0: cur, t1: cur + SEG[k] });
        segs.push({ lane: "dp1", kind: k, block: b, t0: cur, t1: cur + SEG[k] });
        cur += SEG[k];
      }
      events.push({ verdict: cur, n: 2 * (b + 1) });
      t = cur + write;
    }
    return { segs, events, end: t };
  }

  /**
   * SSD at C = 2, as benchmarked (code/M13_full_decode_matrix/ssd13.py): GPU A runs all three loops + post-loop. Its
   * loop-1 state goes to GPU B, which runs the early exit, drafts the next blocks and runs their pre-loop layers.
   */
  function ssdScheduleC2(hits) {
    const S = SEG_B2, segs = [], events = [];
    let a = 0;
    for (let k = 0; k < hits.length; k++) {
      let ta = a;
      for (const kk of ["p1", "p2", "p3", "coda"]) {
        segs.push({ lane: "ssdA", kind: kk, block: k, t0: ta, t1: ta + S[kk] });
        ta += S[kk];
      }
      const v = ta;
      let t = a + S.p1 + S.ssdShip;
      for (const kk of ["review", "draft", "prelude"]) {
        const d = kk === "review" ? S.coda : S[kk];
        segs.push({ lane: "ssdB", kind: kk, block: k + 1, t0: t, t1: t + d, speculative: true, wasted: !hits[k] });
        t += d;
      }
      let ready = v;
      if (!hits[k]) {
        for (const kk of ["draft", "prelude"]) {
          segs.push({ lane: "ssdB", kind: kk, block: k + 1, t0: ready, t1: ready + S[kk], recompute: true });
          ready += S[kk];
        }
      }
      events.push({ verdict: v, n: 2 * (k + 1), hit: hits[k], ship0: ready, ship1: ready + S.ssdShip });
      a = ready + S.ssdShip;
    }
    return { segs, events, end: a };
  }

  /**
   * RelayLoop at C = 2 with asynchronous verification and fixed roles. misses[k] is the request (0 or 1) whose
   * prediction fails at step k, or null. The next step then verifies only the other request on GPU A, while GPU B
   * looks ahead for that one and rebuilds the missed one in the same batch. seg.req marks work for one request only.
   */
  function asyncScheduleC2(misses) {
    const segs = [], events = [];
    let a = 0, n = 0, solo = null;             // solo: the only request ready for verification at this step
    for (let k = 0; k < misses.length; k++) {
      const one = solo !== null, S = one ? SEG : SEG_B2, missed = misses[k];
      if (one && missed !== null) throw new Error("a miss on a single-request step is not modeled");
      let v = a;
      for (const kind of ["p2", "p3", "coda"]) {
        segs.push({ lane: "A", kind, block: k, t0: v, t1: v + S[kind], req: solo });
        v += S[kind];
      }
      let t = a;
      for (const kind of ["review", "draft", "prelude", "p1"]) {
        const seg = { lane: "B", kind, block: k + 1, t0: t, t1: t + (kind === "review" ? S.coda : SEG_B2[kind]), req: null };
        if (one) {
          segs.push({ ...seg, req: solo, speculative: true });
          if (kind !== "review") segs.push({ ...seg, req: 1 - solo, recompute: true });
        } else if (missed !== null) {
          segs.push({ ...seg, req: 1 - missed, speculative: true }, { ...seg, req: missed, speculative: true, wasted: true });
        } else {
          segs.push({ ...seg, speculative: true });
        }
        t = seg.t1;
      }
      n += one ? 1 : 2;
      const ready = Math.max(v, t);
      events.push({ verdict: v, n, hit: missed === null, req: missed, ship0: ready, ship1: ready + SEG_B2.ship });
      a = ready + SEG_B2.ship;
      solo = missed === null ? null : 1 - missed;
    }
    return { segs, events, end: a };
  }

  window.Schedule = {
    SEG, SEG_B2, STAGE,
    plainSchedule, splitSchedule,
    plainScheduleC2, ssdScheduleC2, asyncScheduleC2,
    commitsAR, commitsBlocks,
  };
})();
