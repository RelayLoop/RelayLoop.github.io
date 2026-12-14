// Small SVG chart helpers for the page: horizontal bars with CI, and a relative-throughput line chart.
// Data comes from window.RESULTS (assets/js/results.js). No dependencies.
(function () {
  const NS = "http://www.w3.org/2000/svg";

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
      show(html, evt) {
        tip.innerHTML = html;
        const r = host.getBoundingClientRect();
        tip.style.left = `${Math.min(evt.clientX - r.left + 14, r.width - tip.offsetWidth - 4)}px`;
        tip.style.top = `${evt.clientY - r.top - 12 - tip.offsetHeight}px`;
        tip.style.opacity = 1;
      },
      hide() { tip.style.opacity = 0; },
    };
  }

  function barPath(x0, y, x1, h, r) {
    // rounded rectangle, all four corners
    const rr = Math.min(r, (x1 - x0) / 2, h / 2);
    return `M${x0 + rr},${y} H${x1 - rr} Q${x1},${y} ${x1},${y + rr} V${y + h - rr} Q${x1},${y + h} ${x1 - rr},${y + h}` +
      ` H${x0 + rr} Q${x0},${y + h} ${x0},${y + h - rr} V${y + rr} Q${x0},${y} ${x0 + rr},${y} Z`;
  }

  /**
   * Horizontal bars of a speedup with optional 95% CI whiskers and a dashed reference line at `ref`.
   * @param {HTMLElement} host
   * @param {{label:string, sub?:string, x:number, lo?:number, hi?:number, ours?:boolean, note?:string}[]} rows
   * @param {{max:number, ref:number, refLabel:string, colorFor:(r:object)=>string}} opt
   */
  function hbars(host, rows, opt) {
    const W = 760, rowH = 44, top = 30, left = 250, right = 90;
    const H = top + rows.length * rowH + 30;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, host);
    const tip = tooltip(host);
    const x = (v) => left + (v / opt.max) * (W - left - right);
    const g = el("g", { class: "grid" }, svg);
    const ax = el("g", { class: "axis" }, svg);
    for (let v = 0; v <= opt.max + 1e-9; v += opt.step || 0.5) {
      el("line", { x1: x(v), x2: x(v), y1: top - 6, y2: H - 26 }, g);
      text(ax, x(v), H - 8, `${v.toFixed(1)}×`, { "text-anchor": "middle" });
    }
    rows.forEach((r, i) => {
      const y = top + i * rowH;
      const lab = text(svg, 0, y + 17, r.label, { "font-weight": r.ours ? 700 : 400 });
      void lab;
      if (r.sub) text(svg, 0, y + 33, r.sub, { class: "sub" });
      el("path", { d: barPath(x(0), y + 6, x(r.x), 20, 7), fill: opt.colorFor(r) }, svg);
      let end = x(r.x);
      if (r.lo != null) {
        const w = el("g", { style: "stroke: var(--label)", "stroke-width": 1.5 }, svg);
        el("line", { x1: x(r.lo), x2: x(r.hi), y1: y + 16, y2: y + 16 }, w);
        el("line", { x1: x(r.lo), x2: x(r.lo), y1: y + 10, y2: y + 22 }, w);
        el("line", { x1: x(r.hi), x2: x(r.hi), y1: y + 10, y2: y + 22 }, w);
        end = x(r.hi);
      }
      text(svg, end + 8, y + 21, `${r.x.toFixed(2)}×`, { "font-weight": r.ours ? 700 : 600 });
      const hit = el("rect", { x: 0, y, width: W, height: rowH, fill: "transparent" }, svg);
      hit.addEventListener("mousemove", (e) => tip.show(
        `<b>${r.label}${r.sub ? " · " + r.sub : ""}</b><br>${r.x.toFixed(2)}× ${opt.refLabel}` +
        (r.lo != null ? `<br>95% CI ${r.lo.toFixed(2)}–${r.hi.toFixed(2)}` : "") +
        (r.ar ? `<br>${r.ar.toFixed(2)}× over AR` : "") + (r.note ? `<br>${r.note}` : ""), e));
      hit.addEventListener("mouseleave", () => tip.hide());
    });
    el("line", { class: "ref", x1: x(opt.ref), x2: x(opt.ref), y1: top - 14, y2: H - 26 }, svg);
    text(svg, x(opt.ref) + 6, top - 16, `${opt.refLabel.replace(/^over /, "")} = ${opt.ref.toFixed(2)}×`, { class: "sub" });
  }

  /**
   * Lines of throughput relative to a reference series, x = concurrency (categorical, evenly spaced).
   * @param {HTMLElement} host
   * @param {{C:number[], series:Object<string, number[]>}} m13
   * @param {{ref:string, show:{name:string, key:string, color:string}[]}} opt
   */
  function relLines(host, m13, opt) {
    const W = 760, H = 330, left = 52, right = 190, top = 20, bottom = 40;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, host);
    const tip = tooltip(host);
    const ref = m13.series[opt.ref];
    const ys = opt.show.map((s) => m13.series[s.key].map((v, i) => v / ref[i]));
    const yMin = 0.4, yMax = 1.5;
    const x = (i) => left + (i / (m13.C.length - 1)) * (W - left - right);
    const y = (v) => top + (1 - (v - yMin) / (yMax - yMin)) * (H - top - bottom);
    const g = el("g", { class: "grid" }, svg), ax = el("g", { class: "axis" }, svg);
    for (let v = 0.4; v <= yMax + 1e-9; v += 0.2) {
      el("line", { x1: left, x2: W - right, y1: y(v), y2: y(v) }, g);
      text(ax, left - 8, y(v) + 4, `${v.toFixed(1)}×`, { "text-anchor": "end" });
    }
    m13.C.forEach((c, i) => text(ax, x(i), H - 16, `C = ${c}`, { "text-anchor": "middle" }));
    el("line", { class: "ref", x1: left, x2: W - right, y1: y(1), y2: y(1) }, svg);
    text(svg, W - right + 8, y(1) + 4, "DFlash2 = 1.00×", { class: "sub" });
    const ends = [];
    opt.show.forEach((s, k) => {
      const pts = ys[k].map((v, i) => `${x(i)},${y(v)}`).join(" ");
      el("polyline", { points: pts, fill: "none", stroke: s.color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
      ys[k].forEach((v, i) => el("circle", { cx: x(i), cy: y(v), r: 4.5, fill: s.color, style: "stroke: var(--bg)", "stroke-width": 2 }, svg));
      ends.push({ y: y(ys[k][ys[k].length - 1]), name: s.name, v: ys[k][ys[k].length - 1] });
    });
    // end labels with simple collision avoidance
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    ends.forEach((e) => text(svg, x(m13.C.length - 1) + 12, e.y + 4, `${e.name} ${e.v.toFixed(2)}×`));
    // hover columns
    m13.C.forEach((c, i) => {
      const hit = el("rect", { x: x(i) - 40, y: top, width: 80, height: H - top - bottom, fill: "transparent" }, svg);
      hit.addEventListener("mousemove", (e) => tip.show(`<b>C = ${c}</b><br>` + opt.show.map((s, k) =>
        `${s.name}: ${ys[k][i].toFixed(2)}× (${Math.round(m13.series[s.key][i])} tok/s)`).join("<br>") +
        `<br>DFlash2: ${Math.round(ref[i])} tok/s`, e));
      hit.addEventListener("mouseleave", () => tip.hide());
    });
  }

  window.Charts = { hbars, relLines };
})();
