// The hero zooms in on individual schedule events. The Method figure keeps the full timeline.
(function () {
  const zh = document.documentElement.lang === "zh-CN";
  const steps = [
    {
      start: 0, mode: "Overlap",
      label: zh ? "提前起跑" : "Take off early",
      title: zh ? "在上一块终验前起草下一块" : "Start before the baton arrives",
      detail: zh ? "GPU A 还在验证 Block 1。GPU B 先预测它的终验结果，提前起草 Block 2。" : "GPU A is still verifying block 1. GPU B predicts where block 1 will end and gets block 2 up to speed.",
    },
    {
      start: 7.5, mode: "Handoff",
      label: zh ? "接力" : "Take the baton",
      title: zh ? "Block 2 直接进入 Loop 2" : "Block 2 is already moving",
      detail: zh ? "GPU A 对 Block 1 的终验与预测一致。Block 2 已跑完 Loop 1，可以从 Loop 2 接着算。" : "The baton is GPU A’s verified result for block 1. It matches the prediction, so block 2 goes straight on to loop 2.",
    },
    {
      start: 14.5, mode: "Recovery",
      label: zh ? "重建" : "Come back",
      title: zh ? "预测失配，重新起草" : "Left too early? Come back for the baton",
      detail: zh ? "Block 3 的终验与预测不符。GPU B 按终验结果重建 Block 4。" : "The verified result for block 3 differs from the prediction, so GPU B rebuilds block 4 from it.",
    },
  ];

  const chip = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4"/><rect x="8" y="8" width="8" height="8" rx="1.6"/>
    <path d="M8 2v2m4-2v2m4-2v2M8 20v2m4-2v2m4-2v2M2 8h2m-2 4h2m-2 4h2M20 8h2m-2 4h2m-2 4h2"/></svg>`;
  const labels = { review: "Early exit", draft: "Draft", prelude: "Pre-loop", p1: "Loop 1", p2: "Loop 2", p3: "Loop 3", coda: "Final-verify" };
  const clamp = x => Math.min(1, Math.max(0, x));

  function gpu(lane, stages) {
    return `<div class="relay-gpu" data-lane="${lane}">
      <div class="relay-device">${chip}GPU ${lane}<span></span></div>
      <strong></strong>
      <div class="relay-stages">${stages.map(k => `
        <div class="relay-stage" data-kind="${k}">
          <span>${labels[k]}</span><div class="relay-track"><i></i></div>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8 3 3 7-7"/></svg>
        </div>`).join("")}
      </div>
    </div>`;
  }

  window.createWalkthrough = function (demo, root) {
    const scene = demo.scenes.find(s => s.id === "schedule");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    // Keep the outgoing GPU lanes intact while the next block fades into place.
    const states = [
      { step: 0, status: "In parallel", transfer: "", left: "Look ahead", right: "Verify" },
      { step: 1, status: "Match", transfer: "Block 2", left: "Up to speed", right: "Verified" },
      { step: 1, status: "Match", transfer: "Block 2", left: "Look ahead", right: "Verify" },
      { step: 2, status: "Miss", transfer: "Baton", left: "Rebuild", right: "Verified" },
    ];
    root.innerHTML = `
      <div class="relay-steps" role="group" aria-label="${zh ? "工作原理" : "How it works"}">
        ${steps.map((s, i) => `<button type="button"><span>${i + 1}</span>${s.label}</button>`).join("")}
      </div>
      <div class="relay-copy" aria-live="polite" aria-atomic="true">
        ${steps.map(s => `<div inert><h2>${s.title}</h2><p>${s.detail}</p></div>`).join("")}
      </div>
      <div class="relay-frames">
        ${states.map(s => `<div class="relay-flow" inert>
          ${gpu("B", ["review", "draft", "prelude", "p1"])}
          <div class="relay-link" data-mode="${steps[s.step].mode}">
            <b>${s.status}</b>
            <div class="relay-arrow" aria-hidden="true"><i></i></div>
            <span>${s.transfer}</span>
          </div>
          ${gpu("A", ["p2", "p3", "coda"])}
        </div>`).join("")}
      </div>`;

    const buttons = [...root.querySelectorAll("button")];
    const captions = [...root.querySelectorAll(".relay-copy > div")];
    const { events, segs } = demo.walkSched;
    const first = events[0], miss = events.find(e => !e.hit);
    const frames = [...root.querySelectorAll(".relay-flow")].map((el, i) => {
      const event = [first, first, events[1], miss][i];
      const block = event.block + 1;
      const devices = el.querySelectorAll(".relay-gpu");
      devices[0].querySelector("span").textContent = "Block " + (block + 1);
      devices[1].querySelector("span").textContent = "Block " + block;
      devices[0].querySelector("strong").textContent = states[i].left;
      devices[1].querySelector("strong").textContent = states[i].right;
      const tracks = [...el.querySelectorAll(".relay-stage")].map(row => {
        const lane = row.closest(".relay-gpu").dataset.lane;
        const kind = row.dataset.kind;
        const discard = event === miss && kind === "review";
        row.classList.toggle("discard", discard);
        const block = lane === "B" ? event.block + 1 : event.block;
        const rebuild = event === miss && lane === "B" && !discard;
        const segment = segs.find(s => s.lane === lane && s.block === block &&
          s.kind === kind && !!s.recompute === rebuild);
        return { row, segment, discard, fill: row.querySelector("i") };
      });
      return { el, tracks, dot: el.querySelector(".relay-arrow i") };
    });

    buttons.forEach((button, i) => button.addEventListener("click", () => {
      const start = steps[i].start;
      const end = steps[i + 1]?.start ?? scene.t1 - scene.t0;
      // A paused jump should show the work in progress, not empty tracks.
      demo.seek(scene.t0 + start + (demo.playing ? 0 : (end - start) * 0.7));
    }));

    let previous, palette;
    return function render(local) {
      const index = steps.findLastIndex(s => local >= s.start);
      const step = steps[index];
      const end = steps[index + 1]?.start ?? scene.t1 - scene.t0;
      const p = motion.matches ? (index === 2 ? 1 : 0.8) : clamp((local - step.start) / (end - step.start));
      const recovery = index === 2;
      const frame = frames[recovery ? 3 : index === 1 && p >= 0.5 ? 2 : index];
      if (frame !== previous) {
        previous = frame;
        buttons.forEach((button, i) => {
          if (i === index) button.setAttribute("aria-current", "step");
          else button.removeAttribute("aria-current");
          button.classList.toggle("complete", i < index);
          captions[i].inert = i !== index;
        });
        frames.forEach(f => { f.el.inert = f !== frame; });
      }
      if (palette !== demo.C) {
        palette = demo.C;
        for (const f of frames) for (const { fill, segment, discard } of f.tracks) {
          fill.style.backgroundColor = discard ? palette.discarded
            : segment.recompute ? palette.rebuilt : demo._stageColor(segment.kind).color;
        }
      }
      const { dot, tracks } = frame;
      // Stretch the short transfer so the handoff can be followed at reading speed.
      const transfer = clamp((p - 0.1) / (recovery ? 0.22 : 0.4));
      const travel = transfer * transfer * (3 - 2 * transfer);
      // Leave time for the incoming labels to settle and the completed block to register.
      const ms = index === 0 ? first.verdict * clamp((p - 0.1) / 0.8)
        : recovery ? miss.verdict + (miss.ship0 - miss.verdict) * clamp((p - 0.32) / 0.58)
        : first.ship1 + (events[1].verdict - first.ship1) * clamp((p - 0.56) / 0.38);
      dot.style.opacity = motion.matches ? 0 : Math.min(1, transfer * 8, (1 - transfer) * 8);
      dot.style.transform = `translateX(${(recovery ? 1 - travel : travel) * 100}%)`;
      for (const { segment, row, fill } of tracks) {
        const value = clamp((ms - segment.t0) / (segment.t1 - segment.t0));
        fill.style.transform = `scaleX(${value})`;
        row.classList.toggle("done", value === 1);
        row.classList.toggle("running", value > 0 && value < 1);
      }
    };
  };
})();
