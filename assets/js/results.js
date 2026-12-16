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
  // Split point chosen by the two-stage cost model (A100, 40 prompts where given).
  splitPoint: [
    { R: 2, s: "0 (SSD)", x: 1.25, s1: 1.21 },
    { R: 3, s: "1", x: 1.40, s1: 1.40 },
    { R: 4, s: "2", x: 1.395, s1: 1.27 },
    { R: 5, s: "2", x: 1.47, s1: 1.23 },
  ],
  // M13 full-dataset matrix: greedy, model EOS or 1,024 new tokens, full-concurrency decode tok/s,
  // equal-weight mean of GSM8K, MATH-500, AIME25, HumanEval, MBPP, MT-Bench (synced with Continuous-Loop measurements.csv).
  // C=1: AR/DFlash2/2DSD on one GPU; C>=2: those three run DP=2. SSD and RelayLoop always use both GPUs.
  // RelayLoop uses async verification + conditional role switching + adaptive pruning.
  m13: {
    C: [1, 2, 4, 8, 16],
    series: {
      "AR (DP=2)": [73.66, 147.16, 227.64, 362.73, 545.88],
      "DFlash2 (DP=2)": [187.33, 374.69, 629.42, 1016.06, 1603.08],
      "2DSD (DP=2)": [163.28, 322.50, 442.87, 556.54, 657.95],
      "SSD": [212.02, 344.35, 530.83, 820.67, 1211.13],
      "RelayLoop": [263.49, 434.18, 707.69, 1126.14, 1663.63],
    },
    // End-to-end total tok/s (including prefill, refills, and tail drain), 6-benchmark equal-weight mean.
    totalSeries: {
      "AR (DP=2)": [72.81, 142.95, 212.96, 320.42, 448.19],
      "DFlash2 (DP=2)": [181.49, 349.89, 554.17, 814.52, 1085.67],
      "2DSD (DP=2)": [152.41, 280.28, 367.62, 441.36, 500.31],
      "SSD": [203.60, 320.00, 476.84, 690.87, 937.31],
      "RelayLoop": [250.08, 397.83, 607.50, 886.85, 1161.87],
    },
  },
  // Same M13 runs per benchmark: full-concurrency decode tok/s, indexed [concurrency][benchmark].
  m13Benchmarks: {
    C: [1, 2, 4, 8, 16],
    benchmarks: ["GSM8K", "MATH-500", "AIME25", "HumanEval", "MBPP", "MT-Bench"],
    rates: {
      "AR (DP=2)": [[74.18, 73.66, 73.12, 73.46, 73.59, 73.93], [148.18, 147.16, 146.12, 146.73, 147.05, 147.68], [229.89, 228.44, 226.16, 226.20, 226.87, 228.31], [368.77, 366.53, 361.59, 358.15, 359.23, 362.10], [558.17, 553.57, 548.43, 535.19, 537.47, 542.49]],
      "DFlash2 (DP=2)": [[181.88, 226.88, 210.94, 187.41, 185.45, 131.40], [360.95, 454.06, 424.57, 373.82, 374.67, 260.07], [609.05, 761.50, 713.61, 628.99, 621.75, 441.61], [980.43, 1217.64, 1168.96, 1010.82, 1004.16, 714.33], [1539.26, 1909.01, 1852.23, 1594.16, 1560.52, 1163.33]],
      "2DSD (DP=2)": [[174.82, 202.74, 171.99, 158.87, 156.77, 114.49], [347.53, 401.78, 334.86, 313.20, 310.23, 227.43], [485.19, 548.32, 461.04, 428.55, 421.71, 312.39], [621.07, 687.43, 571.06, 534.81, 521.53, 403.33], [735.49, 793.90, 687.69, 621.10, 607.94, 501.60]],
      "SSD": [[208.57, 258.97, 237.84, 210.87, 210.55, 145.31], [341.15, 420.73, 389.25, 338.42, 338.95, 237.58], [528.42, 647.06, 587.64, 528.87, 522.69, 370.32], [813.60, 984.78, 919.19, 810.57, 809.19, 586.68], [1195.44, 1444.20, 1351.62, 1197.12, 1185.21, 893.17]],
      "RelayLoop": [[264.32, 323.94, 293.20, 263.21, 255.16, 181.12], [437.80, 534.76, 483.29, 428.35, 421.51, 299.36], [716.80, 868.27, 790.19, 693.14, 681.37, 496.38], [1134.52, 1356.80, 1269.01, 1112.27, 1076.07, 808.17], [1666.75, 1992.13, 1873.85, 1646.36, 1597.40, 1205.28]],
    },
  },
  // Output quality at C=16, 2xA100: 20 prompts per benchmark from all seven (seed 42, without replacement),
  // same M13 template and input tokens for every method, greedy to EOS or 1,024 new tokens.
  // acc and passAgree: equal-weight mean over the six graded benchmarks (MT-Bench first turn, no judge, excluded).
  // tokAgree, exact, prefix: equal-weight mean over all seven. Values in percent.
  accuracy: [
    { mode: "AR (DP=2)", acc: 51.67, passAgree: 100.0, tokAgree: 100.0, exact: 100.0, prefix: 100.0 },
    { mode: "DFlash2 (DP=2)", acc: 54.17, passAgree: 90.83, tokAgree: 20.18, exact: 4.29, prefix: 17.95 },
    { mode: "2DSD (DP=2)", acc: 55.83, passAgree: 92.5, tokAgree: 17.89, exact: 3.57, prefix: 15.61 },
    { mode: "SSD", acc: 55.0, passAgree: 95.0, tokAgree: 20.34, exact: 2.86, prefix: 17.2 },
    { mode: "RelayLoop", acc: 53.33, passAgree: 91.67, tokAgree: 22.32, exact: 5.0, prefix: 19.57, ours: true },
  ],
};
