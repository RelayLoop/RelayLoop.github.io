// Grouped bar chart: speedup by benchmark, with a concurrency picker.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  let uid = 0;

  function el(tag, attrs = {}, parent) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  function text(parent, x, y, str, attrs = {}) {
    const t = el("text", { x, y, ...attrs }, parent);
    t.textContent = str;
    return t;
  }

  function tooltip(host) {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    host.appendChild(tip);
    return {
      // Sits beside the hovered group so its bars stay visible.
      show(html, box) {
        tip.innerHTML = html;
        const r = host.getBoundingClientRect(), tw = tip.offsetWidth;
        const after = box.right - r.left + 6, before = box.left - r.left - tw - 6;
        const left = after + tw <= r.width ? after : before;
        tip.style.left = `${Math.max(0, Math.min(left, r.width - tw))}px`;
        tip.style.top = "8px";
        tip.style.opacity = 1;
      },
      hide() {
        tip.style.opacity = 0;
      },
      // A hidden tip left at an old, wider position would stretch the page after a resize.
      reset() {
        tip.style.opacity = 0;
        tip.style.left = "0";
      },
    };
  }

  /**
   * One group of bars per benchmark plus their average, on a fixed scale so loads can be compared.
   * data: { C, benchmarks, rates: { method: [per C][per benchmark] } }
   * opt: { base, show: [{ key, color }], max, step }
   * Returns { set(i) } to switch to the i-th concurrency.
   */
  function groupedBars(host, data, opt) {
    const groups = [...data.benchmarks, "Average"];
    const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
    // The average is the mean of the per-benchmark speedups; rates average separately.
    const speed = (key, c) => {
      const v = data.rates[key][c].map((t, b) => t / data.rates[opt.base][c][b]);
      return [...v, mean(v)];
    };
    const rate = (key, c) => [...data.rates[key][c], mean(data.rates[key][c])];
    const plot = document.createElement("div");
    host.appendChild(plot);
    const tip = tooltip(host);
    const own = opt.show.length - 1;
    let col = 0, width = 0, update = () => {};
    // Bars and their numbers share one spring, so they rise and stop together.
    let heights = null, draw = () => {};
    const move = window.Motion.spring(Array((own + 1) * groups.length).fill(0), (v) => { heights = v; draw(); }, { response: 0.4, rest: 0.001 });

    function build() {
      const W = width, small = W < 600;
      const left = small ? 34 : 44, right = small ? 2 : 8, top = 20;
      const bottom = top + (small ? 230 : 290), H = bottom + (small ? 74 : 34);
      const band = (W - left - right) / groups.length;
      const y = (v) => bottom - (v / opt.max) * (bottom - top);
      const gap = small ? 1 : 2;  // tight inside a group, open between groups
      const bw = Math.min(30, (band * (small ? 0.8 : 0.72) - gap * own) / (own + 1));
      const r = small ? 2 : 4;  // a flat top keeps heights easy to compare
      const cx = (g) => left + (g + 0.5) * band;

      plot.textContent = "";
      tip.reset();
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Speedup over AR by benchmark" }, plot);
      const clip = `bars-clip-${++uid}`;
      el("rect", { x: 0, y: 0, width: W, height: bottom }, el("clipPath", { id: clip }, el("defs", {}, svg)));
      el("rect", { class: "avg-zone", x: left + (groups.length - 1) * band, y: top - 12, width: band, height: bottom - top + 12, rx: 10 }, svg);

      const grid = el("g", { class: "grid" }, svg), axis = el("g", { class: "axis" }, svg);
      for (let v = 0; v <= opt.max + 1e-9; v += opt.step) {
        if (v && v !== 1) el("line", { x1: left, x2: W - right, y1: y(v), y2: y(v) }, grid);
        text(axis, left - 8, y(v) + 4, `${v}×`, { "text-anchor": "end" });
      }
      const bars = el("g", { "clip-path": `url(#${clip})` }, svg);
      el("line", { class: "axis-spine", x1: left, x2: W - right, y1: bottom, y2: bottom }, svg);
      el("line", { class: "ref", x1: left, x2: W - right, y1: y(1), y2: y(1) }, svg);

      const cells = groups.map((name, g) => {
        const avg = g === groups.length - 1;
        const row = el("g", { class: "bar-row" }, bars);
        const rects = opt.show.map((m, k) => el("rect", {
          class: "gbar", x: cx(g) + (k - own / 2) * (bw + gap) - bw / 2, width: bw, rx: r, y: bottom, height: r, style: `fill: ${m.color}`,
        }, row));
        const style = avg ? "fill: var(--brand-deep); font-weight: 600" : "";
        if (small) text(svg, 0, 0, name, { class: "gname", "text-anchor": "end", transform: `translate(${cx(g) + 4} ${bottom + 14}) rotate(-50)`, style });
        else text(svg, cx(g), bottom + 23, name, { class: "gname", "text-anchor": "middle", style });
        const value = small && !avg ? null : text(svg, small ? W - right : cx(g) + (own / 2) * (bw + gap), 0, "", {
          class: "val-label gvalue", "text-anchor": small ? "end" : "middle",
        });
        const hit = el("rect", { class: "ghit", x: left + g * band, y: 0, width: band, height: H, tabindex: 0, role: "img" }, svg);
        const show = () => {
          svg.classList.add("has-hover");
          cells.forEach((c) => c.row.classList.toggle("hovered", c.row === row));
          tip.show(
            `<b>${name} · ${data.C[col]} ${data.C[col] === 1 ? "request" : "requests"}</b>` +
            [...opt.show].reverse().map((m) => `<div class="tooltip-row"><span class="tooltip-dot" style="background:${m.color}"></span>` +
              `<span>${m.key}: <b>${speed(m.key, col)[g].toFixed(2)}×</b> (${Math.round(rate(m.key, col)[g])} tok/s)</span></div>`).join("") +
            `<div class="tooltip-row" style="opacity:.8"><span class="tooltip-dot" style="background:var(--axis)"></span><span>${opt.base}: ${Math.round(rate(opt.base, col)[g])} tok/s</span></div>`,
            hit.getBoundingClientRect());
        };
        const hide = () => { svg.classList.remove("has-hover"); row.classList.remove("hovered"); tip.hide(); };
        for (const type of ["pointerenter", "pointerdown", "focus"]) hit.addEventListener(type, show);
        hit.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") hide(); });
        hit.addEventListener("pointercancel", hide);
        hit.addEventListener("blur", hide);
        return { row, rects, value, hit, name };
      });

      draw = () => cells.forEach(({ rects, value }, g) => {
        const at = (k) => y(heights[g * (own + 1) + k]);
        rects.forEach((rect, k) => {
          rect.setAttribute("y", at(k));
          rect.setAttribute("height", bottom - at(k) + r);  // the clip squares off the base
        });
        if (value) value.setAttribute("y", at(own) - 7);
      });
      update = (animate) => {
        const s = opt.show.map((m) => speed(m.key, col));
        cells.forEach(({ value, hit, name }, g) => {
          if (value) value.textContent = `${s[own][g].toFixed(2)}×`;
          hit.setAttribute("aria-label", `${name}: ` + opt.show.map((m, k) => `${m.key} ${s[k][g].toFixed(2)}×`).join(", "));
        });
        const next = groups.flatMap((_, g) => s.map((row) => row[g]));
        if (animate) move.to(next); else move.jump(next);
      };
      update(false);
    }

    const fit = () => {
      const w = Math.round(host.clientWidth);
      if (w && w !== width) { width = w; build(); }
    };
    fit();
    new ResizeObserver(fit).observe(host);
    return {
      average: (key, i) => speed(key, i)[groups.length - 1],
      set(i) { col = i; tip.hide(); update(true); },
    };
  }

  window.Charts = { groupedBars };
})();
