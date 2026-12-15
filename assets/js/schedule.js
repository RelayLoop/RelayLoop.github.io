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

  // Softened Apple HIG palette matching the HybridCache editorial figure system
  const STAGE = {
    draft: { name: "Draft", color: "#58A85A", ink: "#ffffff" },          // Soft Apple Green (DFlash2 drafter)
    prelude: { name: "Pre-loop", color: "#7CCBFF", ink: "#0A345C" },     // Blue ramp: Bright Sky
    p1: { name: "Loop 1", color: "#4C86F2", ink: "#ffffff" },            // Blue ramp: Brand Blue
    p2: { name: "Loop 2", color: "#4C86F2", ink: "#ffffff" },
    p3: { name: "Loop 3", color: "#4C86F2", ink: "#ffffff" },
    coda: { name: "Post-loop + head", color: "#123278", ink: "#ffffff" },// Blue ramp: Deep Navy
    review: { name: "Early exit", color: "#EB8F44", ink: "#ffffff" },    // Warm Orange (Early exit)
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
   * SSD-style, split point s = 0: GPU A runs prelude + passes 1..3 + coda; GPU B only drafts the next block ahead
   * (~10% of a step) and sits idle for the rest of verification. On a miss, B redrafts from A's verdict.
   */
  function ssdSchedule(hits) {
    const segs = [], events = [];
    let a = 0;
    const handoff = 0.25;
    for (let k = 0; k < hits.length; k++) {
      let ta = a;
      for (const kk of ["prelude", "p1", "p2", "p3", "coda"]) {
        segs.push({ lane: "ssdA", kind: kk, block: k, t0: ta, t1: ta + SEG[kk] });
        ta += SEG[kk];
      }
      const v = ta;
      segs.push({ lane: "ssdB", kind: "draft", block: k + 1, t0: a, t1: a + SEG.draft, speculative: true, wasted: !hits[k] });
      let ready = v;
      if (!hits[k]) {
        segs.push({ lane: "ssdB", kind: "draft", block: k + 1, t0: v, t1: v + SEG.draft, recompute: true });
        ready = v + SEG.draft;
      }
      events.push({ block: k, verdict: v, hit: hits[k], ship0: ready, ship1: ready + handoff });
      a = ready + handoff;
    }
    return { segs, events, end: a };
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
  //   SSD (C=2, B=2): 344.4 tok/s -> ~21.85 ms hit (+2.25 ms miss redraft) per 2-block step
  //   RelayLoop (C=2, B=2): 432.5 tok/s -> 14.85 ms hit on GPU A (+0.55 ms ship; 12.60 ms lookahead on GPU B; +9.45 ms miss)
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
      events.push({ block: b, verdict: cur });
      t = cur + write;
    }
    return { segs, events, end: t };
  }

  /** SSD at C = 2 (B=2 across both GPUs): GPU B drafts both requests; GPU A runs pre + L1-L3 + post for both. */
  function ssdScheduleC2(hits) {
    const segs = [], events = [];
    let a = 0;
    for (let k = 0; k < hits.length; k++) {
      let ta = a;
      for (const kk of ["prelude", "p1", "p2", "p3", "coda"]) {
        const d = kk === "coda" ? 3.05 : kk === "p2" || kk === "p3" ? 5.80 : SEG_B2[kk];
        segs.push({ lane: "ssdA", kind: kk, block: k, t0: ta, t1: ta + d });
        ta += d;
      }
      const v = ta;
      segs.push({ lane: "ssdB", kind: "draft", block: k + 1, t0: a, t1: a + SEG_B2.draft, speculative: true, wasted: !hits[k] });
      let ready = v;
      if (!hits[k]) {
        segs.push({ lane: "ssdB", kind: "draft", block: k + 1, t0: v, t1: v + SEG_B2.draft, recompute: true });
        ready = v + SEG_B2.draft;
      }
      events.push({ block: k, verdict: v, hit: hits[k], ship0: ready, ship1: ready + SEG_B2.ssdShip });
      a = ready + SEG_B2.ssdShip;
    }
    return { segs, events, end: a };
  }

  /** RelayLoop at C = 2 (B=2 pipelined across GPU B + GPU A): each step verifies 2 blocks (Req 1 + Req 2). */
  function splitScheduleC2(hits) {
    const segs = [], events = [];
    let a = 0;
    for (let k = 0; k < hits.length; k++) {
      const v = a + SEG_B2.p2 + SEG_B2.p3 + SEG_B2.coda;
      segs.push({ lane: "A", kind: "p2", block: k, t0: a, t1: a + SEG_B2.p2 });
      segs.push({ lane: "A", kind: "p3", block: k, t0: a + SEG_B2.p2, t1: a + SEG_B2.p2 + SEG_B2.p3 });
      segs.push({ lane: "A", kind: "coda", block: k, t0: a + SEG_B2.p2 + SEG_B2.p3, t1: v });
      let t = a;
      for (const kk of ["review", "draft", "prelude", "p1"]) {
        const d = kk === "review" ? SEG_B2.coda : SEG_B2[kk];
        segs.push({ lane: "B", kind: kk, block: k + 1, t0: t, t1: t + d, speculative: true, wasted: !hits[k] });
        t += d;
      }
      let ready = v;
      if (!hits[k]) {
        let r = v;
        for (const kk of ["draft", "prelude", "p1"]) {
          segs.push({ lane: "B", kind: kk, block: k + 1, t0: r, t1: r + SEG_B2[kk], recompute: true });
          r += SEG_B2[kk];
        }
        ready = r;
      }
      events.push({ block: k, verdict: v, hit: hits[k], ship0: ready, ship1: ready + SEG_B2.ship });
      a = ready + SEG_B2.ship;
    }
    return { segs, events, end: a };
  }

  window.Schedule = {
    SEG, SEG_B2, STAGE,
    plainSchedule, ssdSchedule, splitSchedule,
    plainScheduleC2, ssdScheduleC2, splitScheduleC2,
    commitsAR, commitsBlocks,
  };
})();
