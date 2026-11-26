/* ============================================================================
   Causal Delta Memory (CDM) - lightweight SVG charts (no dependencies)
   CDMCharts.bars(el, opts)  grouped bars, grow-in animation, hover tooltip
   CDMCharts.lines(el, opts) line chart, draw-in animation, hover crosshair
   ============================================================================ */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#141414", SOFT = "#4a4740", MUTE = "#8a857c", LINE = "#e9e5df", LINE2 = "#d9d4cc";
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function tipFor(host) {
    let t = host.querySelector(".tip");
    if (!t) { t = document.createElement("div"); t.className = "tip"; host.appendChild(t); }
    return t;
  }
  function onView(host) {
    const go = () => host.classList.add("is-in");
    if (!("IntersectionObserver" in window)) return go();
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { go(); io.disconnect(); } }), { threshold: 0.25 });
    io.observe(host);
  }
  function legend(host, series, kind) {
    const lg = document.createElement("div"); lg.className = "chart__legend";
    series.forEach(s => {
      const sp = document.createElement("span");
      const sw = kind === "line"
        ? `<i class="ln" style="background:${s.color};${s.dash ? `background:repeating-linear-gradient(90deg,${s.color} 0 5px,transparent 5px 8px)` : ""}"></i>`
        : `<i style="background:${s.color};border:1px solid ${s.stroke || s.color};${s.dashed ? "border-style:dashed" : ""}"></i>`;
      sp.innerHTML = sw + s.name;
      lg.appendChild(sp);
    });
    host.appendChild(lg);
  }

  /* size the viewBox to the container so text renders at its true pixel size */
  function dims(host, o, defW, defH) {
    if (!o.fit) return [o.width || defW, o.height || defH];
    const W = Math.max(300, Math.round(host.getBoundingClientRect().width || o.width || defW));
    let H = Math.round(W * (o.aspect || 0.6));
    if (o.minH) H = Math.max(o.minH, H);
    if (o.maxH) H = Math.min(o.maxH, H);
    return [W, H];
  }

  /* ---------------- grouped bars ---------------- */
  function bars(host, o) {
    host.innerHTML = "";
    const [W, H] = dims(host, o, 640, 300);
    const m = Object.assign({ t: 22, r: 8, b: 44, l: 44 }, o.margin || {});
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const yMax = o.yMax || 100;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": o.label || "bar chart" }, host);
    const y = v => m.t + ih - (v / yMax) * ih;
    const g = el("g", { class: "grid" }, svg);
    const ax = el("g", { class: "axis" }, svg);
    (o.yTicks || [0, 25, 50, 75, 100]).forEach(v => {
      el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g);
      const t = el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, ax); t.textContent = v;
    });
    if (o.yLabel) { const t = el("text", { x: 12, y: m.t + ih / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${m.t + ih / 2})` }, ax); t.textContent = o.yLabel; }
    const nC = o.cats.length, nS = o.series.length;
    const gw = iw / nC, pad = gw * (o.groupPad || 0.18), bw = (gw - pad * 2) / nS;
    const tip = tipFor(host);
    o.cats.forEach((c, ci) => {
      const gx = m.l + ci * gw;
      if (o.sepBefore && ci === o.sepBefore) el("line", { x1: gx, x2: gx, y1: m.t, y2: m.t + ih, stroke: LINE2, "stroke-dasharray": "3 3" }, svg);
      const lab = el("text", { x: gx + gw / 2, y: H - m.b + 18, "text-anchor": "middle", "font-size": 13, fill: SOFT, "font-weight": o.boldCat && o.boldCat === ci ? 700 : 500 }, svg);
      lab.textContent = c;
      o.series.forEach((s, si) => {
        const v = s.v[ci];
        if (v === null || v === undefined) return;
        const x = gx + pad + si * bw, w = Math.max(2, bw - 2);
        const r = el("rect", { x: x + 1, y: y(v), width: w, height: Math.max(0.5, y(0) - y(v)), rx: 2, fill: s.color, stroke: s.stroke || "none", "stroke-width": s.stroke ? 1 : 0, "stroke-dasharray": s.dashed ? "3 2" : null, class: "bar bar-grow" }, svg);
        r.style.transitionDelay = (ci * 60 + si * 25) + "ms";
        if (o.values === "all" || (o.values === "ours" && s.ours) || (o.values === "last" && ci === nC - 1)) {
          const t = el("text", { x: x + 1 + w / 2, y: y(v) - 6, "text-anchor": "middle", class: "val", fill: s.ours ? "#b4602a" : INK }, svg);
          t.textContent = (o.fmt || (n => n))(v);
        }
        const hit = el("rect", { x, y: m.t, width: bw, height: ih, fill: "transparent" }, svg);
        hit.addEventListener("mouseenter", () => {
          tip.innerHTML = `${c}<br>${s.name}: <b>${(o.fmt || (n => n))(v)}${o.unit || ""}</b>`;
          const hb = host.getBoundingClientRect(), sb = svg.getBoundingClientRect();
          tip.style.left = ((x + bw / 2) / W * sb.width + (sb.left - hb.left)) + "px";
          tip.style.top = (y(v) / H * sb.height + (sb.top - hb.top)) + "px";
          tip.classList.add("is-on");
          svg.querySelectorAll(".bar").forEach(b => b.classList.toggle("dim", b !== r));
        });
        hit.addEventListener("mouseleave", () => { tip.classList.remove("is-on"); svg.querySelectorAll(".bar").forEach(b => b.classList.remove("dim")); });
      });
    });
    el("line", { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), stroke: SOFT, "stroke-width": 1 }, svg);
    if (o.legend !== false) legend(host, o.series, "bar");
    onView(host);
  }

  /* ---------------- line chart ---------------- */
  function lines(host, o) {
    host.innerHTML = "";
    const [W, H] = dims(host, o, 640, 300);
    const m = Object.assign({ t: 18, r: 16, b: 46, l: 52 }, o.margin || {});
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const n = o.n;
    const xMin = o.xMin || 0, xMax = o.xMax !== undefined ? o.xMax : n - 1;
    const yMax = o.yMax, yMin = o.yMin || 0;
    const X = i => m.l + (i - xMin) / (xMax - xMin) * iw;
    const Y = v => m.t + ih - (Math.min(v, yMax) - yMin) / (yMax - yMin) * ih;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": o.label || "line chart" }, host);
    const g = el("g", { class: "grid" }, svg), ax = el("g", { class: "axis" }, svg);
    o.yTicks.forEach(v => {
      el("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, g);
      const t = el("text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end" }, ax); t.textContent = o.yFmt ? o.yFmt(v) : v;
    });
    o.xTicks.forEach(([i, lab]) => {
      const t = el("text", { x: X(i), y: H - m.b + 19, "text-anchor": "middle" }, ax); t.textContent = lab;
    });
    if (o.xLabel) { const t = el("text", { x: m.l + iw / 2, y: H - 6, "text-anchor": "middle", fill: SOFT }, ax); t.textContent = o.xLabel; t.setAttribute("font-size", 13); }
    if (o.yLabel) { const t = el("text", { x: 13, y: m.t + ih / 2, "text-anchor": "middle", transform: `rotate(-90 13 ${m.t + ih / 2})` }, ax); t.textContent = o.yLabel; t.setAttribute("font-size", 13); }
    (o.vlines || []).forEach(v => {
      el("line", { x1: X(v.x), x2: X(v.x), y1: m.t, y2: m.t + ih, stroke: MUTE, "stroke-dasharray": "2 3" }, svg);
      if (v.label) { const t = el("text", { x: X(v.x) + 5, y: m.t + ih - 8, "font-size": 12, fill: MUTE }, svg); t.textContent = v.label; }
    });
    el("line", { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, stroke: SOFT }, svg);
    const paths = {};
    o.series.forEach(s => {
      let d = "";
      const pts = [];
      for (let i = xMin; i <= xMax; i++) {
        const v = s.v[i];
        if (v === null || v === undefined) continue;
        pts.push([X(i), Y(v), i, v]);
      }
      pts.forEach((p, j) => { d += (j ? " L " : "M ") + p[0].toFixed(1) + " " + p[1].toFixed(1); });
      const p = el("path", { d, fill: "none", stroke: s.color, "stroke-width": s.width || 2.2, "stroke-linejoin": "round", "stroke-linecap": "round", class: "draw" }, svg);
      if (s.markers) pts.forEach(q => el("circle", { cx: q[0], cy: q[1], r: 4.2, fill: "#fff", stroke: s.color, "stroke-width": 1.8, class: "mk" }, svg));
      paths[s.key || s.name] = p;
      s._p = p; s._pts = pts;
    });
    /* draw-in animation via dash offset, then switch to the series' own dash pattern */
    requestAnimationFrame(() => {
      o.series.forEach(s => {
        const L = s._p.getTotalLength ? s._p.getTotalLength() : 1000;
        s._p.style.strokeDasharray = `${L} ${L}`; s._p.style.strokeDashoffset = L;
      });
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        o.series.forEach((s, i) => {
          setTimeout(() => { s._p.style.strokeDashoffset = 0; }, 80 * i);
          setTimeout(() => { s._p.style.transition = "none"; s._p.style.strokeDasharray = s.dash || "none"; s._p.style.strokeDashoffset = 0; }, 1750 + 80 * i);
        });
        host.classList.add("is-in");
        io.disconnect();
      }), { threshold: 0.3 });
      io.observe(host);
    });
    (o.notes || []).forEach(nt => { const t = el("text", { x: X(nt.x), y: Y(nt.y), "font-size": 12, fill: nt.color || SOFT, "text-anchor": nt.anchor || "start" }, svg); t.textContent = nt.text; });

    /* hover crosshair */
    const tip = tipFor(host);
    const cross = el("line", { y1: m.t, y2: m.t + ih, stroke: MUTE, "stroke-width": 1, opacity: 0 }, svg);
    const hit = el("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" }, svg);
    hit.addEventListener("mousemove", ev => {
      const sb = svg.getBoundingClientRect(), hb = host.getBoundingClientRect();
      const px = (ev.clientX - sb.left) / sb.width * W;
      const i = Math.max(xMin, Math.min(xMax, Math.round(xMin + (px - m.l) / iw * (xMax - xMin))));
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("opacity", .7);
      const rows = o.series.filter(s => !s._hidden && s.v[i] !== undefined && s.v[i] !== null)
        .map(s => `<span style="color:${s.color}">■</span> ${s.name}: <b>${o.vFmt ? o.vFmt(s.v[i]) : s.v[i]}</b>`).join("<br>");
      tip.innerHTML = `${o.xName ? o.xName(i) : i}<br>${rows}`;
      tip.style.left = (X(i) / W * sb.width + (sb.left - hb.left)) + "px";
      tip.style.top = (m.t / H * sb.height + (sb.top - hb.top) + 8) + "px";
      tip.style.transform = X(i) > W * .6 ? "translate(-105%, 0)" : "translate(8px, 0)";
      tip.classList.add("is-on");
    });
    hit.addEventListener("mouseleave", () => { tip.classList.remove("is-on"); cross.setAttribute("opacity", 0); });
    if (o.legend !== false) legend(host, o.series, "line");
    return {
      highlight(key) {
        o.series.forEach(s => {
          const on = !key || (s.key || s.name) === key;
          s._p.style.opacity = on ? 1 : .18;
          s._p.setAttribute("stroke-width", on && key ? (s.width || 2.2) + 1 : (s.width || 2.2));
        });
      }
    };
  }

  window.CDMCharts = { bars, lines };
})();
