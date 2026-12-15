// RelayLoop replay and schedule figure. render(t) takes time in seconds.
// Palette & surface rhythm mirror the HybridCache TMLR figure system (figstyle.py).
(function () {
  const W = 1280, H = 720;
  const FONT_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const FONT_DISPLAY = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';

  // Print-softened Apple HIG Light palette (exact tokens from HybridCache figstyle.py)
  const LIGHT = {
    bg: "#f5f5f7",              // PANEL
    panel: "#eaeaef",           // PANEL_SUB (stepped inner surface, no harsh white boxes)
    panelBorder: "rgba(29, 29, 31, 0.04)",
    oursPanel: "#e8f0fe",       // KV_TINT
    oursBorder: "#9bc2fa",      // PALE
    hairline: "#dfdfe5",        // GRID
    axis: "#aeaeb2",            // AXIS
    ink: "#1d1d1f",             // INK
    text: "#424245",            // TEXT
    ink2: "#6e6e73",            // MUTED
    ink3: "#8e929b",            // SLATE
    ours: "#4c86f2",            // Blue ramp mid (Loop & RelayLoop)
    oursDeep: "#1b5bbf",        // DEEP
    plain: "#e46361",           // WARN (soft coral)
    ar: "#8e96a8",              // Cool slate (DFlash2 DP=2)
    accent: "#1b5bbf",
    draft: "#58a85a",           // GREEN (DFlash2 drafter)
    prelude: "#7ccbff",         // Blue ramp light (Bright Sky Pre-loop)
    preludeInk: "#0a345c",
    coda: "#123278",            // Blue ramp deep (Deep Navy Post-loop + head)
    review: "#eb8f44",          // ORANGE (Early exit)
    ssd: "#2ca0a8",             // TEAL (SSD baseline only)
    hitBg: "#e3f5eb",           // OK_SOFT
    hitInk: "#227948",          // OK_DEEP
    missBg: "#fdeceb",          // soft coral tint
    missInk: "#b63a38",         // WARN_DEEP
    track: "#e2e3e9",           // TRACK_BG
    doneBg: "#3a3f4b",          // STAGE_3 graphite
    doneInk: "#ffffff",
    glow: "rgba(85, 141, 245, 0.09)",
  };

  // Harmonized Dark counterpart
  const DARK = {
    bg: "#16171a",
    panel: "#1f2025",
    panelBorder: "rgba(255, 255, 255, 0.06)",
    oursPanel: "rgba(91, 155, 255, 0.13)",
    oursBorder: "rgba(91, 155, 255, 0.34)",
    hairline: "#2c2e35",
    axis: "#6e6e77",
    ink: "#f5f5f7",
    text: "#d1d1d6",
    ink2: "#9898a0",
    ink3: "#7d7d86",
    ours: "#5898ff",            // Blue ramp mid (Loop & RelayLoop)
    oursDeep: "#7cb0ff",
    plain: "#ee7774",
    ar: "#6d7587",
    accent: "#7cb0ff",
    draft: "#68be6a",           // GREEN (DFlash2 drafter)
    prelude: "#82d0ff",         // Blue ramp light (Bright Sky Pre-loop)
    preludeInk: "#092746",
    coda: "#1b418f",            // Blue ramp deep (Deep Navy Post-loop + head)
    review: "#f0a060",          // ORANGE (Early exit)
    ssd: "#3fb8c0",             // TEAL (SSD baseline only)
    hitBg: "rgba(78, 194, 126, 0.16)",
    hitInk: "#6bd696",
    missBg: "rgba(238, 119, 116, 0.16)",
    missInk: "#f59592",
    track: "#282a30",
    doneBg: "#d6dbe6",
    doneInk: "#16171a",
    glow: "rgba(91, 155, 255, 0.14)",
  };

  function getPalette() {
    if (document.body && document.body.classList.contains("record")) return LIGHT;
    const explicit = document.documentElement && document.documentElement.dataset.theme;
    if (explicit === "dark") return DARK;
    if (explicit === "light") return LIGHT;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? DARK : LIGHT;
  }

  const SCENES = [
    { id: "race", t0: 0, t1: 15.5, label: "Race" },
    { id: "schedule", t0: 15.5, t1: 38, label: "How it works" },
  ];
  const DURATION = SCENES[SCENES.length - 1].t1;
  const MIN_TEXT = 14;
  const RACE_LEAD = 0.8;
  const SLOW = 1 / 16;          // 16× slow motion for the two concurrent requests
  const SCHED_HITS = [true, true, false, true, true, true, true];
  const SCHED_SPAN = 90;

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
  const fadeIn = (t, t0, d = 0.5) => ease((t - t0) / d);

  class Demo {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.data = window.DEMO_DATA;
      this.res = window.RESULTS;
      this.S = window.Schedule;
      this.C = getPalette();
      this.t = 0;
      this.playing = false;
      this.onTick = opts.onTick || null;
      this._raf = null;
      this._prepareRace();
      this._prepareSchedule();
      this.figure = opts.figure;
      this.windowMs = [0, SCHED_SPAN];
      this.zoomSpeed = [0, 0];
      if (opts.walkthrough) {
        this.walkthrough = opts.walkthrough;
        this.showStep = window.createWalkthrough(this, this.walkthrough);
      }
      this.resize(opts.pixelWidth || canvas.clientWidth || W);
    }

    get duration() { return DURATION; }
    get scenes() { return SCENES; }

    refreshTheme() {
      this.C = getPalette();
      this._updateLaneColors();
      this.render(this.t);
    }

    resize(pixelWidth) {
      if (!pixelWidth) return;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(pixelWidth * dpr);
      this.canvas.width = w;
      this.compact = !!this.walkthrough && pixelWidth < 700;
      // Keep labels legible on phones and use a finer scale on wide timelines.
      const chartWidth = Math.max(330, pixelWidth * clamp(pixelWidth / 680, 1, 1.16));
      this.viewWidth = this.figure ? chartWidth : this.compact ? Math.max(360, pixelWidth) : W;
      this.scale = w / this.viewWidth;
      this.viewHeight = this.figure ? 453 : this.compact ? 555 : H;
      this.canvas.height = Math.round(this.scale * this.viewHeight);
      this.render(this.t);
    }

    play() {
      if (this.playing) return;
      this.playing = true;
      // Use the frame clock throughout. The first frame can predate play().
      let last;
      const step = (now) => {
        if (!this.playing) return;
        if (last !== undefined) this.t += (now - last) / 1000;
        last = now;
        if (this.t >= DURATION) { this.t = DURATION; this.playing = false; }
        this.render(this.t);
        if (this.onTick) this.onTick(this.t, this.playing);
        if (this.playing) this._raf = requestAnimationFrame(step);
      };
      this._raf = requestAnimationFrame(step);
    }

    pause() {
      this.playing = false;
      if (this._raf) cancelAnimationFrame(this._raf);
      if (this.onTick) this.onTick(this.t, false);
    }

    seek(t) {
      this.t = clamp(t, 0, DURATION);
      this.render(this.t);
      if (this.onTick) this.onTick(this.t, this.playing);
    }

    render(t) {
      this.C = getPalette();
      this._updateLaneColors();
      if (this.walkthrough) {
        const local = t - SCENES[1].t0;
        if (this.canvas.inert !== (local >= 0)) {
          this.canvas.inert = local >= 0;
          this.walkthrough.inert = local < 0;
        }
        if (local >= 0) {
          this.showStep(local);
          return;
        }
      }
      const ctx = this.ctx, C = this.C;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
      for (const s of SCENES) {
        const isFirst = s === SCENES[0];
        const isLast = s === SCENES[SCENES.length - 1];
        if (t >= s.t0 && t < s.t1 + (isLast ? 1 : 0)) {
          const local = t - s.t0, len = s.t1 - s.t0;
          const alpha = this.walkthrough ? 1 : Math.min(isFirst ? 1 : fadeIn(local, 0, 0.45), isLast ? 1 : 1 - fadeIn(local, len - 0.45, 0.45));
          ctx.save();
          ctx.globalAlpha = alpha;
          this["_" + s.id](local, len);
          ctx.restore();
        }
      }
    }

    // ---------------------------------------------------------------- helpers
    _text(str, x, y, { size = 16, weight = 400, color = null, align = "left", font = FONT_SANS, italic = false, base = "alphabetic" } = {}) {
      const ctx = this.ctx;
      size = Math.max(size, MIN_TEXT);
      ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${font}`;
      ctx.fillStyle = color || this.C.ink;
      ctx.textAlign = align;
      ctx.textBaseline = base;
      ctx.fillText(str, x, y);
      return ctx.measureText(str).width;
    }

    _round(x, y, w, h, r, fill, stroke, lineWidth = 1) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    }

    _dashedLine(x1, y1, x2, y2, color, dash = [4, 4], width = 1) {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    _hatch(x, y, w, h, color, r = 0) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.clip();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      for (let i = -h; i < w + h; i += 7) {
        ctx.beginPath();
        ctx.moveTo(x + i, y + h);
        ctx.lineTo(x + i + h, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _logo(x, y, s) {
      const ctx = this.ctx, C = this.C;
      const scale = s / 64;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.lineWidth = 5.8;
      ctx.lineCap = "round";
      const baseAlpha = ctx.globalAlpha;
      const stroke = (d, color, alpha = 1) => {
        ctx.globalAlpha = baseAlpha * alpha;
        ctx.strokeStyle = color;
        ctx.stroke(new Path2D(d));
      };
      stroke("M37.15 37.40 A11.5 11.5 0 0 1 27 43.5 H17 A11.5 11.5 0 1 1 17 20.5 H20.5", C.ink, 1);
      stroke("M25.84 34.78 A11.5 11.5 0 0 1 37 20.5 H47", C.ours, 1);
      stroke("M54.70 23.45 A11.5 11.5 0 0 1 57.94 28.45", C.ours, 0.76);
      stroke("M57.51 36.68 A11.5 11.5 0 0 1 53.76 41.30", C.ours, 0.48);
      stroke("M45.8 43.5 H42.5", C.ours, 0.26);
      ctx.restore();
    }

    // ---------------------------------------------------------------- title
    _title(t) {
      const ctx = this.ctx, C = this.C;
      const grad = ctx.createRadialGradient(W / 2, 260, 20, W / 2, 260, 360);
      grad.addColorStop(0, C.glow);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      this._logo(W / 2 - 54, 158, 108);
      this._text("RelayLoop", W / 2, 326, { size: 76, weight: 600, font: FONT_DISPLAY, align: "center" });
      this._text("Split the loop across two GPUs to speculate ahead on looped transformers.", W / 2, 378,
        { size: 23, color: C.ink2, align: "center", font: FONT_DISPLAY });

      const chips = ["Same 2 × A100 budget", "Greedy decoding", "No training", "TML-d24-varloop R=3 + DFlash2"];
      ctx.font = `500 15px ${FONT_SANS}`;
      const widths = chips.map((c) => ctx.measureText(c).width + 30);
      const gap = 12;
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
      let x = (W - totalW) / 2;
      const chipAlpha = t < 0.05 ? 1 : (0.85 + 0.15 * fadeIn(t, 0.3, 0.7));
      ctx.save();
      ctx.globalAlpha *= chipAlpha;
      chips.forEach((c, idx) => {
        const w = widths[idx];
        this._round(x, 428, w, 34, 17, C.panel, C.panelBorder);
        this._text(c, x + w / 2, 450, { size: 15, weight: 500, align: "center", color: C.text });
        x += w + gap;
      });
      ctx.restore();
    }

    // ---------------------------------------------------------------- race (C = 2 concurrent requests on 2 × A100)
    _prepareRace() {
      const d = this.data, S = this.S;
      const r1Pieces = d.pieces, r1Rounds = d.rounds;
      const r2Pieces = d.req2.pieces, r2Rounds = d.req2.rounds;
      const n1 = r1Pieces.length, n2 = r2Pieces.length, nTot = n1 + n2;
      const c2 = d.c2_tok_s || { dp2: 374.69, ours: 432.51 };

      // Count active rounds needed for each request to finish its displayed output
      const countRounds = (rounds, n) => {
        let tok = 0, k = 0;
        for (; k < rounds.length && tok < n; k++) tok += rounds[k].j + 1;
        return Math.max(1, k);
      };
      const k1 = countRounds(r1Rounds, n1);
      const k2 = countRounds(r2Rounds, n2);
      const kMax = Math.max(k1, k2);

      // Calibrate per-round durations directly to measured M13 2×A100 C=2 equal-weight throughput (tok/s):
      //   DFlash2 (DP=2): 374.69 tok/s (1.00×) — GPU 0 serves Req 1, GPU 1 serves Req 2
      //   RelayLoop:      432.51 tok/s (1.15×) — GPU B & GPU A relay the loop across both requests
      const dp2TotalMs = (nTot / c2.dp2) * 1000;
      const oursTotalMs = (nTot / c2.ours) * 1000;

      const dp2Ms1 = dp2TotalMs / k1, dp2Ms2 = dp2TotalMs / k2;

      // Preserve authentic early-exit hit/miss cadence for RelayLoop while matching exact M13 C=2 total time
      const oursWeights = [];
      for (let i = 0; i < kMax; i++) {
        const h1 = r1Rounds[Math.min(i, r1Rounds.length - 1)].hit;
        const h2 = r2Rounds[Math.min(i, r2Rounds.length - 1)].hit;
        oursWeights.push(h1 && h2 ? 0.86 : (h1 || h2) ? 1.06 : 1.32);
      }
      const wSum = oursWeights.reduce((a, b) => a + b, 0);
      const oursStep = (_, idx) => (oursWeights[Math.min(idx, oursWeights.length - 1)] / wSum) * oursTotalMs;

      this.req1Pieces = r1Pieces;
      this.req1Think = d.think_len;
      this.req2Pieces = r2Pieces;
      this.req2Think = d.req2.think_len;
      this.totalPieces = nTot;

      this.lanes = [
        {
          key: "dp2", name: "DFlash2 (DP=2)", hw: "One request per GPU",
          tags: ["GPU 0", "GPU 1"], color: this.C.ar, ratio: "1.00×",
          commits1: S.commitsBlocks(r1Rounds, n1, () => dp2Ms1),
          commits2: S.commitsBlocks(r2Rounds, n2, () => dp2Ms2),
        },
        {
          key: "ours", name: "RelayLoop", hw: "Both GPUs per request",
          tags: ["GPU A↔B", "GPU A↔B"], color: this.C.ours, ratio: "1.15×",
          commits1: S.commitsBlocks(r1Rounds, n1, oursStep),
          commits2: S.commitsBlocks(r2Rounds, n2, oursStep),
        },
      ];
      this._layoutRace();
    }

    _updateLaneColors() {
      if (!this.lanes) return;
      for (const ln of this.lanes) {
        ln.color = ln.key === "ours" ? this.C.ours : this.C.ar;
      }
    }

    _layoutStream(pieces, thinkLen, x0, x1) {
      const ctx = this.ctx;
      const lh = 25;
      const pos = [];
      let x = x0, y = 0;
      pieces.forEach((p, i) => {
        if (p === "\n") { x = x0; y += lh; pos.push(null); return; }
        let s = p;
        if (x === x0) s = s.replace(/^ /, "");
        const think = i < thinkLen;
        ctx.font = `${think ? "italic " : ""}400 18px ${FONT_SANS}`;
        const w = ctx.measureText(s).width;
        if (x + w > x1) { x = x0; y += lh; s = s.replace(/^ /, ""); }
        const w2 = ctx.measureText(s).width;
        pos.push({ s, x, y, w: w2, think });
        x += w2;
        if (think && i === thinkLen - 1) { x = x0; y += lh * 1.4; }
      });
      return pos;
    }

    _layoutRace() {
      // Two side-by-side request panes inside each lane: Req 1 (left) and Req 2 (right)
      this.racePos1 = this._layoutStream(this.req1Pieces, this.req1Think, 358, 774);
      this.racePos2 = this._layoutStream(this.req2Pieces, this.req2Think, 804, 1220);
    }

    _race(t) {
      const C = this.C;
      const sim = Math.max(0, (t - RACE_LEAD) * 1000 * SLOW);
      if (this.compact) {
        this._text("Two requests on two A100s", 10, 30, { size: 22, weight: 600, font: FONT_DISPLAY });
        this._text("Greedy decoding · 16× slow motion", 10, 55, { size: 15, color: C.ink2 });
        this.lanes.forEach((ln, i) => this._compactLane(ln, 86 + i * 232, sim));
        return;
      }
      this._text("Two requests on two A100s", 48, 61, { size: 37, weight: 600, font: FONT_DISPLAY });
      this._text("Greedy decoding · 16× slow motion", W - 48, 59, { size: 20, color: C.ink2, align: "right" });
      this.lanes.forEach((ln, i) => this._lane(ln, 40, 102 + i * 304, 1200, 282, sim, t));
    }

    _progress(commits, sim) {
      let k = -1;
      while (k + 1 < commits.length && commits[k + 1].t <= sim) k++;
      return { k, done: k >= 0 ? commits[k].n : 0, finished: k === commits.length - 1, endT: commits.at(-1).t };
    }

    _compactLane(ln, y, sim) {
      const C = this.C, ours = ln.key === "ours", w = this.viewWidth;
      const streams = [this._progress(ln.commits1, sim), this._progress(ln.commits2, sim)];
      const finished = streams.every(s => s.finished);
      this._round(0, y, w, 214, 18, ours ? C.oursPanel : C.panel, ours ? C.oursBorder : null);
      this._text(ln.name, 18, y + 31, { size: 20, weight: 600 });
      this._text(finished ? "✓ " + ln.ratio : "Running", w - 18, y + 30,
        { size: 16, weight: 600, color: ours ? C.oursDeep : C.text, align: "right" });
      this._text(ln.hw, 18, y + 54, { size: 15, color: C.ink2 });
      streams.forEach(({ done }, i) => {
        const total = i ? this.req2Pieces.length : this.req1Pieces.length;
        const top = y + 92 + i * 47;
        this._text(i ? "2 · Summary" : "1 · Math", 18, top, { size: 16, weight: 500 });
        this._text(`${done} / ${total} tokens`, w - 18, top, { size: 15, color: C.text, align: "right" });
        this._round(18, top + 10, w - 36, 8, 4, C.track);
        if (done) this._round(18, top + 10, (w - 36) * done / total, 8, 4, ln.color);
      });
      const elapsed = finished ? Math.max(...streams.map(s => s.endT)) : sim;
      const tokens = streams[0].done + streams[1].done;
      this._text(`${(elapsed / 1000).toFixed(3)} s`, 18, y + 193, { size: 16, color: C.text });
      this._text(tokens ? `${Math.round(tokens * 1000 / elapsed)} tok/s` : "—", w - 18, y + 193,
        { size: 16, align: "right", weight: 600, color: ours ? C.oursDeep : C.text });
    }

    _drawStreamPane(ln, commits, racePos, paneX, paneY, paneW, paneH, title, task, tag, sim, t) {
      const ctx = this.ctx, C = this.C;
      const progress = this._progress(commits, sim);
      const { k, done, finished } = progress;
      // Mini pane header (request title + GPU assignment tag)
      this._text(title, paneX, paneY + 23, { size: 18, weight: 600, color: C.text });
      this._text(tag, paneX + paneW, paneY + 23, { size: 18, weight: 500, color: ln.key === "ours" ? C.oursDeep : C.ink3, align: "right" });

      if (!done) {
        this._text(task, paneX, paneY + 58, { size: 17, color: C.ink2 });
        return progress;
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(paneX - 2, paneY + 36, paneW + 4, paneH - 42);
      ctx.clip();
      let last = done - 1;
      while (last >= 0 && !racePos[last]) last--;
      const cursor = racePos[last] || { x: paneX, y: 0, w: 0 };
      const scroll = Math.max(0, cursor.y - 7 * 25);
      const blk = k >= 0 ? commits[k].block : [0, 0];
      const age = k >= 0 ? (sim - commits[k].t) / SLOW / 1000 : 9;
      for (let i = 0; i < done; i++) {
        const p = racePos[i];
        if (!p) continue;
        const py = paneY + 58 + p.y - scroll;
        if (py < paneY + 48) continue;
        if (i >= blk[0] && i < blk[1] && age < 0.45) {
          ctx.fillStyle = ln.color + "33";
          ctx.beginPath();
          ctx.roundRect(p.x - 1, py - 17, p.w + 2, 23, 4);
          ctx.fill();
        }
        this._text(p.s, p.x, py, { size: 18, italic: p.think, color: p.think ? C.ink3 : C.ink });
      }
      if (!finished) {
        const p = cursor;
        if (Math.floor(t * 3) % 2 === 0) {
          ctx.fillStyle = ln.color;
          ctx.beginPath();
          ctx.roundRect(p.x + p.w + 2, paneY + 58 + p.y - scroll - 16, 2.2, 20, 1.2);
          ctx.fill();
        }
      }
      ctx.restore();
      return progress;
    }

    _lane(ln, x, y, w, h, sim, t) {
      const ctx = this.ctx, C = this.C, nTot = this.totalPieces;
      const isOurs = ln.key === "ours";
      this._round(x, y, w, h, 20, isOurs ? C.oursPanel : C.panel, isOurs ? C.oursBorder : null, 1.15);

      ctx.fillStyle = isOurs ? C.oursBorder : C.hairline;
      ctx.fillRect(x + 298, y + 18, 1, h - 36);
      ctx.fillRect(789, y + 18, 1, h - 36);

      // Draw both concurrent request panes first so telemetry sums exact live progress
      const s1 = this._drawStreamPane(
        ln, ln.commits1, this.racePos1,
        358, y + 12, 416, h - 20, "Request 1 · Math", "Find the total clip sales for April and May.", ln.tags[0], sim, t
      );
      const s2 = this._drawStreamPane(
        ln, ln.commits2, this.racePos2,
        804, y + 12, 416, h - 20, "Request 2 · Summary", "Summarize speculative decoding in three bullets.", ln.tags[1], sim, t
      );

      // Left telemetry column
      this._round(x + 22, y + 24, 13, 13, 6.5, ln.color);
      this._text(ln.name, x + 44, y + 38, { size: 24, weight: 600, font: FONT_DISPLAY });
      this._text(ln.hw, x + 22, y + 68, { size: 18, color: C.ink2 });

      const done = s1.done + s2.done;
      const finished = s1.finished && s2.finished;
      const finishMs = Math.max(s1.endT, s2.endT);
      const clockMs = finished ? finishMs : sim;

      const countWidth = this._text(`${done} / ${nTot}`, x + 22, y + 129, {
        size: 40, weight: 600, font: FONT_DISPLAY, color: isOurs ? C.oursDeep : C.ink,
      });
      this._text("tokens", x + 32 + countWidth, y + 128, { size: 20, color: C.ink2 });
      const rate = done > 0 ? (done / (clockMs / 1000)) : 0;
      this._text(`${(clockMs / 1000).toFixed(3)} s  ·  ${rate ? `${Math.round(rate)} tok/s` : "—"}`, x + 22, y + 162, {
        size: 18, color: C.ink2,
      });

      this._round(x + 22, y + 185, 254, 9, 4.5, C.track);
      if (done) this._round(x + 22, y + 185, 254 * done / nTot, 9, 4.5, ln.color);
      if (finished) {
        this._text(`✓ Both done · ${ln.ratio}`, x + 22, y + 244,
          { size: 19, weight: 600, color: isOurs ? C.oursDeep : C.text });
      }
    }

    // ---------------------------------------------------------------- schedule (C = 2 concurrent requests on 2 × A100)
    _prepareSchedule() {
      this.plainSched = this.S.plainScheduleC2(5);
      this.ssdSched = this.S.ssdScheduleC2(SCHED_HITS);
      this.splitSched = this.S.splitScheduleC2(SCHED_HITS);
    }

    _stageColor(kind) {
      const C = this.C;
      if (kind === "draft") return { color: C.draft, ink: "#ffffff" };
      if (kind === "prelude") return { color: C.prelude, ink: C.preludeInk };
      if (kind === "coda") return { color: C.coda, ink: "#ffffff" };
      if (kind === "review") return { color: C.review, ink: "#ffffff" };
      return { color: C.ours, ink: "#ffffff" };
    }

    // Zoom both endpoints together. Retarget the current position and velocity on each click.
    focusSchedule(start, end) {
      if (this.zoomFrame) cancelAnimationFrame(this.zoomFrame);
      const target = [start, end];
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let last = performance.now();
      const tick = now => {
        const dt = Math.max(0, now - last) / 1000;
        last = now;
        const omega = 12, decay = Math.exp(-omega * dt);
        let moving = false;
        this.windowMs.forEach((value, i) => {
          const delta = value - target[i];
          const slope = this.zoomSpeed[i] + omega * delta;
          const offset = (delta + slope * dt) * decay;
          const velocity = (this.zoomSpeed[i] - omega * slope * dt) * decay;
          const settled = reduced || (Math.abs(offset) < 0.015 && Math.abs(velocity) < 0.2);
          this.windowMs[i] = target[i] + (settled ? 0 : offset);
          this.zoomSpeed[i] = settled ? 0 : velocity;
          if (!settled) moving = true;
        });
        this.render(this.t);
        this.zoomFrame = moving ? requestAnimationFrame(tick) : null;
      };
      tick(last);
    }

    _schedule(t, len) {
      const C = this.C, ctx = this.ctx;
      const [start, end] = this.windowMs;
      const width = this.viewWidth, narrow = width < 590;
      const pad = narrow ? 14 : 28, x0 = pad + (narrow ? 55 : 78), x1 = width - pad;
      const px = (x1 - x0) / (end - start);
      const x = ms => x0 + (ms - start) * px;
      const head = this.figure ? end : SCHED_SPAN * clamp((t - 1.2) / (len - 4.2), 0, 1);
      const groups = [
        ["DFlash2 (DP=2)", "One request per GPU", this.plainSched, "dp0", "dp1", C.ink],
        ["SSD", "GPU B drafts. GPU A runs all three loops.", this.ssdSched, "ssdB", "ssdA", C.ssd],
        ["RelayLoop", "GPU B runs loop 1. GPU A finishes loops 2 and 3.", this.splitSched, "B", "A", C.oursDeep],
      ];
      const labels = { draft: "Draft", prelude: "Pre", review: "Exit", p1: "L1", p2: "L2", p3: "L3", coda: "Post" };
      const rowH = 22, gap = 21;
      const interval = px >= 15 ? 5 : px >= 5.8 ? 10 : px >= 3.4 ? 15 : 30;
      this._text("ms", pad, 19, { color: C.ink2, weight: 500 });
      for (let ms = 0; ms <= SCHED_SPAN; ms += interval) {
        if (ms < start || ms > end) continue;
        this._text(String(ms), x(ms), 19, { color: C.ink2, align: "center" });
      }

      groups.forEach(([name, description, schedule, upper, lower, color], i) => {
        const top = 38 + i * 143;
        const yB = top + 29, yA = yB + rowH + gap;
        const count = schedule.events.filter(e => e.verdict <= head).length * 2;
        const total = `${count} blocks`;
        const labelW = this._text(name, pad, top + 14, { size: narrow ? 16 : 18, weight: 600, font: FONT_DISPLAY, color });
        const totalW = this._text(total, x1, top + 14, { size: narrow ? 15 : 17, weight: 600, align: "right", color });
        ctx.font = `400 14px ${FONT_SANS}`;
        if (ctx.measureText(description).width + labelW + totalW + 50 < width - 2 * pad) {
          this._text(description, pad + labelW + 16, top + 13, { color: C.ink2 });
        }
        for (const [lane, y, gpu] of [[upper, yB, i ? "B" : "0"], [lower, yA, i ? "A" : "1"]]) {
          this._text("GPU " + gpu, pad, y + 16, { weight: 500, color: C.text });
          this._round(x0, y, x1 - x0, rowH, 5, C.panel);
          for (const seg of schedule.segs) {
            if (seg.lane !== lane || seg.t1 <= start || seg.t0 >= head) continue;
            const left = x(Math.max(start, seg.t0));
            const w = x(Math.min(head, seg.t1)) - left;
            const inset = Math.min(w * 0.08, 0.85);
            const r = Math.min(5, w / 4);
            const st = this._stageColor(seg.kind);
            ctx.save();
            const faded = seg.wasted && schedule.events[seg.block - 1].verdict <= head;
            if (faded) ctx.globalAlpha *= 0.28;
            this._round(left + inset, y, w - inset * 2, rowH, r, st.color);
            if (seg.recompute) this._hatch(left + inset, y, w - inset * 2, rowH, "rgba(255,255,255,0.48)", r);
            const label = labels[seg.kind];
            ctx.font = `600 14px ${FONT_SANS}`;
            if (ctx.measureText(label).width + 10 <= w) {
              if (faded) ctx.globalAlpha /= 0.28;
              this._text(label, left + w / 2, y + 16, { weight: 600, align: "center", color: faded ? C.text : st.ink });
            }
            ctx.restore();
          }
        }
        for (let ms = interval; ms < SCHED_SPAN; ms += interval) {
          if (ms > start && ms < end) this._dashedLine(x(ms), yB + rowH, x(ms), yA, C.hairline);
        }
        this._text(narrow ? "Blocks" : "Verified", pad, yA + rowH + 21, { color: C.ink2 });
        for (const [k, ev] of schedule.events.entries()) {
          if (ev.verdict >= start && ev.verdict <= head) {
            const vx = x(ev.verdict);
            this._commitTick(vx, yA + rowH + 1, String((k + 1) * 2));
            if (ev.hit === false) {
              this._transfer(vx, yA - 3, yB + rowH + 3, C.missInk);
              const previous = schedule.events[k - 1];
              if (!previous || (ev.verdict - previous.ship1) * px > 48) {
                this._text("Miss", vx - 9, yA - 6, { align: "right", weight: 600, color: C.missInk });
              }
            }
          }
          if (ev.ship1 >= start && ev.ship1 <= head) {
            const ready = schedule.segs.find(s => s.lane === upper && s.block === k + 1 &&
              s.kind === (upper === "B" ? "p1" : "draft") && !s.wasted);
            const from = Math.max(x0, x(ready.t1));
            const to = x(ev.ship1);
            const bend = yB + rowH + 7;
            if (to - from > 8) {
              ctx.beginPath();
              ctx.moveTo(from - 2, yB + rowH + 1);
              ctx.lineTo(from - 2, bend);
              ctx.lineTo(to, bend);
              ctx.strokeStyle = C.text;
              ctx.lineWidth = 1.5;
              ctx.lineJoin = "round";
              ctx.stroke();
              this._transfer(to, bend - .75, yA - 3, C.text);
            } else {
              this._transfer(to, yB + rowH + 3, yA - 3, C.text);
            }
          }
          if (upper === "ssdB") {
            const draft = schedule.segs.find(s => s.lane === upper && s.speculative && s.block === k + 1);
            const from = x(Math.max(start, draft.t1)), to = x(Math.min(head, ev.verdict));
            if (to - from > 50) this._text("Idle", (from + to) / 2, yB + 16, { align: "center", color: C.ink2 });
          }
        }
        if (i < 2) {
          ctx.fillStyle = C.hairline;
          ctx.fillRect(pad, top + 128, width - 2 * pad, 1);
        }
      });
    }

    _transfer(x, from, to, color) {
      const ctx = this.ctx;
      const tail = to - Math.sign(to - from) * 5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, from);
      ctx.lineTo(x, to);
      ctx.moveTo(x - 4, tail);
      ctx.lineTo(x, to);
      ctx.lineTo(x + 4, tail);
      ctx.stroke();
    }

    _commitTick(x, y, label) {
      const ctx = this.ctx, C = this.C;
      ctx.fillStyle = C.text;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3.5, y + 6);
      ctx.lineTo(x + 3.5, y + 6);
      ctx.fill();
      this._text(label, x, y + 21, { size: 14, color: C.ink2, align: "center" });
    }

    // ---------------------------------------------------------------- end
    _end() {
      const ctx = this.ctx, C = this.C;
      const grad = ctx.createRadialGradient(W / 2, 280, 20, W / 2, 280, 360);
      grad.addColorStop(0, C.glow);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      this._logo(W / 2 - 48, 184, 96);
      this._text("RelayLoop", W / 2, 340, { size: 64, weight: 600, font: FONT_DISPLAY, align: "center" });
      this._text("Outperforms DFlash2 (DP=2) on equal 2-GPU hardware across 1–8 requests, with no training.", W / 2, 394,
        { size: 22, color: C.ink2, align: "center", font: FONT_DISPLAY });
      this._text("relayloop.github.io", W / 2, 452, { size: 18, weight: 500, color: C.accent, align: "center" });
    }
  }

  window.RelayLoopDemo = Demo;
})();
