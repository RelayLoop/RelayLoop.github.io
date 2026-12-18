// Interactive Relay mechanism figures: Lockstep vs. Async verification & Conditional Role Switching.
// Uses the exact unified stage palette shared with Hero walkthrough & Method #fig-schedule.
(function () {
  "use strict";
  const zh = document.documentElement.lang === "zh-CN";

  const ICONS = {
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.2 2.8a.75.75 0 0 1 1.15-.63l8 5.2a.75.75 0 0 1 0 1.26l-8 5.2A.75.75 0 0 1 4.2 13.2V2.8z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>',
    replay: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2.5 5.7"/><path d="M2.5 2.5v3.2h3.2"/></svg>',
  };

  // Schematic compute widths shared by both diagrams (drawing units, not ms).
  const STAGE_W = Object.freeze({ draft: 17, pre: 20, pass: 45, readout: 24 });

  const STAGE_META = Object.freeze({
    draft:  { label: "Draft", color: "var(--stg-draft)",  ink: "var(--stg-draft-ink)" },
    pre:    { label: "Pre-loop", color: "var(--stg-pre)",    ink: "var(--stg-pre-ink)" },
    core1:  { label: "Loop 1", color: "var(--stg-l1)",     ink: "var(--stg-l1-ink)" },
    core2:  { label: "Loop 2", color: "var(--stg-l2)",     ink: "var(--stg-l2-ink)" },
    core3:  { label: "Loop 3", color: "var(--stg-l3)",     ink: "var(--stg-l3-ink)" },
    review: { label: "Early exit", color: "var(--stg-review)", ink: "var(--stg-review-ink)" },
    tail:   { label: "Final-verify", color: "var(--stg-final)",  ink: "var(--stg-final-ink)" },
    other:  { label: "Handoff", color: "var(--stg-other)",  ink: "#ffffff" },
    rebuilt: { label: "Rebuilt", color: "var(--stg-rebuilt)", ink: "var(--stg-rebuilt-ink)" },
  });

  const LEGEND_KEYS = ["draft", "pre", "core1", "core2", "core3", "review", "tail", "other", "wait"];

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
  const txt = (x, y, s, cls = "", anchor = "start", fill = "") =>
    `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}"${fill ? ` style="fill:${fill}"` : ""}>${esc(s)}</text>`;
  const line = (x1, y1, x2, y2, cls = "rv-grid") =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  const rect = (x, y, w, h, fill, tip = "", r = 3.5, extra = "") =>
    `<rect x="${x}" y="${y}" width="${Math.max(0.5, w)}" height="${h}" rx="${Math.min(Math.max(0.5, w) / 3, r)}" fill="${fill}"${tip ? ` data-tip="${esc(tip)}"` : ""}${extra ? " " + extra : ""}/>`;

  // Label inside a stage bar: "Block 1" when wide enough, else "1". Color carries the stage.
  function barText(blockNum, width) {
    if (!blockNum) return "";
    const full = "Block " + blockNum;
    const tag = String(blockNum);
    if (width >= full.length * 6.6 + 10) return full;
    if (width >= tag.length * 6.8 + 6) return tag;
    return "";
  }

  function renderLegend(container, keys = LEGEND_KEYS) {
    container.innerHTML = keys.map((k) => {
      if (k === "wait") return `<span><i class="rv-swatch-wait"></i>Waiting</span>`;
      const m = STAGE_META[k];
      return `<span><i style="background:${m.color}"></i>${m.label}</span>`;
    }).join("");
  }

  function paintTimeline(host, W, H, L, R, end, base, blocks, cursorRanges, ariaLabel, overlay = "") {
    const uid = host.closest("figure").id + "-rv";
    const defs =
      `<clipPath id="${uid}-clip"><rect data-mask x="${L - 3}" y="0" height="${H}" width="0"/></clipPath>` +
      `<pattern id="${uid}-wait" patternUnits="userSpaceOnUse" width="8" height="8">` +
      `<rect width="8" height="8" fill="var(--fill-sub)"/>` +
      `<path d="M-1 1L1 -1 M0 8L8 0 M7 9L9 7" stroke="var(--axis)" stroke-width="1" opacity="0.52"/>` +
      `</pattern>`;
    const cursors = cursorRanges
      .map(([a, b]) => line(0, a, 0, b, "rv-cursor-line") + `<path d="M-4.5 ${a - 5}h9l-4.5 5.5Z" class="rv-cursor-tip"/>`)
      .join("");
    host.innerHTML =
      `<svg role="img" aria-label="${esc(ariaLabel)}" viewBox="0 0 ${W} ${H}">` +
      `<defs>${defs}</defs>${base}` +
      `<g clip-path="url(#${uid}-clip)">${blocks}</g>` +
      `${overlay}` +
      `<g data-cursor>${cursors}</g>` +
      `</svg><div class="tooltip rv-tip" aria-hidden="true"></div>`;
    const mask = host.querySelector("[data-mask]");
    const pin = host.querySelector("[data-cursor]");
    return {
      end,
      at(clientX) {
        const box = host.getBoundingClientRect();
        return end * clamp(((clientX - box.left) * W / box.width - L) / (R - L), 0, 1);
      },
      update(t) {
        const off = (R - L) * (t / end);
        mask.setAttribute("width", 3 + off + (t >= end ? 4 : 0));
        pin.setAttribute("transform", `translate(${L + off} 0)`);
      },
    };
  }

  // =========================================================================
  // Figure 1: Lockstep vs. Async verification (Req 1 & Req 2, Blocks 1 -> 2 -> 3)
  // =========================================================================
  const ASYNC_SCENARIOS = ["Both hit", "Req 2 misses", "Both miss"];

  function buildBatchSchedule(misses, lockstep) {
    const { draft, pre, pass, readout } = STAGE_W;
    const widths = { draft, pre, core1: pass, core2: pass, core3: pass, review: readout, tail: readout, ship: 5, write: 4 };
    const stages = [];
    const cursor = [0, 0, 0, 0];
    const reqs = [0, 1];
    const A = [0, 1], B = [2, 3];

    const run = (lane, block, rebuild, ...kinds) => {
      for (const kind of kinds) {
        const from = cursor[lane];
        const to = from + widths[kind];
        stages.push({ lane, block, rebuild, kind, from, to });
        cursor[lane] = to;
      }
    };
    const wait = (lane, to, reason, label = "") => {
      if (cursor[lane] >= to) return;
      stages.push({ lane, block: 0, rebuild: false, kind: "wait", from: cursor[lane], to, reason, label });
      cursor[lane] = to;
    };
    const write = () => B.forEach((lane) => run(lane, 0, false, "write"));
    const prepare = (r, block, rebuild = false) => run(B[r], block, rebuild, "draft", "pre", "core1");

    const partial = misses === 1 && !lockstep;
    const recoverFirst = misses > 0 && !partial;
    if (recoverFirst) {
      write();
      if (misses === 2) prepare(0, 1, true);
      prepare(1, 1, true);
      wait(B[0], cursor[B[1]], "Req 1 · Block 1 is already ready and waits for Req 2", "Block 1 ready");
      for (const lane of A) {
        const lbl = misses === 2 ? "Waiting for both rebuilds" : "Waiting for Req 2 rebuild";
        wait(lane, cursor[B[1]], lbl, lbl);
      }
    }

    function advance(current, next, nextRebuild, writeBack) {
      const handoff = cursor[A[0]];
      for (const r of reqs) {
        if (!current[r]) continue;
        run(A[r], current[r], false, "ship", "core2", "core3", "tail");
        run(B[r], current[r], false, "ship");
      }
      const commit = cursor[A[0]];
      if (!current[1]) {
        wait(A[1], commit, "Req 2 joins GPU A on the next handoff", "Joins next batch");
        wait(B[1], cursor[B[0]], "GPU B hands off Req 1 · Block 1");
      }
      if (writeBack) write();
      for (const r of reqs) {
        if (current[r]) run(B[r], current[r], false, "review");
        else wait(B[r], cursor[B[0]], "GPU B finishes early exit on Req 1 before batching both drafts");
      }
      const draftAt = cursor[B[0]];
      for (const r of reqs) {
        prepare(r, next[r], nextRebuild[r]);
        wait(B[r], commit, "Waiting for GPU A to finish verification");
      }
      return { handoff, commit, draftAt, draftEnd: draftAt + draft };
    }

    const next = [2, partial ? 1 : 2];
    const first = advance([1, partial ? 0 : 1], next, [false, partial], !(lockstep && recoverFirst));
    const end = widths.write + draft + pre + pass + widths.ship + 2 * pass + readout;
    const second = first.commit < end ? advance(next, [3, partial ? 2 : 3], [false, false], true) : null;
    return { stages, first, second, end };
  }

  function renderAsyncTimeline(host, W, scenario) {
    const misses = ASYNC_SCENARIOS.indexOf(scenario);
    const lock = buildBatchSchedule(misses, true);
    const asyncSch = buildBatchSchedule(misses, false);
    const end = lock.end;
    const narrow = W < 580, tiny = W < 370;
    const L = tiny ? 70 : narrow ? 86 : 104;
    const R = W - 10;
    const x = (t) => L + ((R - L) * t) / end;
    const h = narrow ? 23 : 27;
    const pitch = 4 * h + 84;
    const uid = host.closest("figure").id + "-rv";

    const ranges = [], notes = [], stops = [];
    let base = "", work = "", overlay = "";
    const phases = {
      draft: "Draft", pre: "Pre-loop", core1: "Loop 1", core2: "Loop 2", core3: "Loop 3",
      review: "Early exit", tail: "Final-verify",
      ship: "Handoff (Loop 1 state)", write: "Commit KV / shadow sync",
    };

    for (const [i, schedule] of [lock, asyncSch].entries()) {
      const { stages, first } = schedule;
      const top = i * pitch;
      const title = i ? "Async (RelayLoop)" : "Lockstep";
      const edge = x(first.commit);
      const y = [0, 1, 2, 3].map((lane) => top + 40 + lane * (h + 2.5) + (lane >= 2 ? 8 : 0));
      const bottom = y[3] + h;

      base += txt(2, top + 18, narrow && i ? "Async" : title, i ? "rv-series rv-series-ours" : "rv-series");
      for (const [lane, yy] of y.entries()) {
        if (lane % 2 === 0) {
          base += txt(2, yy + h + 5, lane === 0 ? "GPU A" : "GPU B", "rv-gpu");
        }
        base += txt(L - 8, yy + h / 2 + 4, lane % 2 ? "Req 2" : "Req 1", "rv-req", "end");
        base += rect(L, yy, R - L, h, "var(--fill-2)", "", 4);
      }
      if (i === 0) base += line(0, bottom + 14, W, bottom + 14, "rv-divider");
      ranges.push([y[0] - 4, bottom + 3]);

      for (const { lane, kind, from, to, block, rebuild, reason, label } of stages) {
        if (from >= end) continue;
        const left = x(from);
        const width = x(Math.min(to, end)) - left;
        const k = kind === "ship" || kind === "write" ? "other" : kind;
        const reqName = "Req " + ((lane % 2) + 1);
        const device = (lane < 2 ? "GPU A" : "GPU B") + " · " + reqName;
        const stageName = rebuild ? "Rebuild · " + phases[kind] : phases[kind];
        const tip = `<b>${title}</b><br>${device}${block ? " · Block " + block : ""}<br>${reason || stageName}`;
        const meta = STAGE_META[rebuild && k !== "other" ? "rebuilt" : k];
        const fill = k === "wait" ? `url(#${uid}-wait)` : meta.color;
        const rad = k === "other" || k === "wait" ? 2 : 4;
        const wDraw = Math.max(1, width - 0.6);
        work += rect(left, y[lane], wDraw, h, fill, tip, rad, `class="rv-block"`);
        const mid = left + width / 2;
        const cy = y[lane] + h / 2 + 4;
        if (k === "wait") {
          if (label && width > label.length * (narrow ? 5.2 : 6.2) + 6) {
            work += txt(mid, cy, label, "rv-wait-lbl", "middle");
          }
        } else if (k !== "other" && block) {
          const textStr = barText(block, width);
          if (textStr) work += txt(mid, cy, textStr, "rv-blk-lbl", "middle", meta.ink);
        }
      }

      overlay +=
        `<g class="rv-verified" data-at="${first.commit}">` +
        txt(edge - 7, top + 18, narrow ? "Req 1 Block 1 commits" : "Req 1 · Block 1 commits", "rv-commit-lbl", "end") +
        line(edge, top + 10, edge, bottom + 2, "rv-commit-line") +
        `</g>`;

      if (i === 1 && first.commit < lock.first.commit) {
        const right = x(lock.first.commit);
        const mid = (edge + right) / 2;
        const cy = top + 27;
        const a = edge + 5, b = right - 5;
        overlay +=
          `<g class="rv-lead" data-at="${first.commit}">` +
          line(right, 40 + h, right, bottom + 2, "rv-lead-guide") +
          `<path class="rv-lead-arrow" d="M${a} ${cy}H${b} M${a + 5} ${cy - 3.5}l-5 3.5 5 3.5 M${b - 5} ${cy - 3.5}l5 3.5 -5 3.5"/>` +
          txt(mid, top + 16, right - edge < 140 ? "1 rebuild saved" : "One rebuild earlier", "rv-lead-lbl", "middle") +
          `</g>`;
      }
    }

    const axisY = 2 * pitch - 8;
    base += line(L, axisY, R - 96, axisY, "rv-divider") + txt(R, axisY + 4, "Relative time →", "rv-axis", "end");

    if (misses === 1) {
      notes.push(
        [0, zh ? "请求 1 的 Block 1 已就绪，请求 2 失配。" : "Req 1 · Block 1 is ready; Req 2 missed.",
          zh ? "Lockstep 让 GPU A 等待整个 batch。Async 下，GPU A 立即开始验证请求 1，请求 2 在下一次交接时再加入。" : "Lockstep stalls GPU A on both requests. Async starts Req 1 · Block 1 on GPU A right away while Req 2 waits for the next handoff."],
        [asyncSch.first.draftAt, zh ? "GPU B 将前瞻和重建合批。" : "Lookahead + rebuild run in one batch on GPU B.",
          zh ? "GPU A 验证请求 1 的 Block 1，GPU B 同时起草请求 1 的 Block 2、重建请求 2 的 Block 1。" : "While GPU A verifies Req 1 · Block 1, GPU B drafts Req 1 · Block 2 and rebuilds Req 2 · Block 1 together."],
        [lock.first.handoff, zh ? "Lockstep 终于可以交接两个请求。" : "Lockstep finally hands off both requests.",
          zh ? "此时 Lockstep 刚开始 Loop 2，Async 的 GPU A 已经快要验完请求 1 的 Block 1。" : "By the time lockstep even begins Loop 2, async GPU A is already finishing Req 1 · Block 1."],
        [asyncSch.first.commit, zh ? "Async 提前提交请求 1 的 Block 1。" : "Async commits Req 1 · Block 1 — one rebuild earlier.",
          zh ? "省下的正是一次重建的时间。GPU A 随即将请求 1 的 Block 2 和重建后的请求 2 的 Block 1 合批验证。" : "GPU A immediately moves to Req 1 · Block 2 alongside the rebuilt Req 2 · Block 1."],
        [asyncSch.second.draftAt, zh ? "GPU B 将请求 1 的 Block 3 和请求 2 的 Block 2 合批起草。" : "GPU B prepares Block 3 (Req 1) and Block 2 (Req 2) together.",
          zh ? "请求 1 领先整整一块，两个请求仍然可以一起算。" : "Req 1 stays one full block ahead without holding back the batch."],
        [end, zh ? "Lockstep 提交请求 1 的 Block 1。" : "Lockstep commits Req 1 · Block 1.",
          zh ? "在 Async 下，请求 1 的 Block 3 已进入 Loop 1，GPU A 正在合批执行请求 1 的 Block 2 和请求 2 的 Block 1 的 Loop 3。" : "By now, async has already started Loop 1 of Req 1 · Block 3 while GPU A runs Loop 3 on Req 1 · Block 2 and Req 2 · Block 1."]
      );
      // Hold only at narrated milestones, not between continuous Draft and Pre-loop work.
      for (const at of [asyncSch.first.draftAt, lock.first.handoff, asyncSch.first.commit]) {
        stops.push({ at, ms: at === asyncSch.first.commit ? 1600 : 900 });
      }
    } else if (misses === 2) {
      notes.push(
        [0, zh ? "两个请求都失配。" : "Both requests missed.",
          zh ? "GPU B 合批重建两个请求的 Block 1。没有就绪请求，两种调度下的 GPU A 都要等待。" : "GPU B rebuilds Block 1 for both Req 1 and Req 2 together; with no ready request, GPU A waits in both schedules."],
        [lock.first.handoff, zh ? "两块都已重建。" : "Both rebuilds finish.",
          zh ? "GPU A 合批执行两个请求的 Loop 2。" : "GPU A starts Loop 2 for both Req 1 and Req 2."],
        [end, zh ? "两种调度同时提交。" : "Both schedules commit together.",
          zh ? "当所有请求都失配时，Async 与 Lockstep 的执行过程相同，没有额外等待。" : "When every request misses, async matches lockstep with zero extra overhead."]
      );
    } else {
      notes.push(
        [0, zh ? "两个请求都命中。" : "Both requests hit.",
          zh ? "GPU A 验证两个请求的 Block 1，GPU B 根据各自 Loop 1 后的浅审结果准备 Block 2。" : "GPU A verifies Block 1 for both requests while GPU B uses their Loop 1 early exits to prepare Block 2."],
        [lock.first.commit, zh ? "两种调度同时提交 Block 1。" : "Both schedules commit Block 1 together.",
          zh ? "当所有浅审都命中时，Async 和 Lockstep 的流水线完全相同。" : "When every early exit matches, async and lockstep follow the exact same pipeline."]
      );
    }

    const view = paintTimeline(
      host, W, pitch * 2 + 4, L, R, end, base, work, ranges,
      zh ? "两个并发请求在 Lockstep 和 Async 下从 Block 1 推进到 Block 3 的时间线。" : "Lockstep versus asynchronous verification across two concurrent requests (Req 1 and Req 2) advancing through Blocks 1, 2, and 3.", overlay
    );
    const marks = host.querySelectorAll("[data-at]");
    const cursorEl = host.querySelector("[data-cursor]");
    const readout = host.closest("figure").querySelector(".rv-readout");
    let last;
    return {
      ...view,
      stops,
      label: () => (last ? last[1] : ""),
      update(t) {
        view.update(t);
        cursorEl.setAttribute("visibility", t >= end - 1e-4 ? "hidden" : "visible");
        marks.forEach((m) => m.setAttribute("visibility", t >= +m.dataset.at ? "visible" : "hidden"));
        const note = notes.findLast(([at]) => t >= at) || notes[0];
        if (note !== last) {
          readout.innerHTML = `<b>${note[1]}</b> ${note[2]}`;
          last = note;
        }
      },
    };
  }

  // =========================================================================
  // Figure 2: Conditional Role Switching (Blocks 1 -> 2 -> 3 -> 4)
  // =========================================================================
  function buildHandoffSchedule() {
    const { draft, pre, pass, readout } = STAGE_W;
    const widths = { draft, pre, core1: pass, core2: pass, core3: pass, tail: readout };
    const rows = [], turns = [];

    function add(gpu, id, job, start, ...parts) {
      let end = start;
      const stages = [];
      for (const part of parts) {
        const [kind, duration, detail] = typeof part === "string" ? [part, widths[part], ""] : part;
        stages.push({ kind, detail, from: end, to: end + duration });
        end += duration;
      }
      rows.push({ gpu, id, job, start, end, stages });
      return end;
    }

    const other = (dt, detail) => ["other", dt, detail];
    const exchange = other(8, "Read back verdict & hand off next block");
    const readback = other(2, "Read back verdict");

    let available = add(1, 0, "previous", 0, "core3", "tail", exchange);
    let firstEnd = add(0, 1, "first", 10, "pre", "core1");
    let parent = 1, verifier = 0, afterKeep = false;

    for (const [child, finish] of [[2, exchange], [3, readback], [4, exchange]]) {
      const producer = 1 - verifier;
      const p2Start = afterKeep ? available : firstEnd;
      const p2End = add(verifier, parent, "second", p2Start, ...(afterKeep ? [other(2, "Receive Loop 1 state")] : []), "core2");
      if (p2End < available) add(verifier, parent, "wait", p2End, ["wait", available - p2End, "Waiting for previous verdict"]);
      const verifyEnd = add(verifier, parent, "final", Math.max(p2End, available), "core3", "tail");
      const ready = add(verifier, parent, "handoff", verifyEnd, finish);

      const reviewStart = Math.max(firstEnd, available);
      const draftStart = add(producer, parent, "review", reviewStart, ...(afterKeep ? [other(8, "Sync retained KV state")] : []), "tail");
      const first = add(producer, child, "draft", draftStart, "draft", "pre", "core1");

      const swap = first < verifyEnd;
      if (ready < first) add(verifier, child, "wait", ready, ["wait", first - ready, `Waiting for Block ${child} Loop 1`]);
      if (swap) verifier = producer;
      turns.push({ parent, child, first, verifyEnd, swap, verifier: verifier ? "B" : "A" });
      afterKeep = !swap;
      firstEnd = first;
      available = Math.max(first, ready);
      parent = child;
    }
    add(verifier, parent, "second", firstEnd, "core2");
    const end = add(1 - verifier, parent, "review", available, "tail");
    return { end, rows, turns };
  }

  function renderRoleTimeline(host, W) {
    const { end, rows, turns } = buildHandoffSchedule();
    const origin = rows.find((r) => r.job === "second").start;
    const duration = end - origin;
    const narrow = W < 600, tiny = W < 400;
    const L = tiny ? 46 : narrow ? 58 : 68;
    const R = W - 10;
    const x = (t) => L + ((R - L) * (t - origin)) / duration;
    const top = 40, h = narrow ? 32 : 40, gap = 24;
    const bottom = top + h * 2 + gap;
    const decisionY = bottom + 36;
    const uid = host.closest("figure").id + "-rv";

    let base =
      txt(2, 16, narrow ? "Four blocks in a row" : "RelayLoop · Four blocks in a row", "rv-series rv-series-ours") +
      txt(R, 16, "Relative time →", "rv-axis", "end");
    let work = "", overlay = "";

    for (const gpu of [0, 1]) {
      const y = top + gpu * (h + gap);
      const device = gpu ? "GPU B" : "GPU A";
      base += txt(2, y + h / 2 + 4, device, "rv-gpu") + rect(L, y, R - L, h, "var(--fill-2)", "", 5);

      for (const { id, job, stages } of rows.filter((r) => r.gpu === gpu)) {
        for (const { kind: k, detail, from, to } of stages) {
          if (to <= origin || from >= end) continue;
          const left = x(Math.max(origin, from));
          const width = x(Math.min(end, to)) - left;
          const isReview = k === "tail" && job === "review";
          const metaKey = isReview ? "review" : k;
          const phase = detail || (metaKey === "wait" ? "Waiting" : STAGE_META[metaKey].label);
          const blkTitle = job === "previous" ? "Previous block handoff" : `Block ${id}`;
          const tip = `<b>${device}</b> · ${blkTitle}<br>${phase}`;
          const fill = metaKey === "wait" ? `url(#${uid}-wait)` : STAGE_META[metaKey].color;
          const rad = metaKey === "other" || metaKey === "wait" ? 2 : 4.5;
          work += rect(left, y, Math.max(1, width - 0.6), h, fill, tip, rad, `class="rv-block"`);
          if (metaKey !== "other" && metaKey !== "wait" && id > 0) {
            const labelStr = barText(id, width);
            if (labelStr) work += txt(left + width / 2, y + h / 2 + 4.5, labelStr, "rv-blk-lbl", "middle", STAGE_META[metaKey].ink);
          }
        }
      }
    }

    const stops = [];
    const steps = [[0, 0, zh ? "验证 Block 1 的同时启动 Block 2。" : "Block 1 is verifying while Block 2 starts.",
      zh ? "GPU A 执行 Block 1 的 Loop 2，GPU B 对 Block 1 做浅审，准备起草 Block 2。" : "GPU A runs Loop 2 of Block 1 while GPU B runs an early exit on Block 1 to draft Block 2."]];
    const revealDelay = 380;
    const guide = (at, kind, gpu) =>
      `<g class="rv-boundary ${kind}" data-at="${at - origin}">` +
      line(x(at), top - 8, x(at), bottom + 10, "rv-guide-line") +
      `<circle cx="${x(at)}" cy="${top + h + (gpu ? gap - 5 : 5)}" r="${narrow ? 2.5 : 3.2}" fill="${kind === "pass-edge" ? "var(--stg-l1)" : "var(--stg-final)"}" stroke="var(--raised)" stroke-width="1"/>` +
      `</g>`;

    const decisionTimes = [];
    for (const [i, { parent, child, first, verifyEnd, swap, verifier }] of turns.entries()) {
      const review = rows.find((r) => r.id === parent && r.job === "review");
      const drafter = review.gpu ? "GPU B" : "GPU A";
      const checker = review.gpu ? "GPU A" : "GPU B";
      const early = Math.min(first, verifyEnd);
      const late = Math.max(first, verifyEnd);
      const order = swap ? `Block ${child} Loop 1 first` : `Block ${parent} Final-verify first`;
      const orderShort = swap ? "Loop 1 first" : "Final-verify first";
      const actionShort = swap ? `Switch → ${verifier}` : `Keep on ${verifier}`;
      const actionLong = swap ? `Switch → GPU ${verifier} runs Loop 2` : `Keep → GPU ${verifier} runs Loop 2`;

      stops.push({ at: early - origin, ms: 650 }, { at: late - origin, ms: 1550 });
      decisionTimes.push({ id: child, swap, at: late - origin });

      overlay += guide(first, "pass-edge", review.gpu) + guide(verifyEnd, "verify-edge", 1 - review.gpu);
      const center = (x(early) + x(late)) / 2;
      const half = narrow ? (tiny ? 38 : 48) : 88;
      const labelX = Math.min(center, R - half - (turns.length - 1 - i) * (2 * half + (tiny ? 4 : 8)));
      const cls = swap ? "rv-switch" : "rv-keep";
      const pillW = narrow ? (tiny ? 76 : 96) : 168;
      const pillH = 22;

      overlay +=
        `<g class="rv-handoff-mark ${cls}" data-at="${late - origin}" data-jump="${late - origin}" style="cursor:pointer">` +
        `<path class="rv-pin" d="M${x(early)} ${bottom + 10}v4H${x(late)}v-4 M${center} ${bottom + 14}L${labelX} ${decisionY - 16}"/>` +
        txt(labelX, decisionY - 3, narrow ? orderShort : order, "rv-order", "middle") +
        `<rect class="rv-badge-bg" x="${labelX - pillW / 2}" y="${decisionY + 3}" width="${pillW}" height="${pillH}" rx="11"/>` +
        txt(labelX, decisionY + 18, narrow ? actionShort : actionLong, "rv-badge-txt", "middle") +
        `</g>`;

      // Each decision has the same timing and GPU assignment in both languages.
      const cue = (at, delay, en, cn) => [at - origin, delay, ...(zh ? cn : en)];
      steps.push(
        cue(review.end, 0,
          [`Early exit sets up Block ${child}.`, `${drafter} drafts Block ${child} and runs Pre-loop + Loop 1 while ${checker} finishes verifying Block ${parent}.`],
          [`浅审完成，准备起草 Block ${child}。`, `${drafter} 起草 Block ${child}，执行 Pre-Loop 和 Loop 1。此时 ${checker} 还在验证 Block ${parent}。`]),
        cue(early, 0,
          [swap ? `Block ${child} Loop 1 finishes first.` : `Block ${parent} Final-verify finishes first.`,
            swap ? `${checker} is still busy on Block ${parent}, so ${drafter} does not sit idle waiting to hand off.` : `${checker} finishes early and waits briefly for ${drafter} to complete Loop 1 of Block ${child}.`],
          [swap ? `Block ${child} 的 Loop 1 先完成。` : `Block ${parent} 的终验先完成。`,
            swap ? `${checker} 还在验证 Block ${parent}，${drafter} 可以直接继续执行 Loop 2。` : `${checker} 空出来了，等待 ${drafter} 跑完 Block ${child} 的 Loop 1。`]),
        cue(late, 0,
          [`Decision for Block ${child}.`, `Compare the two dashed lines: did Block ${child} Loop 1 finish before Block ${parent} Final-verify?`],
          [`谁来接手 Block ${child}？`, `比较两条竖虚线。Block ${child} 的 Loop 1 是否比 Block ${parent} 的终验更早结束？`]),
        cue(late, revealDelay,
          [swap ? `Switch roles → GPU ${verifier} starts Block ${child} Loop 2.` : `Keep roles → GPU ${verifier} takes Block ${child} Loop 2.`,
            swap ? `${drafter} continues straight into Loop 2 of Block ${child} with zero handoff stall; ${checker} switches to drafting the next block.`
                 : `${checker} receives Block ${child} for Loop 2 (filtering any misses first); ${drafter} stays on drafting.`],
          [`${swap ? "换岗" : "保持分工"} → GPU ${verifier} 执行 Block ${child} 的 Loop 2。`,
            swap ? `${drafter} 无需等待交接，直接接着算。${checker} 转去为下一块起草。`
                 : `${checker} 先筛掉失配的分支，再接手 Block ${child}。${drafter} 继续负责起草。`])
      );
    }
    steps.push([duration, 0, zh ? "继续接力。" : "Continuous relay in motion.",
      zh ? "GPU A 执行 Block 4 的 Loop 2。GPU B 对 Block 4 做完浅审，准备起草 Block 5。" : "GPU B finishes early exit on Block 4 to start Block 5 while GPU A runs Loop 2 of Block 4."]);

    base += `<defs><clipPath id="${uid}-win"><rect x="${L}" y="${top}" width="${R - L}" height="${bottom - top}"/></clipPath></defs>`;
    work = `<g clip-path="url(#${uid}-win)">${work}</g>`;

    const view = paintTimeline(
      host, W, decisionY + 34, L, R, duration, base, work, [[top - 8, bottom + 10]],
      zh ? "GPU A 与 GPU B 在连续四个 block 之间按条件换岗。" : "Conditional role switching between GPU A and GPU B across consecutive Blocks 1, 2, 3, and 4.", overlay
    );

    const cursorLine = host.querySelector("[data-cursor] .rv-cursor-line");
    const guides = host.querySelectorAll(".rv-boundary");
    const markers = host.querySelectorAll(".rv-handoff-mark");
    const readout = host.closest("figure").querySelector(".rv-readout");
    let prev;

    return {
      ...view,
      stops,
      decisionTimes,
      label: () => (prev ? prev[2] : ""),
      update(t, held = Infinity, gliding = false) {
        view.update(t);
        cursorLine.classList.toggle("pending", t >= duration - 1e-4 || stops.some((s) => Math.abs(s.at - t) < 1e-4));
        for (const g of guides) g.classList.toggle("pending", t < +g.dataset.at);
        for (const m of markers) {
          const at = +m.dataset.at;
          m.classList.toggle("pending", t < at || (Math.abs(t - at) < 1e-4 && held < revealDelay));
        }
        if (gliding) return;  // passing through: say only where it lands
        const item = steps.findLast(([at, delay]) => t > at + 1e-4 || (Math.abs(t - at) < 1e-4 && held >= delay)) || steps[0];
        if (item !== prev) {
          readout.innerHTML = `<b>${item[2]}</b> ${item[3]}`;
          prev = item;
        }
      },
    };
  }

  // =========================================================================
  // Shared Player (Apple pill Play/Pause/Replay + capsule scrubber + tooltips)
  // =========================================================================
  function mountPlayer(figId, renderFn, durationSec, choices = null, initialChoice = null) {
    const fig = document.getElementById(figId);
    if (!fig) return;
    const stage = fig.querySelector(".rv-canvas");
    const legendEl = fig.querySelector(".rv-legend");
    const playBtn = fig.querySelector(".play");
    const replayBtn = fig.querySelector(".rv-replay");
    const range = fig.querySelector('input[type="range"]');
    const picker = fig.querySelector(".segmented");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    if (legendEl) renderLegend(legendEl, fig.id === "fig-async" ? [...LEGEND_KEYS, "rebuilt"] : LEGEND_KEYS);

    let choice = initialChoice;
    let view = null, t = 0, frame = 0, epoch = 0, started = false, drag = null, held = Infinity;
    let lastAction = null;

    function syncButton() {
      const action = frame ? "pause" : t >= view.end - 1e-4 && held === Infinity ? "replay" : "play";
      if (action !== lastAction) {
        playBtn.innerHTML = `${ICONS[action]}<span>${zh ? { play: "播放", pause: "暂停", replay: "重播" }[action] : action[0].toUpperCase() + action.slice(1)}</span>`;
        lastAction = action;
      }
    }

    function seek(next, hold = Infinity, gliding = false) {
      t = clamp(next, 0, view.end);
      held = hold;
      view.update(t, held, gliding);
      range.value = String(t);
      const pct = view.end > 0 ? (t / view.end) * 100 : 0;
      range.style.setProperty("--pct", pct.toFixed(2) + "%");
      range.setAttribute("aria-valuetext", view.label(t));
      syncButton();
    }

    // Jumps travel along the timeline, so it stays clear where you went.
    const glide = window.Motion.spring([0], ([x], done) => seek(x, Infinity, !done), { response: 0.45, rest: 0.05 });
    function glideTo(target) {
      const moving = glide.active;
      pause(moving);
      if (!moving) glide.jump([t]);
      glide.to([target]);
    }

    let selectJump = () => {};
    function pause(keepGlide = false) {
      if (keepGlide !== true) glide.stop();
      cancelAnimationFrame(frame);
      frame = 0;
      started = true;
      seek(t, held);
    }

    let lastFrame = 0;
    function advance(now) {
      if (view.stops && view.stops.length) {
        epoch += Math.max(0, now - lastFrame - 50);
        lastFrame = now;
      }
      let elapsed = now - epoch;
      for (const { at, ms } of view.stops || []) {
        const hold = elapsed - (1000 * durationSec * at) / view.end;
        if (hold < 0) break;
        if (hold < ms) {
          seek(at, hold);
          frame = requestAnimationFrame(advance);
          return;
        }
        elapsed -= ms;
      }
      seek((view.end * elapsed) / (1000 * durationSec));
      if (t < view.end) frame = requestAnimationFrame(advance);
      else pause();
    }

    function start(fromStart = false) {
      glide.stop();
      selectJump("all");
      cancelAnimationFrame(frame);
      started = true;
      if (fromStart || (t >= view.end - 1e-4 && held === Infinity)) {
        t = 0;
        held = Infinity;
      }
      lastFrame = performance.now();
      epoch = lastFrame - (durationSec * 1000 * t) / view.end;
      for (const { at, ms } of view.stops || []) {
        if (at > t) break;
        epoch -= Math.abs(at - t) < 1e-4 ? Math.min(ms, held) : ms;
      }
      frame = requestAnimationFrame(advance);
      seek(t, held);
    }

    function bindJumpMarkers() {
      stage.querySelectorAll("[data-jump]").forEach((node) => {
        node.addEventListener("click", (e) => {
          e.stopPropagation();
          selectJump(String(view.decisionTimes.findIndex((d) => Math.abs(d.at - node.dataset.jump) < 1e-4)));
          glideTo(+node.dataset.jump);
        });
      });
    }

    function redraw() {
      const atEnd = !view || t >= view.end - 1e-4;
      const w = Math.max(260, stage.clientWidth);
      view = renderFn(stage, w, choice);
      range.min = "0";
      range.max = String(view.end);
      range.step = "any";
      bindJumpMarkers();
      seek(atEnd ? view.end : t, held);
    }

    if (picker && choices) {
      choices.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = zh ? ["都命中", "请求 2 失配", "都失配"][ASYNC_SCENARIOS.indexOf(opt)] : opt;
        b.classList.toggle("on", opt === choice);
        b.setAttribute("aria-pressed", String(opt === choice));
        b.addEventListener("click", () => {
          if (opt === choice) return;
          const wasRunning = !!frame;
          pause();
          choice = opt;
          [...picker.querySelectorAll("button")].forEach((btn) => {
            btn.classList.toggle("on", btn === b);
            btn.setAttribute("aria-pressed", String(btn === b));
          });
          syncSeg();
          redraw();
          if (wasRunning || !reduced.matches) start(true);
        });
        picker.appendChild(b);
      });
      var syncSeg = Motion.segmented(picker);
    }

    const jumpSeg = fig.querySelector(".rv-jumps");
    if (jumpSeg) {
      const syncJump = Motion.segmented(jumpSeg);
      const jumpBtns = [...jumpSeg.querySelectorAll("button")];
      selectJump = (turn) => {
        jumpBtns.forEach((b) => {
          b.classList.toggle("on", b.dataset.turn === turn);
          b.setAttribute("aria-pressed", String(b.dataset.turn === turn));
        });
        syncJump();
      };
      jumpBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          selectJump(btn.dataset.turn);
          const idx = btn.dataset.turn;
          if (idx === "all") {
            start(true);
          } else if (view && view.decisionTimes && view.decisionTimes[+idx]) {
            glideTo(view.decisionTimes[+idx].at);
          }
        });
      });
    }

    playBtn.addEventListener("click", () => (frame ? pause() : start()));
    if (replayBtn) replayBtn.addEventListener("click", () => start(true));
    // Scrubbing holds playback; letting go picks it up again.
    let resume = false;
    const scrub = () => { pause(); selectJump("all"); };
    range.addEventListener("pointerdown", (e) => {
      resume = !!frame;
      scrub();
      range.setPointerCapture(e.pointerId);
    });
    range.addEventListener("lostpointercapture", () => {
      if (resume && t < view.end) start();
      resume = false;
    });
    range.addEventListener("input", () => {
      const next = range.valueAsNumber;  // read first: pausing writes the old position back
      scrub();
      seek(next);
    });
    range.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? view.end * 0.1 : view.end * 0.025;
      const map = { ArrowRight: t + step, ArrowUp: t + step, ArrowLeft: t - step, ArrowDown: t - step, Home: 0, End: view.end };
      if (Object.hasOwn(map, e.key)) {
        e.preventDefault();
        scrub();
        seek(map[e.key]);
      }
    });

    function showTip(e) {
      const tip = stage.querySelector(".rv-tip");
      if (!tip) return;
      const html = e.target.dataset ? e.target.dataset.tip : "";
      if (!html) {
        tip.style.opacity = 0;
        return;
      }
      tip.innerHTML = html;
      const box = stage.getBoundingClientRect();
      const tw = tip.offsetWidth;
      const th = tip.offsetHeight;
      const left = clamp(e.clientX - box.left - tw / 2, 6, box.width - tw - 6);
      const top = Math.max(6, e.clientY - box.top - th - 12);
      tip.style.left = left + "px";
      tip.style.top = top + "px";
      tip.style.opacity = 1;
    }

    // A finger may be scrolling the page: wait for a sideways move or a tap before taking over.
    let touch = null;
    const grab = (e) => {
      scrub();
      drag = e.pointerId;
      stage.setPointerCapture(drag);
      seek(view.at(e.clientX));
    };
    stage.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0 || e.target.closest("[data-jump]")) return;
      if (e.pointerType === "touch") {
        touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      grab(e);
      showTip(e);
    });
    stage.addEventListener("pointermove", (e) => {
      if (touch && touch.id === e.pointerId) {
        const dx = Math.abs(e.clientX - touch.x), dy = Math.abs(e.clientY - touch.y);
        if (dx < 8 || dx < dy) return;
        touch = null;
        grab(e);
      }
      if (drag === e.pointerId) {
        seek(view.at(e.clientX));
        const tip = stage.querySelector(".rv-tip");
        if (tip) tip.style.opacity = 0;
      } else if (drag === null && e.pointerType !== "touch") {
        showTip(e);
      }
    });
    stage.addEventListener("pointerup", (e) => {
      if (!touch || touch.id !== e.pointerId) return;
      touch = null;
      scrub();
      seek(view.at(e.clientX));
      showTip(e);
    });
    stage.addEventListener("pointercancel", () => { touch = null; });
    const endDrag = () => { drag = null; };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
    stage.addEventListener("lostpointercapture", endDrag);
    stage.addEventListener("pointerleave", () => {
      const tip = stage.querySelector(".rv-tip");
      if (tip) tip.style.opacity = 0;
    });

    redraw();
    let lastW = stage.clientWidth;
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        if (stage.clientWidth > 0 && stage.clientWidth !== lastW) {
          lastW = stage.clientWidth;
          redraw();
        }
      }).observe(stage);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting && frame) pause();
          else if (!started && entry.intersectionRatio >= 0.4 && !reduced.matches) start(true);
        },
        { threshold: [0, 0.4] }
      ).observe(stage);
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && frame) pause();
    });
  }

  mountPlayer("fig-async", renderAsyncTimeline, 10, ASYNC_SCENARIOS, "Req 2 misses");
  mountPlayer("fig-switch", renderRoleTimeline, 11);
})();
