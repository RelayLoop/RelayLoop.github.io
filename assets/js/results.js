// Measured results used by the page's charts. Sources are named per block; all runs are greedy.
window.RESULTS = {
  // README "主要结果": speedup over single-GPU DFlash2 block SD, 40 prompts (GSM8K, MATH-500, HumanEval,
  // MT-Bench x10), 512 new tokens, batch 1, two GPUs for the split. lo/hi = 95% CI.
  teaser: [
    { label: "VarLoop R=3", sub: "2×A100", x: 1.40, lo: 1.35, hi: 1.45, ar: 3.21 },
    { label: "VarLoop R=3", sub: "2×H100", x: 1.38, lo: 1.32, hi: 1.46, ar: 3.51 },
    { label: "VarLoop R=5", sub: "2×A100", x: 1.47, lo: 1.42, hi: 1.53, ar: null },
    { label: "Dory-4B R=4", sub: "2×A100", x: 1.51, lo: 1.47, hi: 1.55, ar: null },
    { label: "Dory-4B R=4", sub: "2×H100", x: 1.52, lo: 1.48, hi: 1.57, ar: 3.62 },
  ],
  // Same two A100s, same engine, 40 prompts: what else could the second GPU do for one request?
  secondGpu: [
    { label: "DP=2 (2 replicas)", x: 1.00, note: "one request still runs on one GPU" },
    { label: "TP=2, NCCL", x: 0.95, lo: 0.91, hi: 0.98 },
    { label: "TP=2, one-shot all-reduce", x: 1.03, lo: 0.99, hi: 1.07 },
    { label: "SSD-style (draft ahead on GPU B)", x: 1.17, lo: 1.12, hi: 1.21 },
    { label: "RelayLoop", x: 1.40, lo: 1.35, hi: 1.45, ours: true },
  ],
  // README table, A100, R=3, 40 prompts.
  singleTable: [
    { mode: "Autoregressive", gpus: 1, toks: 74.0, vsSd: 0.44, vsAr: 1.00 },
    { mode: "DFlash2 block SD", gpus: 1, toks: 169.5, vsSd: 1.00, vsAr: 2.29 },
    { mode: "DP=2", gpus: 2, toks: 169.5, vsSd: 1.00, vsAr: 2.29 },
    { mode: "TP=2 + block SD", gpus: 2, toks: null, vsSd: "0.95 / 1.03", vsAr: null },
    { mode: "SSD-style", gpus: 2, toks: 197.7, vsSd: 1.17, vsAr: 2.67 },
    { mode: "RelayLoop", gpus: 2, toks: 237.3, vsSd: 1.40, vsAr: 3.21, ours: true },
  ],
  // Split point chosen by the two-stage cost model (A100, 40 prompts where given).
  splitPoint: [
    { R: 2, s: "0 (SSD-style)", x: 1.25, s1: 1.21 },
    { R: 3, s: "1", x: 1.40, s1: 1.40 },
    { R: 4, s: "2", x: 1.395, s1: 1.27 },
    { R: 5, s: "2", x: 1.47, s1: 1.23 },
  ],
  // M13 full-dataset matrix: greedy, model EOS or 1,024 new tokens, full-concurrency decode tok/s,
  // equal-weight mean of GSM8K, MATH-500, AIME25, HumanEval, MBPP, MT-Bench (LiveCodeBench C>=2 pending).
  // C=1: AR/DFlash2/2DSD on one GPU; C>=2: those three run DP=2. SSD and RelayLoop always use both GPUs.
  m13: {
    C: [1, 2, 4, 8, 16],
    series: {
      "AR": [73.66, 147.15, 227.64, 362.73, 545.89],
      "DFlash2": [187.33, 374.69, 629.42, 1016.06, 1603.09],
      "2DSD": [163.28, 322.5, 442.87, 556.54, 657.95],
      "SSD": [212.02, 344.35, 530.83, 820.67, 1211.13],
      "RelayLoop (fixed roles)": [255.27, 422.91, 674.22, 1041.64, 1505.94],
      "RelayLoop (alternating + pruning)": [261.97, 432.51, 701.92, 1092.03, 1277.46],
    },
  },
  // Output quality at C=16, 2xA100: 20 prompts per benchmark from all seven (seed 42, without replacement),
  // same M13 template and input tokens for every method, greedy to EOS or 1,024 new tokens.
  // acc and passAgree: equal-weight mean over the six graded benchmarks (MT-Bench first turn, no judge, excluded).
  // tokAgree, exact, prefix: equal-weight mean over all seven. Values in percent.
  accuracy: [
    { mode: "AR (DP=2)", acc: 51.67, passAgree: 100.0, tokAgree: 100.0, exact: 100.0, prefix: 100.0 },
    { mode: "DFlash2 block SD (DP=2)", acc: 54.17, passAgree: 90.83, tokAgree: 20.18, exact: 4.29, prefix: 17.95 },
    { mode: "2DSD (DP=2)", acc: 55.83, passAgree: 92.5, tokAgree: 17.89, exact: 3.57, prefix: 15.61 },
    { mode: "SSD", acc: 55.0, passAgree: 95.0, tokAgree: 20.34, exact: 2.86, prefix: 17.2 },
    { mode: "RelayLoop, lockstep", acc: 55.0, passAgree: 93.33, tokAgree: 19.43, exact: 2.86, prefix: 16.74, ours: true },
    { mode: "RelayLoop, async, fixed roles", acc: 53.33, passAgree: 93.33, tokAgree: 21.56, exact: 4.29, prefix: 18.19, ours: true },
    { mode: "RelayLoop, async, alternating", acc: 50.83, passAgree: 92.5, tokAgree: 20.64, exact: 3.57, prefix: 18.02, ours: true },
    { mode: "RelayLoop, async, alternating + pruning", acc: 53.33, passAgree: 91.67, tokAgree: 22.32, exact: 5.0, prefix: 19.57, ours: true },
  ],
};
