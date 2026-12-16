// Page wiring: theme toggle, reading progress, demo controls, charts, tables, BibTeX copy, scroll reveals.
(function () {
  const R = window.RESULTS;
  const fmt = (v, d = 2) => (v == null ? "—" : typeof v === "number" ? v.toFixed(d) : v);

  const ICONS = {
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.2 2.8a.75.75 0 0 1 1.15-.63l8 5.2a.75.75 0 0 1 0 1.26l-8 5.2A.75.75 0 0 1 4.2 13.2V2.8z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>',
    replay: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2.5 5.7"/><path d="M2.5 2.5v3.2h3.2"/></svg>',
  };

  // Apple-style sliding pill indicator for .segmented controls.
  function attachSegThumb(seg) {
    if (!seg) return () => {};
    const thumb = document.createElement("span");
    thumb.className = "seg-thumb";
    thumb.setAttribute("aria-hidden", "true");
    seg.prepend(thumb);
    seg.classList.add("has-thumb");
    const sync = () => {
      const on = seg.querySelector("button.on");
      if (!on) return;
      thumb.style.width = on.offsetWidth + "px";
      thumb.style.transform = `translateX(${on.offsetLeft - 3}px)`;
    };
    requestAnimationFrame(() => {
      sync();
      requestAnimationFrame(() => seg.classList.add("ready"));
    });
    if ("ResizeObserver" in window) new ResizeObserver(sync).observe(seg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    return sync;
  }

  // ------------------------------------------------------------------ demos
  function controls(demo, box) {
    const play = document.createElement("button");
    play.className = "play";
    play.type = "button";
    box.appendChild(play);

    const scrub = document.createElement("div");
    scrub.className = "scrubber-wrap";
    scrub.innerHTML = `<input type="range" aria-label="Demo position" min="0" max="${demo.duration}" step="0.1">
      <span class="demo-time" aria-hidden="true"></span>`;
    box.appendChild(scrub);
    const range = scrub.querySelector("input"), time = scrub.querySelector("span");
    const clock = t => "0:" + String(Math.floor(t)).padStart(2, "0");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    reduced.addEventListener("change", () => { if (reduced.matches) demo.pause(); });
    const view = demo.canvas.parentElement;
    range.addEventListener("pointerdown", e => {
      demo.pause();
      range.setPointerCapture(e.pointerId);
      view.classList.add("scrubbing");
    });
    range.addEventListener("lostpointercapture", () => view.classList.remove("scrubbing"));
    range.addEventListener("input", () => {
      if (demo.playing) demo.pause();
      demo.seek(range.valueAsNumber);
    });

    const seg = document.createElement("div");
    seg.className = "segmented";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "Jump to scene");
    box.appendChild(seg);

    const scenes = demo.scenes.map((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = s.label;
      b.addEventListener("click", () => {
        demo.seek(s.t0);
        if (!reduced.matches) demo.play();
      });
      seg.appendChild(b);
      return { s, b };
    });
    const syncSeg = attachSegThumb(seg);
    const heroCaptions = [...document.querySelectorAll("#hero-caption p")];

    play.addEventListener("click", () => {
      if (demo.playing) { demo.pause(); return; }
      if (demo.t >= demo.duration - 0.05) demo.seek(0);
      demo.play();
    });

    let lastAction, lastScene, lastValue;
    demo.onTick = (t, playing) => {
      const action = playing ? "pause" : t >= demo.duration ? "replay" : "play";
      if (action !== lastAction) {
        play.innerHTML = `${ICONS[action]}<span>${action[0].toUpperCase() + action.slice(1)}</span>`;
        lastAction = action;
      }
      const activeIdx = scenes.findLastIndex(({ s }) => t >= s.t0);
      const active = scenes[Math.max(0, activeIdx)];
      if (active !== lastScene) {
        for (const item of scenes) {
          item.b.classList.toggle("on", item === active);
          item.b.setAttribute("aria-pressed", String(item === active));
        }
        heroCaptions.forEach((p, idx) => { p.inert = idx !== activeIdx; });
        syncSeg();
        lastScene = active;
      }
      const value = (Math.floor(t * 10) / 10).toFixed(1);
      if (lastValue !== value) {
        lastValue = value;
        range.value = value;
        range.style.setProperty("--pct", (t / demo.duration * 100) + "%");
        range.setAttribute("aria-valuetext", `${active.s.label}, ${value} seconds`);
        time.textContent = clock(t) + " / " + clock(demo.duration);
      }
    };
    demo.onTick(demo.t, false);
  }

  function makeDemo(id, ctrlId, opts = {}) {
    const canvas = document.getElementById(id);
    if (!canvas) return null;
    const demo = new window.RelayLoopDemo(canvas, opts);
    const view = opts.walkthrough ? canvas.parentElement : canvas;
    let width = view.clientWidth;
    new ResizeObserver(() => {
      if (width !== view.clientWidth) {
        width = view.clientWidth;
        demo.resize(width);
      }
    }).observe(view);
    if (ctrlId) controls(demo, document.getElementById(ctrlId));

    return demo;
  }

  const hero = makeDemo("demo-hero", "demo-hero-controls", { walkthrough: document.getElementById("walkthrough") });
  const figure = makeDemo("fig-schedule", null, { figure: true });
  figure.seek(figure.duration);
  const panel = document.querySelector(".schedule-panel");
  const schedSeg = panel.querySelector(".segmented");
  const windows = [...schedSeg.querySelectorAll("button")];
  const notes = panel.querySelectorAll(".schedule-notes p");
  const syncSchedSeg = attachSegThumb(schedSeg);
  windows.forEach((button, index) => button.addEventListener("click", () => {
    windows.forEach((item, i) => {
      item.classList.toggle("on", index === i);
      item.setAttribute("aria-pressed", String(index === i));
      notes[i].inert = index !== i;
    });
    syncSchedSeg();
    figure.focusSchedule(+button.dataset.start, +button.dataset.end);
  }));
  const stages = [
    ["Draft", "draft"], ["Pre-loop", "prelude"], ["Loop 1", "p1"], ["Loop 2", "p2"], ["Loop 3", "p3"],
    ["Early exit", "review"], ["Final-verify", "coda"], ["Discarded", "discarded"], ["Rebuilt", "rebuilt"],
  ];
  const key = panel.querySelector(".schedule-key");
  key.innerHTML = stages.map(([name]) => `<span><i data-stage="${name}"></i>${name}</span>`).join("");
  const allDemos = [hero, figure].filter(Boolean);
  window.RelayLoopPage = { hero, figure };

  // Autoplay the hero once visible (muted canvas, respects reduced motion)
  if (hero && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (hero.t === 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) hero.play();
    }, { threshold: 0.45 });
    io.observe(document.getElementById("demo-hero"));
  }

  // ------------------------------------------------------------------ theme toggle
  const toggleBtn = document.getElementById("theme-toggle");
  const mediaDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");

  function isDarkNow() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === "dark") return true;
    if (explicit === "light") return false;
    return mediaDark ? mediaDark.matches : false;
  }

  function syncThemeUI() {
    const dark = isDarkNow();
    if (toggleBtn) {
      const moon = toggleBtn.querySelector(".icon-moon");
      const sun = toggleBtn.querySelector(".icon-sun");
      if (moon) moon.style.display = dark ? "none" : "block";
      if (sun) sun.style.display = dark ? "block" : "none";
      toggleBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    }
    allDemos.forEach((d) => d.refreshTheme());
    key.querySelectorAll("i").forEach((swatch, i) => {
      swatch.style.backgroundColor = figure.C[stages[i][1]];
    });
  }

  try {
    const saved = localStorage.getItem("relayloop-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.dataset.theme = saved;
    }
  } catch (_) {}
  syncThemeUI();

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const next = isDarkNow() ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("relayloop-theme", next); } catch (_) {}
      syncThemeUI();
    });
  }
  if (mediaDark && mediaDark.addEventListener) {
    mediaDark.addEventListener("change", () => {
      if (!document.documentElement.dataset.theme) syncThemeUI();
    });
  }

  // ------------------------------------------------------------------ charts
  const brandFill = "var(--brand-fill)";
  const slateBar = "var(--slate-bar)";

  window.Charts.hbars(document.getElementById("chart-secondgpu"), R.secondGpu, {
    stacked: true,
    showCI: false,
    rowH: 52,
    max: 1.6,
    step: 0.4,
    ref: 1,
    refLabel: "over DFlash2 (DP=2)",
    shortRefLabel: "DFlash2 (DP=2) = 1.00×",
    colorFor: (r) => {
      if (r.ours) return brandFill;
      if (r.label.startsWith("SSD")) return "var(--teal)";
      if (r.label.startsWith("TP=2")) return "var(--slate-light)";
      return slateBar;
    },
  });

  const lineSeries = [
    { name: "RelayLoop", key: "RelayLoop", color: "var(--brand)", textColor: "var(--brand-deep)" },
    { name: "SSD", key: "SSD", color: "var(--teal)", textColor: "var(--teal-deep)" },
    { name: "2DSD", key: "2DSD (DP=2)", color: "var(--coral)", textColor: "var(--coral-deep)" },
  ];
  window.Charts.relLines(document.getElementById("chart-m13"), R.m13, {
    compact: true,
    ref: "DFlash2 (DP=2)",
    refLabel: "DP=2 1.00×",
    yMin: 0.4,
    yMax: 1.5,
    yStep: 0.2,
    xLabel: "Concurrent requests",
    yLabel: "vs. DFlash2 (DP=2)",
    show: lineSeries,
  });
  document.getElementById("legend-m13").innerHTML = lineSeries
    .map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join("") +
    `<span><i style="background:repeating-linear-gradient(90deg,var(--axis) 0 4px,transparent 4px 7px)"></i>DFlash2 (DP=2)</span>`;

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

  // ------------------------------------------------------------------ relay figure (one request, all hits)
  {
    const S = window.Schedule.SEG, n = 4;
    const start = S.draft + S.prelude + S.p1, run = S.p2 + S.p3 + S.coda;
    const solo = [], relay = [];
    for (let k = 0; k < n; k++) {
      const t = k * (start + run + S.write);
      solo.push({ s0: t, r0: t + start });
      // Block k+1 takes off after the early exit on block k; its run begins once k is verified and the state is sent.
      const r0 = start + S.ship + k * (run + S.ship);
      relay.push({ s0: k ? r0 - run - S.ship + S.coda : 0, r0, baton: k ? r0 - S.ship : null });
    }
    const total = solo[n - 1].r0 + run + S.write, pct = (ms) => (ms / total * 100).toFixed(2) + "%";
    const bar = (cls, t0, ms, text, tip) =>
      `<div class="rf-bar ${cls}" style="left:${pct(t0)};width:${pct(ms)}" title="${tip}: ${ms.toFixed(1)} ms"><span>${text}</span></div>`;
    const panel = (name, rows) => {
      const end = rows[n - 1].r0 + run + (rows === solo ? S.write : 0);
      return `<div class="rf-panel" role="img" aria-label="${name}: four blocks finish in ${end.toFixed(0)} ms">` +
        `<div class="rf-head"><b>${name}</b><span>${end.toFixed(0)} ms</span></div>` +
        rows.map((r, k) => `<div class="rf-row"><em>Block ${k + 1}</em><div class="rf-track">` +
          (r.r0 - r.s0 - start > 0.01 ? `<div class="rf-wait" style="left:${pct(r.s0 + start)};width:${pct(r.r0 - r.s0 - start)}"></div>` : "") +
          bar("start", r.s0, start, "Start", "Draft, pre-loop and loop 1") +
          bar("run", r.r0, run, "Loops 2–3", "Loops 2–3 and final check") +
          (r.baton ? `<div class="rf-baton" style="left:${pct(r.baton)}"></div>` : "") +
          `</div></div>`).join("") + `</div>`;
    };
    document.querySelector("#fig-relay .relay-fig-plot").innerHTML =
      panel("Four solo starts", solo) + panel("Relay", relay);
  }

  // ------------------------------------------------------------------ copy BibTeX
  const copyBtn = document.getElementById("copy-bib");
  const bibCode = document.getElementById("bib-code");
  if (copyBtn && bibCode) {
    const origHtml = copyBtn.innerHTML;
    let timer = null;
    copyBtn.addEventListener("click", async () => {
      const text = bibCode.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      copyBtn.classList.add("copied");
      copyBtn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.5l3.1 3.1 6.5-6.8"/></svg><span>Copied</span>';
      clearTimeout(timer);
      timer = setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.innerHTML = origHtml;
      }, 2000);
    });
  }

  // ------------------------------------------------------------------ nav highlight & reading progress
  const links = [...document.querySelectorAll(".nav-links a[href^='#']")];
  const sections = links
    .map((a) => ({ a, el: document.querySelector(a.getAttribute("href")) }))
    .filter((item) => item.el);

  const progress = document.getElementById("nav-progress");
  let ticking = false;
  const updateScrollUI = () => {
    ticking = false;
    const doc = document.documentElement;
    if (progress) {
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    let activeId = null;
    for (const { el } of sections) {
      if (el.getBoundingClientRect().top <= 140) activeId = el.id;
    }
    for (const { a, el } of sections) {
      a.classList.toggle("active", el.id === activeId);
    }
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateScrollUI); }
  }, { passive: true });
  window.addEventListener("resize", updateScrollUI, { passive: true });
  updateScrollUI();

  // ------------------------------------------------------------------ gentle Apple scroll reveals
  const reveals = [...document.querySelectorAll(".reveal")];
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const revIO = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revIO.unobserve(entry.target);
        }
      }
    }, { threshold: 0.01, rootMargin: "0px 0px 100px 0px" });
    reveals.forEach((el) => revIO.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }
})();
