// Page wiring: demo canvases with controls, charts and tables from window.RESULTS.
(function () {
  const R = window.RESULTS;
  const fmt = (v, d = 2) => (v == null ? "—" : typeof v === "number" ? v.toFixed(d) : v);

  // ------------------------------------------------------------------ demos
  /**
   * Attach play/pause, scene buttons and a scrubber to a demo.
   * @param {RelayLoopDemo} demo
   * @param {HTMLElement} box
   */
  function controls(demo, box) {
    const play = document.createElement("button");
    play.className = "play";
    play.textContent = "Play";
    box.appendChild(play);
    const seg = document.createElement("div");
    seg.className = "segmented";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Jump to scene");
    box.appendChild(seg);
    const scenes = demo.scenes.filter((s) => s.id !== "end").map((s) => {
      const b = document.createElement("button");
      b.textContent = s.label;
      b.addEventListener("click", () => { demo.seek(s.t0 + 0.5); demo.play(); });
      seg.appendChild(b);
      return { s, b };
    });
    const range = document.createElement("input");
    Object.assign(range, { type: "range", min: 0, max: demo.duration, step: 0.01, value: 0 });
    range.setAttribute("aria-label", "Scrub animation");
    range.addEventListener("input", () => { demo.pause(); demo.seek(Number(range.value)); });
    box.appendChild(range);
    play.addEventListener("click", () => {
      if (demo.playing) { demo.pause(); return; }
      if (demo.t >= demo.duration - 0.05) demo.seek(0);
      demo.play();
    });
    demo.onTick = (t, playing) => {
      play.textContent = playing ? "Pause" : t >= demo.duration - 0.05 ? "Replay" : "Play";
      range.value = t;
      for (const { s, b } of scenes) {
        const on = t >= s.t0 && t < s.t1;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", String(on));
      }
    };
    demo.onTick(demo.t, false);
  }

  function makeDemo(id, ctrlId, opts = {}) {
    const canvas = document.getElementById(id);
    if (!canvas) return null;
    const demo = new window.RelayLoopDemo(canvas, { pixelWidth: canvas.clientWidth });
    window.addEventListener("resize", () => demo.resize(canvas.clientWidth));
    if (ctrlId) controls(demo, document.getElementById(ctrlId));
    if (opts.seek != null) demo.seek(opts.seek);
    return demo;
  }

  const hero = makeDemo("demo-hero", "demo-hero-controls");
  const live = makeDemo("demo-live", "demo-live-controls");
  const figure = makeDemo("fig-schedule", null, { seek: 26 + 19.5 });
  window.RelayLoopPage = { hero, live, figure };   // handy for recording and debugging

  // autoplay the hero once it is on screen (muted canvas, no sound to worry about)
  if (hero && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && hero.t === 0) { hero.play(); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(document.getElementById("demo-hero"));
  }

  // ------------------------------------------------------------------ charts
  const blue = "#257de0", gray = "#b5bac1";
  window.Charts.hbars(document.getElementById("chart-teaser"), R.teaser.map((r) => ({ ...r, ours: true })), {
    max: 1.8, step: 0.2, ref: 1, refLabel: "over 1-GPU block SD", colorFor: () => blue,
  });
  window.Charts.hbars(document.getElementById("chart-secondgpu"), R.secondGpu, {
    max: 1.6, step: 0.2, ref: 1, refLabel: "over 1-GPU block SD", colorFor: (r) => (r.ours ? blue : gray),
  });

  const lineSeries = [
    { name: "RelayLoop", key: "RelayLoop (fixed roles)", color: blue },
    { name: "SSD-style", key: "SSD", color: "#00b894" },
    { name: "2DSD", key: "2DSD", color: "#f2a600" },
  ];
  window.Charts.relLines(document.getElementById("chart-m13"), R.m13, { ref: "DFlash2", show: lineSeries });
  document.getElementById("legend-m13").innerHTML = lineSeries
    .map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join("") +
    `<span><i style="background:repeating-linear-gradient(90deg,#5f6368 0 6px,transparent 6px 10px)"></i>DFlash2 block SD (reference)</span>`;

  // ------------------------------------------------------------------ tables
  document.getElementById("tbl-single").innerHTML = R.singleTable.map((r) =>
    `<tr class="${r.ours ? "ours" : ""}"><td>${r.mode}</td><td class="n">${r.gpus}</td><td class="n">${fmt(r.toks, 1)}</td>` +
    `<td class="n">${fmt(r.vsSd)}</td><td class="n">${fmt(r.vsAr)}</td></tr>`).join("");
  document.getElementById("tbl-split").innerHTML = R.splitPoint.map((r) =>
    `<tr><td class="n">${r.R}</td><td class="n">${r.s}</td><td class="n">${fmt(r.x)}</td><td class="n">${fmt(r.s1)}</td></tr>`).join("");
  const keys = Object.keys(R.m13.series);
  document.getElementById("tbl-m13").innerHTML =
    `<thead><tr><th>Method</th>${R.m13.C.map((c) => `<th class="n">C = ${c}</th>`).join("")}</tr></thead><tbody>` +
    keys.map((k) => `<tr class="${k.startsWith("RelayLoop") ? "ours" : ""}"><td>${k}</td>` +
      R.m13.series[k].map((v) => `<td class="n">${v.toFixed(0)}</td>`).join("") + "</tr>").join("") + "</tbody>";

  const pct = (v) => v.toFixed(2) + "%";
  document.getElementById("tbl-acc").innerHTML = R.accuracy.map((r) =>
    `<tr class="${r.ours ? "ours" : ""}"><td>${r.mode}</td><td class="n">${pct(r.acc)}</td><td class="n">${pct(r.passAgree)}</td>` +
    `<td class="n">${pct(r.tokAgree)}</td><td class="n">${pct(r.exact)}</td><td class="n">${pct(r.prefix)}</td></tr>`).join("");

  // ------------------------------------------------------------------ nav highlight
  const links = [...document.querySelectorAll(".nav a[href^='#']")].filter((a) => a.getAttribute("href").length > 1);
  const io2 = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }
  }, { rootMargin: "-40% 0px -55% 0px" });
  links.forEach((a) => { const t = document.querySelector(a.getAttribute("href")); if (t) io2.observe(t); });
})();
