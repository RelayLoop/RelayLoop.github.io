// RelayLoop demo: one deterministic canvas animation, render(t) for any t in seconds.
// Used live on the page and recorded to video (record.html). Data: window.DEMO_DATA, window.Schedule, window.RESULTS.
(function () {
  const W = 1280, H = 720;
  const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const FONT_SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  const C = {
    bg: "#ffffff", panel: "#f6f7f9", hairline: "#e4e6ea", ink: "#191919", ink2: "#5f6368", ink3: "#8a8f96",
    ours: "#257de0", plain: "#f47230", ar: "#9aa0a6", accent: "#1b64be",
    track: "#f3e2da", trackLine: "#ffffff", baton: "#191919",
  };
  const SCENES = [
    { id: "title", t0: 0, t1: 4.5, label: "Intro" },
    { id: "race", t0: 4.5, t1: 26, label: "Race" },
    { id: "schedule", t0: 26, t1: 48, label: "How it works" },
    { id: "results", t0: 48, t1: 55.5, label: "Results" },
    { id: "end", t0: 55.5, t1: 59.5, label: "End" },
  ];
  const DURATION = SCENES[SCENES.length - 1].t1;
  const RACE_LEAD = 0.9;      // seconds of race scene before the clocks start
  const SLOW = 0.1;           // simulated ms per real ms (10x slow motion)
  const SCHED_HITS = [true, true, false, true, true, true, true];
  const SCHED_SPAN = 80;      // ms shown on the schedule axis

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
      this.t = 0;
      this.playing = false;
      this.onTick = opts.onTick || null;
      this._raf = null;
      this._prepareRace();
      this._prepareSchedule();
      this.resize(opts.pixelWidth || canvas.clientWidth || W);
    }

    get duration() { return DURATION; }
    get scenes() { return SCENES; }

    resize(pixelWidth) {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(pixelWidth * dpr);
      this.canvas.width = w;
      this.canvas.height = Math.round((w * H) / W);
      this.scale = w / W;
      this.render(this.t);
    }

    play() {
      if (this.playing) return;
      this.playing = true;
      let last = performance.now();
      const step = (now) => {
        if (!this.playing) return;
        this.t += (now - last) / 1000;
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
      const ctx = this.ctx;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
      for (const s of SCENES) {
        if (t >= s.t0 && t < s.t1 + (s === SCENES[SCENES.length - 1] ? 1 : 0)) {
          const local = t - s.t0, len = s.t1 - s.t0;
          const alpha = Math.min(s === SCENES[0] ? 1 : fadeIn(local, 0, 0.45), 1 - fadeIn(local, len - 0.45, 0.45));
          ctx.save();
          ctx.globalAlpha = s.id === "end" ? fadeIn(local, 0, 0.45) : alpha;
          this["_" + s.id](local, len);
          ctx.restore();
        }
      }
    }

    // ---------------------------------------------------------------- helpers
    _text(str, x, y, { size = 16, weight = 400, color = C.ink, align = "left", font = FONT_SANS, italic = false, base = "alphabetic" } = {}) {
      const ctx = this.ctx;
      ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${font}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = base;
      ctx.fillText(str, x, y);
      return ctx.measureText(str).width;
    }

    _round(x, y, w, h, r, fill, stroke) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
    }

    _hatch(x, y, w, h, color) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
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
      // two rounded GPUs joined by an arc: the relay between them
      const ctx = this.ctx;
      this._round(x, y + s * 0.45, s * 0.36, s * 0.42, s * 0.08, C.ours);
      this._round(x + s * 0.64, y + s * 0.45, s * 0.36, s * 0.42, s * 0.08, C.accent);
      ctx.beginPath();
      ctx.lineWidth = s * 0.09;
      ctx.lineCap = "round";
      ctx.strokeStyle = C.ink;
      ctx.arc(x + s * 0.5, y + s * 0.52, s * 0.32, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    // ---------------------------------------------------------------- title
    _title(t) {
      this._logo(W / 2 - 34, 170, 68);
      this._text("RelayLoop", W / 2, 320, { size: 76, weight: 700, font: FONT_SERIF, align: "center" });
      this._text("A relay across two GPUs: the next block takes the baton at full speed.", W / 2, 372,
        { size: 24, color: C.ink2, align: "center", font: FONT_SERIF });
      const a = fadeIn(t, 1.1);
      this.ctx.globalAlpha *= a;
      const chips = ["Lossless (greedy)", "No training", "TML-d24-varloop R=3 + DFlash2", "2 × A100"];
      let x = W / 2 - 330;
      for (const c of chips) {
        this.ctx.font = `500 15px ${FONT_SANS}`;
        const w = this.ctx.measureText(c).width + 28;
        this._round(x, 420, w, 32, 16, C.panel, C.hairline);
        this._text(c, x + w / 2, 441, { size: 15, weight: 500, align: "center", color: C.ink });
        x += w + 12;
      }
    }

    // ---------------------------------------------------------------- race
    _prepareRace() {
      const d = this.data, S = this.S, T = d.timing, n = d.pieces.length;
      const SEG = S.SEG;
      const hitMs = SEG.p2 + SEG.p3 + SEG.coda + SEG.ship;
      const missMs = SEG.draft + SEG.prelude + SEG.p1;
      this.lanes = [
        { key: "ar", name: "Autoregressive", hw: "1 × A100", color: C.ar,
          commits: S.commitsAR(n, T.ar_ms_per_token) },
        { key: "plain", name: "DFlash2 block SD", hw: "1 × A100", color: C.plain,
          commits: S.commitsBlocks(d.rounds, n, () => T.plain_ms_per_block) },
        { key: "ours", name: "RelayLoop", hw: "2 × A100", color: C.ours,
          commits: S.commitsBlocks(d.rounds, n, (r) => hitMs + (r.hit ? 0 : missMs)) },
      ];
      this._layoutRace();
    }

    _layoutRace() {
      const ctx = this.ctx, d = this.data;
      const x0 = 356, x1 = 1218, lh = 21;
      ctx.font = `400 15.5px ${FONT_SANS}`;
      const pos = [];
      let x = x0, y = 0;
      d.pieces.forEach((p, i) => {
        if (p === "\n") { x = x0; y += lh; pos.push(null); return; }
        let s = p;
        if (x === x0) s = s.replace(/^ /, "");
        const think = i < d.think_len;
        ctx.font = `${think ? "italic " : ""}400 15.5px ${FONT_SANS}`;
        const w = ctx.measureText(s).width;
        if (x + w > x1) { x = x0; y += lh; s = s.replace(/^ /, ""); }
        pos.push({ s, x, y, w: ctx.measureText(s).width, think });
        x += ctx.measureText(s).width;
        if (think && i === d.think_len - 1) { x = x0; y += lh * 1.5; }
      });
      this.racePos = pos;
    }

    _race(t) {
      const sim = Math.max(0, (t - RACE_LEAD) * 1000 * SLOW);   // simulated ms
      this._text("Same prompt, same greedy output, three decoders", 48, 50, { size: 26, weight: 700, font: FONT_SERIF });
      this._text("GSM8K · 10× slow motion · per-block acceptance from a real trace, timings measured on A100", 48, 76,
        { size: 14.5, color: C.ink2 });
      const laneH = 196, top = 98;
      this.lanes.forEach((ln, i) => this._lane(ln, 40, top + i * (laneH + 10), 1200, laneH, sim, t));
    }

    _lane(ln, x, y, w, h, sim, t) {
      const ctx = this.ctx, d = this.data, n = d.pieces.length;
      this._round(x, y, w, h, 14, ln.key === "ours" ? "#f2f7fe" : C.panel, null);
      // left column
      this._round(x + 22, y + 26, 14, 14, 4, ln.color);
      this._text(ln.name, x + 46, y + 39, { size: 19, weight: 700 });
      this._text(ln.hw, x + 46, y + 61, { size: 14, color: C.ink2 });
      let k = -1;
      while (k + 1 < ln.commits.length && ln.commits[k + 1].t <= sim) k++;
      const done = k >= 0 ? ln.commits[k].n : 0;
      const last = ln.commits[ln.commits.length - 1];
      const finished = done >= n;
      const clockMs = finished ? last.t : sim;
      this._text(`${(clockMs / 1000).toFixed(3)} s`, x + 22, y + 110, { size: 30, weight: 700, font: FONT_SANS });
      const rate = done > 0 ? (done / ((finished ? last.t : sim) / 1000)) : 0;
      this._text(`${done} / ${n} tokens`, x + 22, y + 136, { size: 14, color: C.ink2 });
      this._text(rate ? `${Math.round(rate)} tok/s` : "—", x + 22, y + 158, { size: 14, color: C.ink2 });
      if (finished) {
        this._round(x + 22, y + 167, 84, 22, 11, C.ink);
        this._text("✓ done", x + 64, y + 182, { size: 13, weight: 600, color: "#fff", align: "center" });
      } else if (ln.key === "ours" && k >= 0) {
        const c = ln.commits[k];
        const msg = c.hit ? "✓ baton passed to GPU A" : "✗ dropped baton · B rebuilt";
        this._text(msg, x + 22, y + 182, { size: 13, color: C.ink2 });
      }
      // text
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 306, y + 12, w - 316, h - 22);
      ctx.clip();
      const lines = this.racePos.filter(Boolean);
      const lastY = done > 0 ? (this.racePos.slice(0, done).filter(Boolean).pop() || { y: 0 }).y : 0;
      const scroll = Math.max(0, lastY - 7 * 21);
      const blk = k >= 0 ? ln.commits[k].block : [0, 0];
      const age = k >= 0 ? (sim - ln.commits[k].t) / SLOW / 1000 : 9;   // real seconds since last commit
      for (let i = 0; i < done; i++) {
        const p = this.racePos[i];
        if (!p) continue;
        const py = y + 34 + p.y - scroll;
        if (i >= blk[0] && i < blk[1] && age < 0.45 && ln.key !== "ar") {
          ctx.globalAlpha *= 1;
          ctx.fillStyle = ln.color + "33";
          ctx.fillRect(p.x - 1, py - 15, p.w + 2, 20);
        }
        this._text(p.s, p.x, py, { size: 15.5, italic: p.think, color: p.think ? C.ink3 : C.ink });
      }
      if (!finished && done < n) {
        const p = this.racePos.slice(0, done).filter(Boolean).pop() || { x: 356, y: 0, w: 0 };
        if (Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = ln.color; ctx.fillRect(p.x + p.w + 2, y + 34 + p.y - scroll - 14, 2, 17); }
      }
      ctx.restore();
      void lines;
    }

    // ---------------------------------------------------------------- schedule
    _prepareSchedule() {
      this.plainSched = this.S.plainSchedule(5);
      this.splitSched = this.S.splitSchedule(SCHED_HITS);
    }

    _schedule(t, len) {
      const ctx = this.ctx, S = this.S;
      const play = clamp((t - 1.2) / (len - 4.2), 0, 1);
      const head = play * SCHED_SPAN;                   // playhead in ms
      this._text("A relay, not a solo sprint", 48, 50, { size: 26, weight: 700, font: FONT_SERIF });
      this._text("One request, R = 3 core passes. Segment times from an A100 profile (ms).", 48, 76, { size: 14.5, color: C.ink2 });
      const X0 = 250, X1 = 1230, px = (X1 - X0) / SCHED_SPAN;
      const rows = [
        { key: "single", y: 150, label: "1 × GPU", sub: "solo sprint, every block" },
        { key: "B", y: 330, label: "GPU B", sub: "1st leg: draft → pass 1" },
        { key: "A", y: 420, label: "GPU A", sub: "2nd leg: pass 2 → coda" },
      ];
      const RH = 52;
      for (const r of rows) this._track(X0 - 6, r.y - 6, X1 - X0 + 12, RH + 10);
      // axis
      for (let ms = 0; ms <= SCHED_SPAN; ms += 10) {
        const xx = X0 + ms * px;
        ctx.fillStyle = C.hairline;
        ctx.fillRect(xx, 122, 1, 370);
        this._text(`${ms}`, xx, 116, { size: 12, color: C.ink3, align: "center" });
      }
      this._text("ms", X1 + 10, 116, { size: 12, color: C.ink3 });
      for (const r of rows) {
        this._text(r.label, 48, r.y + 24, { size: 18, weight: 700 });
        this._text(r.sub, 48, r.y + 44, { size: 13.5, color: C.ink2 });
      }
      this._text("RelayLoop", 48, 312, { size: 13, weight: 700, color: C.accent });
      ctx.fillStyle = C.hairline;
      ctx.fillRect(48, 290, X1 - 48, 1);

      const draw = (seg, y) => {
        if (seg.t0 >= head) return;
        const st = S.STAGE[seg.kind];
        const xa = X0 + seg.t0 * px, xb = X0 + Math.min(seg.t1, head) * px;
        const w = Math.max(0, xb - xa - 2);
        if (seg.t0 > SCHED_SPAN) return;
        ctx.save();
        if (seg.wasted && head > seg.t1) ctx.globalAlpha *= 0.32;
        this._round(xa + 1, y, w, RH, 5, st.color);
        if (seg.recompute) this._hatch(xa + 1, y, w, RH, "rgba(255,255,255,0.45)");
        const lab = seg.kind === "p1" ? "P1" : seg.kind === "p2" ? "P2" : seg.kind === "p3" ? "P3"
          : seg.kind === "coda" ? "Coda" : seg.kind === "review" ? "Rev" : seg.kind === "prelude" ? "Pre" : "Draft";
        ctx.font = `600 12.5px ${FONT_SANS}`;
        if (ctx.measureText(lab).width + 8 < w) {
          this._text(lab, xa + 1 + w / 2, y + RH / 2 + 4.5, { size: 12.5, weight: 600, color: st.ink, align: "center" });
        }
        ctx.restore();
      };
      // exchange zones: where B hands the next block to A (drawn under the bars)
      for (const ev of this.splitSched.events) {
        if (ev.ship0 > head || ev.ship1 > SCHED_SPAN) continue;
        const xz = X0 + (ev.ship0 - 1.2) * px, wz = (ev.ship1 - ev.ship0 + 2.4) * px;
        ctx.fillStyle = "rgba(37,125,224,0.13)";
        ctx.fillRect(xz, rows[1].y - 6, wz, rows[2].y + RH + 4 - (rows[1].y - 6));
      }
      for (const s of this.plainSched.segs) draw(s, rows[0].y);
      for (const s of this.splitSched.segs) draw(s, s.lane === "A" ? rows[2].y : rows[1].y);

      // block commits on the single-GPU row
      let b = 0;
      for (const s of this.plainSched.segs) {
        if (s.kind === "coda" && s.t1 <= head && s.t1 <= SCHED_SPAN) {
          b++;
          this._commitTick(X0 + s.t1 * px, rows[0].y + RH + 6, `block ${b}`);
        }
      }
      // handoffs and verdicts on the split rows
      let nb = 0;
      for (const ev of this.splitSched.events) {
        if (ev.verdict <= head && ev.verdict <= SCHED_SPAN) {
          nb++;
          this._commitTick(X0 + ev.verdict * px, rows[2].y + RH + 6, `block ${nb}`);
          if (!ev.hit) {
            const xv = X0 + ev.verdict * px;
            this._baton(xv - 4, rows[1].y + RH + 13, 0.65, 0.55);
            this._text("✗ dropped baton", xv + 6, rows[1].y - 10, { size: 13, weight: 700, color: C.ink });
          }
        }
        if (ev.ship0 <= head && ev.ship1 <= SCHED_SPAN) {
          const xs = X0 + ev.ship0 * px;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(xs + 2, rows[1].y + RH + 3);
          ctx.lineTo(xs + 2, rows[2].y - 6);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(xs - 3, rows[2].y - 11);
          ctx.lineTo(xs + 2, rows[2].y - 3);
          ctx.lineTo(xs + 7, rows[2].y - 11);
          ctx.fillStyle = C.ink;
          ctx.fill();
        }
      }
      // standing starts on the single GPU: every block begins from zero speed
      for (const sg of this.plainSched.segs) {
        if (sg.kind !== "draft" || sg.t0 >= head || sg.t0 > SCHED_SPAN) continue;
        this._startBlock(X0 + sg.t0 * px + 2, rows[0].y - 7);
      }
      if (head > 0) this._text("standing start", X0 + 18, rows[0].y - 12, { size: 12, color: C.ink2 });
      const firstShip = this.splitSched.events[0];
      if (head >= firstShip.ship0) {
        this._text("baton pass", X0 + firstShip.ship0 * px + 10, rows[1].y - 10, { size: 13, weight: 700, color: C.accent });
      }
      // batons travel with whoever is running a block at the playhead
      if (play > 0 && play < 1) {
        const at = (segs, lane) => segs.some((sg) => sg.lane === lane && sg.t0 <= head && head < sg.t1);
        const xh = X0 + head * px;
        if (at(this.plainSched.segs, "single")) this._baton(xh, rows[0].y - 2, -0.25, 1);
        if (at(this.splitSched.segs, "B")) this._baton(xh, rows[1].y - 2, -0.25, 1);
        if (at(this.splitSched.segs, "A")) this._baton(xh, rows[2].y - 2, -0.25, 1);
      }
      // playhead
      if (play > 0 && play < 1) {
        const xh = X0 + head * px;
        ctx.fillStyle = C.ink;
        ctx.fillRect(xh, 124, 1.5, 370);
      }
      // tallies
      const tallyY = 535;
      this._text(`${b} blocks verified`, X0, tallyY, { size: 16, weight: 600, color: C.ink2 });
      this._text("single GPU", X0, tallyY + 20, { size: 13, color: C.ink3 });
      this._text(`${nb} blocks verified`, X0 + 260, tallyY, { size: 16, weight: 600, color: C.ink });
      this._text("RelayLoop, same 80 ms", X0 + 260, tallyY + 20, { size: 13, color: C.ink3 });
      // legend
      const leg = [["Draft", "#6a4ce2"], ["Prelude", "#00b894"], ["Core pass", "#257de0"], ["Coda + head / review", "#f2a600"]];
      let lx = 760;
      for (const [name, col] of leg) {
        this._round(lx, tallyY - 12, 12, 12, 3, col);
        lx += 18 + this._text(name, lx + 18, tallyY - 1, { size: 13, color: C.ink2 }) + 18;
      }
      this._round(760, tallyY + 9, 12, 12, 3, "#257de0");
      this._hatch(760, tallyY + 9, 12, 12, "rgba(255,255,255,0.6)");
      this._text("rebuilt after a miss", 778, tallyY + 20, { size: 13, color: C.ink2 });
      ctx.save(); ctx.globalAlpha *= 0.32; this._round(920, tallyY + 9, 12, 12, 3, "#257de0"); ctx.restore();
      this._text("speculative work thrown away", 938, tallyY + 20, { size: 13, color: C.ink2 });
      // captions
      const caps = [
        [0, "One GPU runs every block as a solo sprint: draft, prelude, three core passes and the coda, from a standing start."],
        [8.5, "RelayLoop splits each block into two legs. GPU B runs the first: draft, prelude, pass 1, and a cheap review at that depth."],
        [13, "The next runner is already moving: from the review's guess, B builds the next block while A finishes passes 2–3."],
        [26, "Baton pass: B hands ~23 KB of pass-1 state to A, and A starts the next block at full speed."],
        [this.splitSched.events[2].verdict - 0.5, "Dropped baton: the review guessed wrong. B rebuilds the block from A's verdict; a guess never commits a token."],
        [this.splitSched.events[3].ship1 + 4, "Each GPU runs only its own leg, so the relay verifies more blocks in the same 80 ms."],
      ];
      let cap = caps[0][1];
      for (const [ms, c] of caps) if (head >= ms) cap = c;
      this._round(48, 600, W - 96, 64, 12, C.panel);
      this._text(cap, W / 2, 639, { size: 19, align: "center", font: FONT_SERIF });
    }

    _track(x, y, w, h) {
      // a running lane: clay surface with white lane lines
      const ctx = this.ctx;
      this._round(x, y, w, h, 6, C.track);
      ctx.fillStyle = C.trackLine;
      ctx.fillRect(x + 4, y + 2, w - 8, 1.5);
      ctx.fillRect(x + 4, y + h - 3.5, w - 8, 1.5);
    }

    _baton(x, y, angle, alpha) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.rotate(angle);
      this._round(-16, -5, 32, 10, 5, C.baton);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(-11, -3, 22, 1.8);
      ctx.restore();
    }

    _startBlock(x, y) {
      // a starting block seen from the side: a small wedge on the lane line
      const ctx = this.ctx;
      ctx.fillStyle = C.ink2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x + 2, y - 8);
      ctx.closePath();
      ctx.fill();
    }

    _commitTick(x, y, label) {
      const ctx = this.ctx;
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 8);
      ctx.lineTo(x + 5, y + 8);
      ctx.fill();
      this._text(label, x, y + 22, { size: 11.5, color: C.ink2, align: "center" });
    }

    // ---------------------------------------------------------------- results
    _results(t) {
      const ctx = this.ctx, rows = this.res.teaser;
      this._text("Lossless speedup over single-GPU DFlash2 block SD", 48, 50, { size: 26, weight: 700, font: FONT_SERIF });
      this._text("Batch 1, greedy, 40 prompts (GSM8K, MATH-500, HumanEval, MT-Bench), 512 new tokens. Whiskers: 95% CI.",
        48, 76, { size: 14.5, color: C.ink2 });
      const X0 = 330, X1 = 1150, top = 130, rowH = 92;
      const v2x = (v) => X0 + ((v - 0.0) / 1.7) * (X1 - X0);
      for (let v = 0; v <= 1.6; v += 0.4) {
        const xx = v2x(v);
        ctx.fillStyle = C.hairline;
        ctx.fillRect(xx, top - 10, 1, rows.length * rowH);
        this._text(`${v.toFixed(1)}×`, xx, top + rows.length * rowH + 14, { size: 12, color: C.ink3, align: "center" });
      }
      rows.forEach((r, i) => {
        const y = top + i * rowH;
        const g = ease((t - 0.5 - i * 0.25) / 1.0);
        this._text(r.label, 48, y + 34, { size: 19, weight: 700 });
        this._text(r.sub, 48, y + 56, { size: 14, color: C.ink2 });
        const xb = v2x(1 + (r.x - 1) * g);
        ctx.fillStyle = "#e9edf2";
        this._round(X0, y + 22, v2x(1) - X0, 24, 4, "#dfe3e8");
        this._round(X0, y + 22, Math.max(4, xb - X0), 24, 4, C.ours);
        if (g > 0.98) {
          ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(v2x(r.lo), y + 34); ctx.lineTo(v2x(r.hi), y + 34);
          ctx.moveTo(v2x(r.lo), y + 28); ctx.lineTo(v2x(r.lo), y + 40);
          ctx.moveTo(v2x(r.hi), y + 28); ctx.lineTo(v2x(r.hi), y + 40);
          ctx.stroke();
          this._text(`${r.x.toFixed(2)}×`, v2x(r.hi) + 12, y + 41, { size: 20, weight: 700 });
          if (r.ar) this._text(`${r.ar.toFixed(2)}× over AR`, v2x(r.hi) + 82, y + 40, { size: 14, color: C.ink2 });
        }
      });
      const xr = v2x(1);
      ctx.save();
      ctx.strokeStyle = C.ink2; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(xr, top - 14); ctx.lineTo(xr, top + rows.length * rowH - 6); ctx.stroke();
      ctx.restore();
      this._text("1 GPU block SD = 1.00×", xr, top - 20, { size: 12.5, color: C.ink2, align: "center" });
    }

    // ---------------------------------------------------------------- end
    _end() {
      this._logo(W / 2 - 30, 200, 60);
      this._text("RelayLoop", W / 2, 340, { size: 64, weight: 700, font: FONT_SERIF, align: "center" });
      this._text("Up to 1.52× over single-GPU block speculative decoding, lossless, no training.", W / 2, 392,
        { size: 22, color: C.ink2, align: "center", font: FONT_SERIF });
      this._text("relayloop.github.io", W / 2, 450, { size: 18, color: C.accent, align: "center" });
    }
  }

  window.RelayLoopDemo = Demo;
})();
