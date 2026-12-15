// The hero zooms in on individual schedule events. The Method figure keeps the full timeline.
(function () {
  const steps = [
    {
      start: 0, label: "Overlap", title: "Start the next batch early",
      detail: "GPU B uses an early prediction to start batch 2 while GPU A verifies batch 1. Each batch contains one block per request.",
    },
    {
      start: 6, label: "Handoff", title: "GPU A picks up at loop 2",
      detail: "The prediction matches GPU A’s result. GPU B passes batch 2 to GPU A with loop 1 already complete.",
    },
    {
      start: 11, label: "Recovery", title: "When a prediction misses",
      detail: "GPU A’s result for batch 3 differs from the prediction. GPU B uses the verified result to rebuild batch 4.",
    },
    {
      start: 17, label: "Results", title: "RelayLoop delivers 15% more tokens per second",
      detail: "Measured throughput with two concurrent requests on two A100s, averaged across six benchmarks. Ratios are relative to DFlash2 (DP=2).",
    },
  ];

  const chip = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="4"/><rect x="8" y="8" width="8" height="8" rx="1.6"/>
    <path d="M8 2v2m4-2v2m4-2v2M8 20v2m4-2v2m4-2v2M2 8h2m-2 4h2m-2 4h2M20 8h2m-2 4h2m-2 4h2"/></svg>`;
  const labels = { review: "Early exit", draft: "Draft", prelude: "Pre-loop", p1: "Loop 1", p2: "Loop 2", p3: "Loop 3", coda: "Post-loop" };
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

  function results({ C, series }) {
    const methods = ["DFlash2 (DP=2)", "RelayLoop", "SSD", "2DSD (DP=2)"];
    const rates = methods.map(name => series[name][C.indexOf(2)]);
    return methods.map((name, i) => `
      <div class="relay-score" data-method="${name.split(" ")[0]}">
        <strong>${name}</strong>
        <div aria-hidden="true"><i style="width:${100 * rates[i] / Math.max(...rates)}%"></i></div>
        <span>${Math.round(rates[i])} tok/s</span>
        <b>${(rates[i] / rates[0]).toFixed(2)}×</b>
      </div>`).join("");
  }

  window.createWalkthrough = function (demo, root) {
    const scene = demo.scenes.find(s => s.id === "schedule");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    root.innerHTML = `
      <div class="relay-steps" role="group" aria-label="How it works">
        ${steps.map((s, i) => `<button type="button"><span>${i + 1}</span>${s.label}</button>`).join("")}
      </div>
      <div class="relay-copy" aria-live="polite" aria-atomic="true"><h2></h2><p></p></div>
      <div class="relay-flow">
        ${gpu("B", ["review", "draft", "prelude", "p1"])}
        <div class="relay-link">
          <b></b>
          <div class="relay-arrow" aria-hidden="true"><i></i></div>
          <span></span>
        </div>
        ${gpu("A", ["p2", "p3", "coda"])}
      </div>
      <div class="relay-scores" role="group" aria-label="Measured throughput">${results(demo.res.m13)}</div>`;

    const buttons = [...root.querySelectorAll("button")];
    const title = root.querySelector("h2"), detail = root.querySelector("p");
    const flow = root.querySelector(".relay-flow"), scores = root.querySelector(".relay-scores");
    const link = root.querySelector(".relay-link"), dot = link.querySelector("i");
    const devices = [...root.querySelectorAll(".relay-gpu")];
    const tracks = [...root.querySelectorAll(".relay-stage")].map(row => ({
      row, lane: row.closest(".relay-gpu").dataset.lane, kind: row.dataset.kind, fill: row.querySelector("i"),
    }));

    buttons.forEach((button, i) => button.addEventListener("click", () => {
      const start = steps[i].start;
      const end = steps[i + 1]?.start ?? scene.t1 - scene.t0;
      // A paused jump should show the work in progress, not empty tracks.
      demo.seek(scene.t0 + start + (demo.playing ? 0 : (end - start) * 0.7));
    }));

    const { events, segs } = demo.splitSched;
    const first = events[0], miss = events.find(e => !e.hit);
    let previous = "";
    return function render(local) {
      const index = steps.findLastIndex(s => local >= s.start);
      const step = steps[index];
      const end = steps[index + 1]?.start ?? scene.t1 - scene.t0;
      const p = motion.matches ? 0.8 : clamp((local - step.start) / (end - step.start));
      const passed = index === 1 && p >= 0.5;
      const recovery = index === 2;
      const event = recovery ? miss : passed ? events[1] : first;
      const state = index + "/" + passed + "/" + demo.C.bg;
      if (state !== previous) {
        previous = state;
        buttons.forEach((button, i) => {
          if (i === index) button.setAttribute("aria-current", "step");
          else button.removeAttribute("aria-current");
          button.classList.toggle("complete", i < index);
        });
        if (title.textContent !== step.title) {
          title.textContent = step.title;
          detail.textContent = step.detail;
        }
        flow.hidden = index === 3;
        scores.hidden = index !== 3;
        if (index === 3) return;

        const batch = event.block + 1;
        devices[0].querySelector("span").textContent = "Batch " + (batch + 1);
        devices[1].querySelector("span").textContent = "Batch " + batch;
        const sending = index === 1 && !passed;
        devices[0].querySelector("strong").textContent = recovery ? "Rebuild" : sending ? "Ready to send" : "Look ahead";
        devices[1].querySelector("strong").textContent = recovery || sending ? "Verified" : "Verify";
        link.querySelector("b").textContent = ["In parallel", "Match", "Miss"][index];
        link.querySelector("span").textContent = ["", "Batch 2", "Correct result"][index];
        link.dataset.mode = step.label;
        for (const track of tracks) {
          const { kind, lane, row, fill } = track;
          const discard = recovery && kind === "review";
          row.classList.toggle("discard", discard);
          fill.style.backgroundColor = demo._stageColor(kind).color;
          const block = lane === "B" ? event.block + 1 : event.block;
          const rebuild = recovery && lane === "B" && !discard;
          track.segment = segs.find(s => s.lane === lane && s.block === block &&
            s.kind === kind && !!s.recompute === rebuild);
        }
      }
      if (index === 3) return;

      // Stretch the short transfer so the handoff can be followed at reading speed.
      const transfer = clamp((p - 0.1) / (recovery ? 0.22 : 0.4));
      const ms = index === 0 ? first.verdict * p
        : recovery ? miss.verdict + (miss.ship0 - miss.verdict) * clamp((p - 0.32) / 0.58)
        : first.ship1 + (events[1].verdict - first.ship1) * clamp((p - 0.5) * 2);
      dot.style.opacity = motion.matches ? 0 : Math.min(1, (1 - transfer) * 8);
      dot.style.transform = `translateX(${(recovery ? 1 - transfer : transfer) * 100}%)`;
      for (const { segment, row, fill } of tracks) {
        const value = clamp((ms - segment.t0) / (segment.t1 - segment.t0));
        fill.style.transform = `scaleX(${value})`;
        row.classList.toggle("done", value === 1);
        row.classList.toggle("running", value > 0 && value < 1);
      }
    };
  };
})();
