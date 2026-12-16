// Shared motion: a critically damped spring, and the segmented control: a glass lens (glass.js) where WebGL2
// allows it, else a sliding thumb built on the spring.
// A spring restarts from what is on screen and keeps its speed, so every move can be interrupted.
(function () {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /** Springs a list of numbers together. `response` is roughly the settling feel in seconds, with no overshoot. */
  function spring(values, onUpdate, { response = 0.35, rest = 0.1 } = {}) {
    const w = 2 * Math.PI / response;
    let x = [...values], v = x.map(() => 0), to = [...values], raf = 0, last = 0;
    const halt = () => { cancelAnimationFrame(raf); raf = 0; };
    const settle = () => { halt(); x = [...to]; v = x.map(() => 0); onUpdate(x, true); };
    function step(now) {
      const dt = Math.min(0.064, Math.max(0, (now - last) / 1000)), k = Math.exp(-w * dt);
      last = now;
      let moving = false;
      x = x.map((xi, i) => {
        const d = xi - to[i], c = v[i] + w * d;
        const next = (d + c * dt) * k;
        v[i] = (v[i] - w * c * dt) * k;
        if (Math.abs(next) > rest || Math.abs(v[i]) > rest * w) moving = true;
        return to[i] + next;
      });
      if (!moving) return settle();
      onUpdate(x, false);
      raf = requestAnimationFrame(step);
    }
    return {
      get value() { return x; },
      get active() { return raf !== 0; },
      stop: halt,
      jump(next) { to = [...next]; settle(); },
      /** Moves to `next`, optionally taking over a gesture's speed (units per second). */
      to(next, velocity) {
        to = [...next];
        if (velocity) v = [...velocity];
        if (calm.matches) return settle();
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      },
    };
  }

  // Past the ends the thumb follows less and less instead of stopping dead.
  const band = (over, size) => (over * size * 0.55) / (size + 0.55 * Math.abs(over));

  /** Sliding thumb for .segmented: tap a segment, or drag the thumb across. Returns sync(). */
  function segmented(seg) {
    if (!seg) return () => {};
    const lens = !calm.matches && window.Glass && window.Glass.segmentedLens(seg);
    if (lens) return lens;
    const thumb = document.createElement("span");
    thumb.className = "seg-thumb";
    thumb.setAttribute("aria-hidden", "true");
    seg.prepend(thumb);
    seg.classList.add("has-thumb");
    const items = () => [...seg.querySelectorAll("button")];
    const current = () => seg.querySelector("button.on");
    const PAD = 3;
    let placed = false, drag = null;

    const s = spring([0, 0, 1], ([x, width, scale]) => {
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translateX(${x}px) scale(${scale})`;
    }, { response: 0.3, rest: 0.002 });
    const spot = (b, scale = 1) => [b.offsetLeft - PAD, b.offsetWidth, scale];
    const place = () => {
      const on = current();
      if (!on || !on.offsetWidth || drag) return;
      placed = true;
      s.jump(spot(on));
    };
    const sync = () => {
      const on = current();
      if (!on || !on.offsetWidth || drag) return;
      if (placed) s.to(spot(on)); else place();
    };

    seg.addEventListener("pointerdown", (e) => {
      const on = current();
      if (!e.isPrimary || e.button !== 0 || !on || e.target.closest("button") !== on) return;
      drag = { id: e.pointerId, x0: e.clientX, grab: e.clientX - s.value[0], moved: false, over: on, trail: [] };
      s.to(spot(on, 0.95));
    });
    seg.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x0) < 5) return;
        drag.moved = true;
        seg.setPointerCapture(e.pointerId);
      }
      const all = items(), last = all[all.length - 1], width = s.value[1];
      const max = last.offsetLeft + last.offsetWidth - PAD - width;
      let x = e.clientX - drag.grab;
      if (x < 0) x = band(x, width); else if (x > max) x = max + band(x - max, width);
      drag.trail = [...drag.trail.filter((p) => e.timeStamp - p.t < 80), { t: e.timeStamp, x }];
      s.jump([x, width, 0.95]);
      drag.over = nearest(x + width / 2);
      all.forEach((b) => b.classList.toggle("aim", b === drag.over));
    });
    function nearest(center) {
      const gap = (b) => Math.abs(b.offsetLeft - PAD + b.offsetWidth / 2 - center);
      return items().reduce((a, b) => (gap(b) < gap(a) ? b : a));
    }
    function release(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, trail, over } = drag, on = current();
      drag = null;
      items().forEach((b) => b.classList.remove("aim"));
      if (!moved || cancelled) return sync();
      // Settle on the highlighted segment, carrying the finger's speed into the spring.
      const a = trail[0], z = trail[trail.length - 1], pick = over;
      const speed = z.t > a.t ? Math.max(-1500, Math.min(1500, (z.x - a.x) / (z.t - a.t) * 1000)) : 0;
      s.to(spot(pick), [speed, 0, 0]);
      if (pick !== on) pick.click();
    }
    seg.addEventListener("pointerup", (e) => release(e, false));
    seg.addEventListener("pointercancel", (e) => release(e, true));

    requestAnimationFrame(place);
    new ResizeObserver(place).observe(seg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    return sync;
  }

  window.Motion = { spring, segmented, calm };
})();
