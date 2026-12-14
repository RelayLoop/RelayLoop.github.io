// Shared timing model for the demo animation and the schedule figure.
// Segment times (ms) are an A100 profile of the compiled engine (8-row block, CUDA graphs), scaled from the
// per-segment H100 profile in NOTES Q22 to the A100 totals in NOTES Q24. With them a block of single-GPU
// DFlash2 SD costs 20.2 ms (measured 20.3) and an RelayLoop block 12.55 ms on a hit / +8.45 ms on a miss
// (measured: 12.6 ms verify on GPU A, ~7.7 ms recompute on GPU B, 14.4 ms mean at a 0.78 hit rate).
(function () {
  const SEG = {
    draft: 2.05,     // DFlash2 drafter, one 8-token block
    prelude: 2.10,   // layers 0-5
    p1: 3.80,        // core pass 1 (layers 6-17)
    p2: 4.75,        // core pass 2 (with message gate)
    p3: 4.75,        // core pass 3
    coda: 2.55,      // layers 18-23 + LM head (also the cost of a review readout)
    write: 0.20,     // drafter context write
    ship: 0.50,      // hand the next block's pass-1 state (~23 KB) from GPU B to GPU A
  };

  const STAGE = {
    draft: { name: "Draft", color: "#6a4ce2", ink: "#ffffff" },
    prelude: { name: "Prelude", color: "#00b894", ink: "#0b2a22" },
    p1: { name: "Pass 1", color: "#257de0", ink: "#ffffff" },
    p2: { name: "Pass 2", color: "#257de0", ink: "#ffffff" },
    p3: { name: "Pass 3", color: "#257de0", ink: "#ffffff" },
    coda: { name: "Coda+head", color: "#f2a600", ink: "#2b1d00" },
    review: { name: "Review", color: "#f2a600", ink: "#2b1d00" },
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

  window.Schedule = { SEG, STAGE, plainSchedule, splitSchedule, commitsAR, commitsBlocks };
})();
