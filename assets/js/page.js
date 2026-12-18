// Page wiring: theme toggle, nav highlight, demo controls, charts, tables, BibTeX copy, scroll reveals.
(function () {
  const zh = document.documentElement.lang === "zh-CN";
  const R = window.RESULTS;
  const fmt = (v, d = 2) => (v == null ? "—" : typeof v === "number" ? v.toFixed(d) : v);

  const ICONS = {
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.2 2.8a.75.75 0 0 1 1.15-.63l8 5.2a.75.75 0 0 1 0 1.26l-8 5.2A.75.75 0 0 1 4.2 13.2V2.8z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>',
    replay: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2.5 5.7"/><path d="M2.5 2.5v3.2h3.2"/></svg>',
  };

  // ------------------------------------------------------------------ demos
  function controls(demo, box) {
    const play = document.createElement("button");
    play.className = "play";
    play.type = "button";
    box.appendChild(play);

    const scrub = document.createElement("div");
    scrub.className = "scrubber-wrap";
    scrub.innerHTML = `<input type="range" aria-label="${zh ? "演示进度" : "Demo position"}" min="0" max="${demo.duration}" step="any">
      <span class="demo-time" aria-hidden="true"></span>`;
    box.appendChild(scrub);
    const range = scrub.querySelector("input"), time = scrub.querySelector("span");
    const clock = t => "0:" + String(Math.floor(t)).padStart(2, "0");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    reduced.addEventListener("change", () => { if (reduced.matches) demo.pause(); });
    const view = demo.canvas.parentElement;
    // Scrubbing holds playback; letting go picks it up again.
    let resume = false;
    range.addEventListener("pointerdown", e => {
      resume = demo.playing;
      demo.pause();
      range.setPointerCapture(e.pointerId);
      view.classList.add("scrubbing");
    });
    range.addEventListener("lostpointercapture", () => {
      view.classList.remove("scrubbing");
      if (resume && demo.t < demo.duration) demo.play();
      resume = false;
    });
    range.addEventListener("input", () => {
      if (demo.playing) demo.pause();
      demo.seek(range.valueAsNumber);
    });

    const seg = document.createElement("div");
    seg.className = "segmented";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", zh ? "切换演示场景" : "Jump to scene");
    box.appendChild(seg);

    const scenes = demo.scenes.map((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = zh ? (s.id === "race" ? "吞吐量对比" : "工作原理") : s.label;
      b.addEventListener("click", () => {
        demo.seek(s.t0);
        if (!reduced.matches) demo.play();
      });
      seg.appendChild(b);
      return { s, b };
    });
    const syncSeg = Motion.segmented(seg);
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
        play.innerHTML = `${ICONS[action]}<span>${zh ? { play: "播放", pause: "暂停", replay: "重播" }[action] : action[0].toUpperCase() + action.slice(1)}</span>`;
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
      range.value = t;
      range.style.setProperty("--pct", (t / demo.duration * 100) + "%");
      const value = String(Math.floor(t));
      if (lastValue !== value) {
        lastValue = value;
        range.setAttribute("aria-valuetext", zh ? `${active.b.textContent}，第 ${value} 秒` : `${active.s.label}, ${value} seconds`);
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
  const syncSchedSeg = Motion.segmented(schedSeg);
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
      toggleBtn.setAttribute("aria-label", zh ? (dark ? "切换至浅色模式" : "切换至深色模式") : (dark ? "Switch to light mode" : "Switch to dark mode"));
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
      const apply = () => {
        document.documentElement.dataset.theme = next;
        syncThemeUI();
      };
      try { localStorage.setItem("relayloop-theme", next); } catch (_) {}
      // Cross-fade the whole page at once, so text, cards and charts change together.
      if (document.startViewTransition) document.startViewTransition(apply); else apply();
    });
  }
  if (mediaDark && mediaDark.addEventListener) {
    mediaDark.addEventListener("change", () => {
      if (!document.documentElement.dataset.theme) syncThemeUI();
    });
  }

  // ------------------------------------------------------------------ charts
  {
    const show = [
      { key: "2DSD (DP=2)", color: "var(--bar-2dsd)" },
      { key: "SSD", color: "var(--bar-ssd)" },
      { key: "DFlash2 (DP=2)", color: "var(--bar-dflash)" },
      { key: "RelayLoop", color: "var(--bar-ours)" },
    ];
    const fig = document.getElementById("fig-speedup"), data = R.m13Benchmarks;
    const chart = window.Charts.groupedBars(fig.querySelector(".chart"), data, { base: "AR (DP=2)", show, max: 4.5, step: 1 });
    fig.querySelector(".legend").innerHTML = show.map((m) => `<span><i class="pill" style="background:${m.color}"></i>${m.key}</span>`).join("") +
      `<span><i class="dash"></i>AR (DP=2) = 1×</span>`;
    const picker = fig.querySelector(".segmented");
    picker.innerHTML = data.C.map((c) => `<button type="button">${c}</button>`).join("");
    const syncPicker = Motion.segmented(picker), buttons = [...picker.querySelectorAll("button")];
    const note = fig.querySelector(".speedup-note");
    const choose = (i) => {
      buttons.forEach((b, j) => { b.classList.toggle("on", i === j); b.setAttribute("aria-pressed", String(i === j)); });
      syncPicker();
      chart.set(i);
      const relay = chart.average("RelayLoop", i).toFixed(2);
      const dflash = chart.average("DFlash2 (DP=2)", i).toFixed(2);
      note.innerHTML = zh
        ? `<b>${data.C[i] === 1 ? "单请求" : `${data.C[i]} 个并发请求`}下，RelayLoop 的平均加速比为 ${relay}×</b>，DFlash2（DP=2）为 ${dflash}×，均以 AR 为基准。` +
          (data.C[i] === 1 ? "单请求时，DP=2 有一张卡空闲。" : "")
        : `<b>${data.C[i] === 1 ? "With one request" : `With ${data.C[i]} concurrent requests`}, RelayLoop averages ${relay}× the speed of AR</b>, ` +
          `against ${dflash}× for DFlash2 (DP=2).` + (data.C[i] === 1 ? " DP=2 leaves one GPU idle here." : "");
    };
    buttons.forEach((b, i) => b.addEventListener("click", () => choose(i)));
    choose(0);
  }

  // ------------------------------------------------------------------ glass slider thumbs
  if (window.Glass) document.querySelectorAll('input[type="range"]').forEach((r) => window.Glass.rangeLens(r));

  // ------------------------------------------------------------------ tables
  document.getElementById("tbl-split").innerHTML = R.splitPoint.map((r) =>
    `<tr><td class="n">${r.R}</td><td class="n">${r.s}</td><td class="n">${fmt(r.x)}</td><td class="n">${fmt(r.s1)}</td></tr>`).join("");

  const keys = Object.keys(R.m13.series);
  document.getElementById("tbl-m13").innerHTML =
    `<thead><tr><th>${zh ? "方法" : "Method"}</th>${R.m13.C.map((c) => `<th class="n">C = ${c}</th>`).join("")}</tr></thead><tbody>` +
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
      return `<div class="rf-panel" role="img" aria-label="${name}${zh ? "，四个 block 共用时 " : ": four blocks finish in "}${end.toFixed(0)} ms">` +
        `<div class="rf-head"><b>${name}</b><span>${end.toFixed(0)} ms</span></div>` +
        rows.map((r, k) => `<div class="rf-row"><em>Block ${k + 1}</em><div class="rf-track">` +
          (r.r0 - r.s0 - start > 0.01 ? `<div class="rf-wait" style="left:${pct(r.s0 + start)};width:${pct(r.r0 - r.s0 - start)}"></div>` : "") +
          bar("start", r.s0, start, "Start", "Draft, pre-loop and loop 1") +
          bar("run", r.r0, run, "Loops 2–3", "Loops 2–3 and final check") +
          (r.baton ? `<div class="rf-baton" style="left:${pct(r.baton)}"></div>` : "") +
          `</div></div>`).join("") + `</div>`;
    };
    document.querySelector("#fig-relay .relay-fig-plot").innerHTML =
      panel(zh ? "逐块起跑" : "Four solo starts", solo) + panel(zh ? "接力起跑" : "Relay", relay);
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
      if (zh) copyBtn.querySelector("span").textContent = "已复制";
      clearTimeout(timer);
      timer = setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.innerHTML = origHtml;
      }, 2000);
    });
  }

  // ------------------------------------------------------------------ nav highlight
  const links = [...document.querySelectorAll(".nav-links a[href^='#']")];
  const sections = links
    .map((a) => ({ a, el: document.querySelector(a.getAttribute("href")) }))
    .filter((item) => item.el);

  // The pill behind the current section glides from link to link.
  const pill = document.createElement("span");
  pill.className = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  const navLinks = document.querySelector(".nav-links");
  navLinks.prepend(pill);
  const pillMove = Motion.spring([0, 0], ([x, w]) => {
    pill.style.width = `${w}px`;
    pill.style.transform = `translateX(${x}px)`;
  }, { response: 0.4 });
  let current = null;
  const movePill = (a, jump) => {
    if (a) {
      const spot = [a.offsetLeft, a.offsetWidth];
      if (jump || !current) pillMove.jump(spot); else pillMove.to(spot);
      // On a phone the links scroll sideways: keep the current one in view.
      const row = navLinks.parentElement;
      if (row.scrollWidth > row.clientWidth) {
        const left = navLinks.offsetLeft + a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2;
        row.scrollTo({ left, behavior: jump || Motion.calm.matches ? "auto" : "smooth" });
      }
    }
    else navLinks.parentElement.scrollTo({ left: 0, behavior: Motion.calm.matches ? "auto" : "smooth" });  // back at the top: show the name again
    pill.classList.toggle("on", !!a);
    current = a;
  };
  new ResizeObserver(() => movePill(current, true)).observe(navLinks);

  let ticking = false;
  const updateScrollUI = () => {
    ticking = false;
    let activeId = null;
    for (const { el } of sections) {
      if (el.getBoundingClientRect().top <= 140) activeId = el.id;
    }
    let active = null;
    for (const { a, el } of sections) {
      a.classList.toggle("active", el.id === activeId);
      if (el.id === activeId) active = a;
    }
    if (active !== current) movePill(active);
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
