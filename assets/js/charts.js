// HybridCache × Apple editorial SVG charts: capsule groove horizontal bars & softened-hue line chart.
// Mirrors figstyle.py: quiet dashed grids, bounded axis spines, capsule grooves, right-aligned numeric columns.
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
      show(html, evt) {
        tip.innerHTML = html;
        const r = host.getBoundingClientRect();
        const tw = tip.offsetWidth;
        const th = tip.offsetHeight;
        const left = Math.max(8, Math.min(evt.clientX - r.left + 14, r.width - tw - 8));
        const top = Math.max(8, evt.clientY - r.top - 14 - th);
        tip.style.left = `${left}px`;
        tip.style.top = `${top}px`;
        tip.style.opacity = 1;
      },
      hide() {
        tip.style.opacity = 0;
      },
    };
  }

  function capsulePath(x0, y, x1, h) {
    const w = Math.max(h, x1 - x0);
    const r = h / 2;
    const rx1 = x0 + w;
    return (
      `M${x0 + r},${y} H${rx1 - r} A${r},${r} 0 0 1 ${rx1},${y + r}` +
      ` A${r},${r} 0 0 1 ${rx1 - r},${y + h} H${x0 + r}` +
      ` A${r},${r} 0 0 1 ${x0},${y + r} A${r},${r} 0 0 1 ${x0 + r},${y} Z`
    );
  }

  /**
   * Horizontal capsule bars matching HybridCache fig2 / fig3b / fig6b.
   * Supports two layouts:
   * - `stacked: true` (HybridCache 2-panel style, e.g. fig6b): label left + value right above each full-width capsule track.
   * - default wide layout: label left, capsule groove middle, right-aligned numeric readout column.
   */
  function hbars(host, rows, opt) {
    if (opt.stacked) {
      const W = 420, rowH = opt.rowH || 52, top = 28, left = 6, right = 6;
      const plotBottom = top + rows.length * rowH + 6;
      const H = plotBottom + 28;
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, host);
      const tip = tooltip(host);
      const x = (v) => left + (v / opt.max) * (W - left - right);

      const g = el("g", { class: "grid" }, svg);
      const ax = el("g", { class: "axis" }, svg);
      el("line", { class: "axis-spine", x1: x(0), x2: x(opt.max), y1: plotBottom, y2: plotBottom }, svg);

      const step = opt.step || 0.4;
      for (let v = 0; v <= opt.max + 1e-9; v += step) {
        const xv = x(v);
        el("line", { x1: xv, x2: xv, y1: top - 4, y2: plotBottom }, g);
        el("line", { class: "axis-spine", x1: xv, x2: xv, y1: plotBottom, y2: plotBottom + 4 }, svg);
        text(ax, xv, plotBottom + 18, `${v.toFixed(1)}×`, {
          "text-anchor": v === 0 ? "start" : v + step > opt.max + 1e-9 ? "end" : "middle",
        });
      }

      const tracksLayer = el("g", {}, svg);
      const barsLayer = el("g", {}, svg);
      const refLayer = el("g", {}, svg);
      const topLayer = el("g", {}, svg);
      const hitLayer = el("g", {}, svg);

      const refX = x(opt.ref);
      el("line", { class: "ref", x1: refX, x2: refX, y1: top - 8, y2: plotBottom }, refLayer);
      text(refLayer, refX, top - 14, opt.shortRefLabel || "1-GPU block SD = 1.00×", {
        class: "sub",
        "text-anchor": "middle",
        "font-weight": 500,
      });

      const isInsideBand = Boolean(host.closest("section.band"));
      const grooveFill = isInsideBand ? "var(--fill-3)" : "var(--fill-2)";

      rows.forEach((r, i) => {
        const y = top + i * rowH;
        const barH = 14;
        const barY = y + Math.round((rowH - 14) / 2) + 7;
        const labY = barY - 8;
        const fill = opt.colorFor(r);
        const valInk = r.ours ? "var(--brand-deep)" : "var(--text)";

        const rg = el("g", { class: "bar-row" }, barsLayer);
        const tg = el("g", { class: "bar-row" }, topLayer);

        // Label (left) + optional sub-tag inline, value (right) — all cleanly above the capsule groove
        const labText = text(rg, left, labY, r.label, {
          "font-weight": r.ours ? 600 : 500,
          style: r.ours ? "fill: var(--label)" : "fill: var(--text)",
        });
        if (r.sub) {
          const tspan = el("tspan", { style: "fill: var(--label-2); font-weight: 400; font-size: 12px;" }, labText);
          tspan.textContent = `  ·  ${r.sub}`;
        }

        text(tg, W - right, labY, `${r.x.toFixed(2)}×`, {
          class: "val-label",
          "text-anchor": "end",
          "font-weight": 600,
          "font-size": "13.5px",
          style: `fill: ${valInk}`,
        });

        // Full-width capsule groove + data capsule
        el("path", { d: capsulePath(x(0), barY, x(opt.max), barH), style: `fill: ${grooveFill};` }, tracksLayer);
        el("path", { d: capsulePath(x(0), barY, x(r.x), barH), fill }, rg);

        // Optional 95% CI whisker
        if (opt.showCI !== false && r.lo != null) {
          const cy = barY + barH / 2;
          const w = el("g", {
            style: "stroke: var(--label)",
            "stroke-width": 1.4,
            "stroke-linecap": "round",
            opacity: 0.72,
          }, tg);
          el("line", { x1: x(r.lo), x2: x(r.hi), y1: cy, y2: cy }, w);
          el("line", { x1: x(r.lo), x2: x(r.lo), y1: cy - 3.8, y2: cy + 3.8 }, w);
          el("line", { x1: x(r.hi), x2: x(r.hi), y1: cy - 3.8, y2: cy + 3.8 }, w);
        }

        const hit = el("rect", { x: 0, y, width: W, height: rowH, fill: "transparent", style: "cursor:pointer" }, hitLayer);
        hit.addEventListener("mouseenter", () => {
          svg.classList.add("has-hover");
          rg.classList.add("hovered");
          tg.classList.add("hovered");
        });
        hit.addEventListener("mousemove", (e) => {
          tip.show(
            `<div class="tooltip-row"><span class="tooltip-dot" style="background:${fill}"></span><b>${r.label}${r.sub ? " · " + r.sub : ""}</b></div>` +
            `${r.x.toFixed(2)}× ${opt.refLabel}` +
            (r.lo != null ? `<br>95% CI: ${r.lo.toFixed(2)}–${r.hi.toFixed(2)}×` : "") +
            (r.ar ? `<br>${r.ar.toFixed(2)}× over AR` : "") +
            (r.note ? `<br>${r.note}` : ""),
            e
          );
        });
        hit.addEventListener("mouseleave", () => {
          svg.classList.remove("has-hover");
          rg.classList.remove("hovered");
          tg.classList.remove("hovered");
          tip.hide();
        });
      });
      return;
    }

    const W = 780, rowH = 48, top = 34, left = 248, right = 88;
    const plotBottom = top + rows.length * rowH + 6;
    const H = plotBottom + 30;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, host);
    const tip = tooltip(host);
    const x = (v) => left + (v / opt.max) * (W - left - right);

    // Quiet dashed vertical gridlines & bounded bottom axis spine
    const g = el("g", { class: "grid" }, svg);
    const ax = el("g", { class: "axis" }, svg);
    el("line", { class: "axis-spine", x1: x(0), x2: x(opt.max), y1: plotBottom, y2: plotBottom }, svg);

    for (let v = 0; v <= opt.max + 1e-9; v += opt.step || 0.5) {
      const xv = x(v);
      el("line", { x1: xv, x2: xv, y1: top - 4, y2: plotBottom }, g);
      el("line", { class: "axis-spine", x1: xv, x2: xv, y1: plotBottom, y2: plotBottom + 4.5 }, svg);
      text(ax, xv, plotBottom + 19, `${v.toFixed(1)}×`, { "text-anchor": "middle" });
    }

    const tracksLayer = el("g", {}, svg);
    const barsLayer = el("g", {}, svg);
    const refLayer = el("g", {}, svg);
    const topLayer = el("g", {}, svg);
    const hitLayer = el("g", {}, svg);

    // Dashed reference line at 1.00x
    const refX = x(opt.ref);
    el("line", { class: "ref", x1: refX, x2: refX, y1: top - 10, y2: plotBottom }, refLayer);
    text(refLayer, refX, top - 16, `${opt.refLabel.replace(/^over /, "")} = ${opt.ref.toFixed(2)}×`, {
      class: "sub",
      "text-anchor": "middle",
      "font-weight": 500,
    });

    const isInsideBand = Boolean(host.closest("section.band"));
    const grooveFill = isInsideBand ? "var(--fill-3)" : "var(--fill-2)";

    rows.forEach((r, i) => {
      const y = top + i * rowH;
      const barH = 18;
      const barY = y + (rowH - barH) / 2 - 2;
      const fill = opt.colorFor(r);
      const valInk = r.ours ? "var(--brand-deep)" : "var(--text)";

      const rg = el("g", { class: "bar-row" }, barsLayer);
      const tg = el("g", { class: "bar-row" }, topLayer);

      // Full-width Apple capsule groove (TRACK_BG / TRACK_BG_SUB)
      el("path", {
        d: capsulePath(x(0), barY, x(opt.max), barH),
        style: `fill: ${grooveFill};`,
      }, tracksLayer);

      // Left row label + optional sublabel
      if (r.sub) {
        text(rg, 0, y + 20, r.label, { "font-weight": r.ours ? 600 : 500 });
        text(rg, 0, y + 36, r.sub, { class: "sub" });
      } else {
        text(rg, 0, y + 28, r.label, {
          "font-weight": r.ours ? 600 : 400,
          style: r.ours ? "fill: var(--label)" : "fill: var(--text)",
        });
      }

      // Softened capsule data fill
      el("path", {
        d: capsulePath(x(0), barY, x(r.x), barH),
        fill,
      }, rg);

      // 95% CI whisker centered in the bar
      if (r.lo != null) {
        const cy = barY + barH / 2;
        const w = el("g", {
          style: "stroke: var(--label)",
          "stroke-width": 1.5,
          "stroke-linecap": "round",
          opacity: 0.72,
        }, tg);
        el("line", { x1: x(r.lo), x2: x(r.hi), y1: cy, y2: cy }, w);
        el("line", { x1: x(r.lo), x2: x(r.lo), y1: cy - 4.5, y2: cy + 4.5 }, w);
        el("line", { x1: x(r.hi), x2: x(r.hi), y1: cy - 4.5, y2: cy + 4.5 }, w);
      }

      // Right-aligned tabular readout column (never collides with reference line)
      text(tg, W - 2, barY + barH / 2 + 5, `${r.x.toFixed(2)}×`, {
        class: "val-label",
        "text-anchor": "end",
        "font-weight": 600,
        "font-size": "14px",
        style: `fill: ${valInk}`,
      });

      const hit = el("rect", { x: 0, y, width: W, height: rowH, fill: "transparent", style: "cursor:pointer" }, hitLayer);
      hit.addEventListener("mouseenter", () => {
        svg.classList.add("has-hover");
        rg.classList.add("hovered");
        tg.classList.add("hovered");
      });
      hit.addEventListener("mousemove", (e) => {
        tip.show(
          `<div class="tooltip-row"><span class="tooltip-dot" style="background:${fill}"></span><b>${r.label}${r.sub ? " · " + r.sub : ""}</b></div>` +
          `${r.x.toFixed(2)}× ${opt.refLabel}` +
          (r.lo != null ? `<br>95% CI: ${r.lo.toFixed(2)}–${r.hi.toFixed(2)}×` : "") +
          (r.ar ? `<br>${r.ar.toFixed(2)}× over AR` : "") +
          (r.note ? `<br>${r.note}` : ""),
          e
        );
      });
      hit.addEventListener("mouseleave", () => {
        svg.classList.remove("has-hover");
        rg.classList.remove("hovered");
        tg.classList.remove("hovered");
        tip.hide();
      });
    });
  }

  /**
   * Relative-throughput line chart matching HybridCache fig3a:
   * quiet dashed horizontal grid, clean left & bottom axis spines, axis titles, softened hues, card-ringed markers.
   */
  function relLines(host, m13, opt) {
    const compact = Boolean(opt.compact);
    const W = compact ? 420 : 780;
    const H = compact ? 276 : 360;
    const left = compact ? 56 : 72;
    const right = compact ? 112 : 196;
    const top = compact ? 14 : 18;
    const bottom = compact ? 48 : 58;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, host);
    const tip = tooltip(host);
    const ref = m13.series[opt.ref];
    const ys = opt.show.map((s) => m13.series[s.key].map((v, i) => v / ref[i]));
    const yMin = opt.yMin != null ? opt.yMin : 0.4;
    const yMax = opt.yMax != null ? opt.yMax : 1.5;
    const yStep = opt.yStep != null ? opt.yStep : 0.2;
    const x = (i) => left + (i / (m13.C.length - 1)) * (W - left - right);
    const y = (v) => top + (1 - (v - yMin) / (yMax - yMin)) * (H - top - bottom);

    // Subtle area wash under primary curve
    const gradId = `area-grad-${++uid}`;
    const defs = el("defs", {}, svg);
    const lg = el("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
    el("stop", { offset: "0%", "stop-color": opt.show[0].color, "stop-opacity": "0.13" }, lg);
    el("stop", { offset: "100%", "stop-color": opt.show[0].color, "stop-opacity": "0.0" }, lg);

    const g = el("g", { class: "grid" }, svg);
    const ax = el("g", { class: "axis" }, svg);

    // Clean left & bottom axis spines (figstyle.py)
    el("line", { class: "axis-spine", x1: left, x2: left, y1: top, y2: H - bottom }, svg);
    el("line", { class: "axis-spine", x1: left, x2: W - right, y1: H - bottom, y2: H - bottom }, svg);

    const firstTick = Math.ceil(yMin / yStep - 1e-9) * yStep;
    for (let v = firstTick; v <= yMax + 1e-9; v += yStep) {
      const yv = y(v);
      el("line", { x1: left, x2: W - right, y1: yv, y2: yv }, g);
      el("line", { class: "axis-spine", x1: left - 4, x2: left, y1: yv, y2: yv }, svg);
      text(ax, left - 8, yv + 4, `${v.toFixed(1)}×`, { "text-anchor": "end" });
    }
    m13.C.forEach((c, i) => {
      const xi = x(i);
      el("line", { class: "axis-spine", x1: xi, x2: xi, y1: H - bottom, y2: H - bottom + 4 }, svg);
      text(ax, xi, H - bottom + 18, `${c}`, { "text-anchor": "middle", "font-weight": 500 });
    });

    // Axis titles (x and y)
    if (opt.xLabel) {
      text(ax, left + (W - left - right) / 2, H - 8, opt.xLabel, {
        "text-anchor": "middle",
        "font-weight": 500,
        style: `fill: var(--text); font-size: ${compact ? "11.5px" : "12.5px"};`,
      });
    }
    if (opt.yLabel) {
      const midY = top + (H - top - bottom) / 2;
      const yTitleX = compact ? 14 : 18;
      text(ax, yTitleX, midY, opt.yLabel, {
        "text-anchor": "middle",
        "font-weight": 500,
        transform: `rotate(-90 ${yTitleX} ${midY})`,
        style: `fill: var(--text); font-size: ${compact ? "11.5px" : "12.5px"};`,
      });
    }

    // Soft area wash beneath primary curve down to bottom axis
    const primaryPts = ys[0].map((v, i) => `${x(i)},${y(v)}`).join(" L ");
    const baseLineY = y(yMin);
    const areaD = `M ${primaryPts} L ${x(m13.C.length - 1)},${baseLineY} L ${x(0)},${baseLineY} Z`;
    el("path", { d: areaD, fill: `url(#${gradId})` }, svg);

    // Reference line at 1.00x
    const refLabel = opt.refLabel || `${opt.ref} = 1.00×`;
    el("line", { class: "ref", x1: left, x2: W - right, y1: y(1), y2: y(1) }, svg);
    const anyJustAboveRef = ys.some((arr) => {
      const last = arr[arr.length - 1];
      return last >= 1.0 && last < 1.12;
    });
    const refTextBaseline = anyJustAboveRef ? y(1) + 12 : y(1) - 3;
    text(svg, W - right + 8, refTextBaseline, refLabel, {
      class: "sub",
      style: compact ? "font-size: 11px;" : "",
    });

    // Hover guide line
    const guide = el("line", { class: "hover-guide", x1: x(0), x2: x(0), y1: top, y2: H - bottom }, svg);

    const ends = [];
    const circlesByCol = m13.C.map(() => []);

    opt.show.forEach((s, k) => {
      const isPrimary = k === 0;
      const pts = ys[k].map((v, i) => `${x(i)},${y(v)}`).join(" ");
      const dashAttr = s.dashed ? { "stroke-dasharray": "5 3" } : {};
      el("polyline", {
        points: pts,
        fill: "none",
        stroke: s.color,
        "stroke-width": isPrimary ? 2.5 : 1.9,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        ...dashAttr,
      }, svg);
      ys[k].forEach((v, i) => {
        const baseR = isPrimary ? (compact ? 4.2 : 4.8) : (compact ? 3.6 : 4.2);
        const c = el("circle", {
          cx: x(i),
          cy: y(v),
          r: baseR,
          fill: s.color,
          style: "stroke: var(--chart-surface); transition: r 0.14s ease;",
          "stroke-width": 2,
        }, svg);
        circlesByCol[i].push({ c, baseR });
      });
      ends.push({
        y: y(ys[k][ys[k].length - 1]),
        name: s.endLabel || s.name,
        v: ys[k][ys[k].length - 1],
        textColor: s.textColor || s.color,
        primary: isPrimary,
      });
    });

    // End labels with collision avoidance (and clearance from reference label)
    ends.sort((a, b) => a.y - b.y);
    const refTextY = refTextBaseline - 4;
    const minGap = compact ? 16 : 18;
    for (let i = 0; i < ends.length; i++) {
      if (ends[i].y < refTextY && refTextY - ends[i].y < minGap) {
        ends[i].y = refTextY - minGap;
      } else if (ends[i].y >= refTextY && ends[i].y - refTextY < minGap) {
        ends[i].y = refTextY + minGap;
      }
      if (i > 0 && ends[i].y - ends[i - 1].y < minGap) {
        ends[i].y = ends[i - 1].y + minGap;
      }
    }
    ends.forEach((e) => {
      text(svg, x(m13.C.length - 1) + 8, e.y + 4, `${e.name} ${e.v.toFixed(2)}×`, {
        "font-weight": 600,
        style: `fill: ${e.textColor}; ${compact ? "font-size: 11.5px;" : ""}`,
      });
    });

    // Interactive hover columns
    m13.C.forEach((c, i) => {
      const halfSpan = (W - left - right) / (m13.C.length - 1) / 2;
      const hit = el("rect", {
        x: x(i) - halfSpan,
        y: top,
        width: halfSpan * 2,
        height: H - top - bottom,
        fill: "transparent",
        style: "cursor: pointer",
      }, svg);
      hit.addEventListener("mouseenter", () => {
        guide.setAttribute("x1", x(i));
        guide.setAttribute("x2", x(i));
        guide.style.opacity = 1;
        circlesByCol[i].forEach(({ c: circ, baseR }) => circ.setAttribute("r", baseR + 2));
      });
      hit.addEventListener("mousemove", (e) => {
        const rowsHtml = opt.show
          .map(
            (s, k) =>
              `<div class="tooltip-row"><span class="tooltip-dot" style="background:${s.color}"></span>` +
              `<span>${s.name}: <b>${ys[k][i].toFixed(2)}×</b> (${Math.round(m13.series[s.key][i])} tok/s)</span></div>`
          )
          .join("");
        tip.show(
          `<b>${c} ${c === 1 ? "request" : "concurrent requests"}</b>${rowsHtml}` +
          `<div class="tooltip-row" style="opacity:0.8;margin-top:2px;"><span class="tooltip-dot" style="background:#8e929b"></span>` +
          `<span>${opt.ref} ref: ${Math.round(ref[i])} tok/s</span></div>`,
          e
        );
      });
      hit.addEventListener("mouseleave", () => {
        guide.style.opacity = 0;
        circlesByCol[i].forEach(({ c: circ, baseR }) => circ.setAttribute("r", baseR));
        tip.hide();
      });
    });
  }

  window.Charts = { hbars, relLines };
})();
