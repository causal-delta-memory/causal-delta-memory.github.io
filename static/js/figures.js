/* ============================================================================
   Causal Delta Memory (CDM) - animated figures
   Re-drawn from the paper's SVG figures (Fig. 1 teaser, Fig. 2 method overview)
   and the supplementary streaming figure (Fig. S1), with the paper palette.
     1. Teaser:   video-synchronised "no memory vs. CDM" timeline (Fig. 1)
     2. Stage 1:  Delta Encoder pre-training + block-causal mask (Fig. 2 top)
     3. Stream:   segmented causal streaming with re-anchoring (Fig. S1)
     4. Policy:   compressed past + full-resolution present in pi0.5 (Fig. 2 bottom)
     5. Mask:     structured policy attention mask (Fig. 2 bottom right)
   ============================================================================ */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const C = {
    delta: "#e08a4a", deltaL: "#f3c9a8", deltaXL: "#fdf2e8", deltaD: "#b4602a",
    present: "#8aa3cf", presentL: "#e3e9f4", presentD: "#3d6aa8",
    anchor: "#2c4a7a", frozen: "#dedbd5", frozenS: "#c8c4bd", trained: "#f8e2d2", trainedS: "#d7b9a6",
    txt: "#b5b1aa", act: "#77736d", ink: "#141414", soft: "#4a4740", mute: "#8a857c",
    line: "#e9e5df", line2: "#d9d4cc", ice: "#3d7ab8", good: "#3f9a60", bad: "#d4533f"
  };
  const SERIF = "'STIX Two Text', 'Times New Roman', Times, serif";
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- tiny SVG helpers ---------------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, html, attrs) {
    const t = el("text", Object.assign({ x, y, "font-size": 12, fill: C.ink }, attrs || {}), parent);
    t.innerHTML = html;
    return t;
  }
  /* math: italic serif symbol with optional subscript (subscript last) */
  function m(base, sub, supr) {
    /* dy is in the tspan's own em: 0.44 x 0.72 = 0.32 parent em, reset with a zero-width space */
    let s = `<tspan font-family="${SERIF}" font-style="italic">${base}</tspan>`;
    if (supr) s += `<tspan dy="-0.58em" font-size="0.7em" font-family="${SERIF}" font-style="italic">${supr}</tspan><tspan dy="0.406em">\u200B</tspan>`;
    if (sub) s += `<tspan dy="0.44em" font-size="0.72em" font-family="${SERIF}" font-style="italic">${sub}</tspan><tspan dy="-0.32em">\u200B</tspan>`;
    return s;
  }
  function svgRoot(parent, w, h, label) {
    return el("svg", { viewBox: `0 0 ${w} ${h}`, class: "svg-fig", role: "img", "aria-label": label }, parent);
  }
  function snowflake(parent, x, y) {
    /* frozen module marker, as in the paper (blue dot) */
    el("circle", { cx: x, cy: y, r: 4, fill: C.ice }, parent);
    el("circle", { cx: x, cy: y, r: 6.5, fill: "none", stroke: C.ice, "stroke-opacity": .3 }, parent);
  }
  function arrowDefs(svg) {
    const defs = el("defs", null, svg);
    [["arr", C.ink], ["arrO", C.delta], ["arrB", C.presentD], ["arrG", C.mute]].forEach(([id, col]) => {
      const mk = el("marker", { id: svg.dataset.uid + id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, defs);
      el("path", { d: "M1,1.5 L8.5,5 L1,8.5", fill: "none", stroke: col, "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, mk);
    });
    return id => `url(#${svg.dataset.uid}${id})`;
  }
  let uidN = 0;
  function uid(svg) { svg.dataset.uid = "f" + (++uidN) + "_"; }

  /* run a callback while the element is on screen */
  function whenVisible(node, onIn, onOut) {
    if (!("IntersectionObserver" in window)) { onIn(); return; }
    const io = new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? onIn() : onOut && onOut())), { threshold: 0.15 });
    io.observe(node);
  }
  /* a step-timer that runs only while visible and pauses on demand */
  function stepper(node, fn, delayFor) {
    let timer = null, visible = false, paused = false;
    function tick() { timer = null; if (!visible || paused) return; const d = fn(); schedule(d); }
    function schedule(d) { if (timer) clearTimeout(timer); timer = setTimeout(tick, d || delayFor()); }
    whenVisible(node, () => { visible = true; if (!paused && !timer) schedule(400); }, () => { visible = false; if (timer) { clearTimeout(timer); timer = null; } });
    return {
      pause() { paused = true; if (timer) { clearTimeout(timer); timer = null; } },
      play() { paused = false; if (visible && !timer) schedule(250); },
      get paused() { return paused; }
    };
  }

  /* =========================================================================
     1. TEASER (Fig. 1): video drives the timeline, keyframes and token counts
     ========================================================================= */
  function initTeaser() {
    const root = document.getElementById("teaser");
    if (!root) return;
    const video = document.getElementById("tzVideo");
    const SPEED = 1;                                   // the clip is encoded in real time (1x)
    const DUR = 69.9;                                  // episode length (s)
    const KEY_T = [0.30, 11.85, 23.40, 34.95, 46.50, 58.05, 69.60];
    const KEY_LAB = ["initial", "pack blue", "pack red", "all packed", "return blue", "return green", "restored"];
    const FPS = 30, S = 16;                            // real robot: head camera, one frame every S = 16 steps
    const KMAX = Math.floor(DUR * FPS / S);            // 131 transitions over the episode
    const pos = t => ((t - KEY_T[0]) / (KEY_T[1] - KEY_T[0]) + 0.5) / 7 * 100;

    /* axis */
    const axis = document.getElementById("tzAxis");
    const fill = document.createElement("div"); fill.className = "tl__fill"; axis.appendChild(fill);
    KEY_T.forEach((t, i) => {
      const tk = document.createElement("div"); tk.className = "tl__tick"; tk.style.left = pos(t) + "%"; axis.appendChild(tk);
      const lb = document.createElement("div"); lb.className = "tl__lab"; lb.style.left = pos(t) + "%";
      lb.innerHTML = `<b>${Math.round(t)} s</b>${KEY_LAB[i]}`; axis.appendChild(lb);
    });
    const head = document.createElement("div"); head.className = "tl__head"; axis.appendChild(head);

    /* keyframe strips */
    function fillRow(id, withDelta) {
      const row = document.getElementById(id);
      return KEY_T.map((t, i) => {
        const d = document.createElement("div"); d.className = "kf";
        d.innerHTML = `<img src="static/media/teaser/key_${i}.webp" alt="${KEY_LAB[i]} at ${Math.round(t)} s">` +
          (withDelta && i > 0 ? `<span class="kf__d"><i></i><i></i><i></i><i></i></span>` : "");
        row.appendChild(d);
        return d;
      });
    }
    const rowA = fillRow("tzRowA", false);
    const rowB = fillRow("tzRowB", true);
    const tapeB = root.querySelector(".strip--cdm .tape > span");
    const verd = Array.from(root.querySelectorAll(".verdict"));
    const overlay = document.getElementById("tzOverlay");
    const note = document.getElementById("tzNote");
    const clock = document.getElementById("tzClock");
    const nFull = document.getElementById("tzFull"), nCdm = document.getElementById("tzCdm");
    const bFull = document.getElementById("tzFullBar"), bCdm = document.getElementById("tzCdmBar");
    const fmt = n => n.toLocaleString("en-US");

    function render(t) {
      t = Math.max(0, Math.min(DUR, t));
      const p = pos(t);
      fill.style.width = p + "%"; head.style.left = p + "%";
      let now = 0; KEY_T.forEach((kt, i) => { if (t >= kt - 0.25) now = i; });
      [rowA, rowB].forEach(row => row.forEach((d, i) => {
        d.classList.toggle("is-seen", t >= KEY_T[i] - 0.25);
        d.classList.toggle("is-now", i === now);
      }));
      tapeB.style.width = (t / DUR * 100) + "%";
      verd.forEach(v => v.classList.toggle("is-on", t >= +v.dataset.t));
      const ringsOn = t >= 33 && t < 66;
      overlay.classList.toggle("is-on", ringsOn);
      note.classList.toggle("is-on", ringsOn);
      overlay.querySelectorAll(".arrow").forEach(a => a.style.opacity = (t >= 33 && t < 46.5) ? 1 : 0);
      clock.textContent = `t = ${t.toFixed(1)} s`;
      const k = Math.min(KMAX, Math.floor(t * FPS / S));
      const full = 256 * k, cdm = 4 * k;
      nFull.textContent = fmt(full); nCdm.textContent = fmt(cdm);
      bFull.style.width = (full / (256 * KMAX) * 100) + "%";
      bCdm.style.width = (cdm / (256 * KMAX) * 100) + "%";
    }

    /* playback: hold the final frame for a moment, then loop */
    let holdTimer = null, userPaused = false, visible = false;
    const btn = document.getElementById("tzPlay");
    const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    function syncBtn() { btn.innerHTML = video.paused ? ICON_PLAY : ICON_PAUSE; btn.title = video.paused ? "Play" : "Pause"; }
    function play() { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
    video.addEventListener("play", syncBtn); video.addEventListener("pause", syncBtn);
    video.addEventListener("ended", () => {
      render(DUR);
      holdTimer = setTimeout(() => { holdTimer = null; video.currentTime = 0; if (!userPaused && visible) play(); }, 2600);
    });
    btn.addEventListener("click", () => {
      if (video.paused) { userPaused = false; if (video.ended) video.currentTime = 0; play(); }
      else { userPaused = true; video.pause(); }
    });
    /* playback-speed toggle, bottom-left of the video: 3x by default (1x / 2x / 3x) */
    const spBtn = document.getElementById("tzSpeed"), RATES = [1, 2, 3];
    let rate = 3;
    const setRate = () => { video.defaultPlaybackRate = rate; video.playbackRate = rate; };
    video.addEventListener("loadedmetadata", setRate);
    if (spBtn) spBtn.addEventListener("click", () => {
      rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
      spBtn.textContent = rate + "×"; setRate();
    });
    document.getElementById("tzRestart").addEventListener("click", () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      userPaused = false; video.currentTime = 0; play();
    });
    axis.addEventListener("click", e => {
      const r = axis.getBoundingClientRect();
      const p = (e.clientX - r.left) / r.width * 100;
      const t = ((p / 100 * 7) - 0.5) * (KEY_T[1] - KEY_T[0]) + KEY_T[0];
      video.currentTime = Math.max(0, Math.min(DUR, t)) / SPEED;
      render(video.currentTime * SPEED);
    });
    let raf = null;
    function loop() { render(video.currentTime * SPEED); raf = requestAnimationFrame(loop); }
    whenVisible(root, () => {
      visible = true;
      if (!raf) raf = requestAnimationFrame(loop);
      if (!userPaused && !holdTimer && !REDUCED) { setRate(); play(); }
    }, () => {
      visible = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      video.pause();
    });
    if (REDUCED) { video.currentTime = 34.95 / SPEED; }
    render(0); syncBtn();
  }

  /* =========================================================================
     2. STAGE 1: Delta Encoder pre-training (Fig. 2, top) + block-causal mask
     ========================================================================= */
  function initStage1() {
    const root = document.getElementById("figStage1");
    if (!root) return;
    const W = 1000, H = 318;
    const svg = svgRoot(root, W, H, "Animated Delta Encoder pre-training: frames pass through frozen SigLIP; the causal Delta Encoder emits four delta tokens per frame; a training-only Delta Decoder reconstructs each frame from the anchor and the accumulated deltas.");
    uid(svg); const A = arrowDefs(svg);
    const N = 12, X0 = 128, P = 44, TW = 38, TH = 25;
    const cx = i => X0 + P * i + TW / 2;
    const xEnd = X0 + P * (N - 1) + TW;
    const Y = { th: 18, lab: 58, sig: 68, enc: 98, dot: 124, tok: 146, tokL: 184, dec: 196, rec: 250 };

    /* left row labels */
    const lab = (y, a, b) => { text(svg, 0, y, a, { "font-weight": 600, "font-size": 12.5 }); if (b) text(svg, 0, y + 14, b, { "font-size": 11, fill: C.mute }); };
    lab(Y.th + 12, "Sampled clip", "varied span & stride");
    lab(Y.sig + 14, "SigLIP " + `<tspan fill="${C.ice}">❄</tspan>`);
    lab(Y.enc + 20, "Delta Encoder " + m("E", "Δ"), "block-causal");
    lab(Y.tok + 16, "Delta tokens " + m("δ", "k"), "4 tokens / step");
    lab(Y.dec + 18, "Delta Decoder " + m("D"), "training-only");
    lab(Y.rec + 14, "Reconstruction " + m("x̂", "k"), "target features " + m("x", "k"));

    /* thumbnails + labels */
    const thumbs = [], phs = [], flabs = [];
    for (let i = 0; i < N; i++) {
      const x = X0 + P * i;
      const ph = el("rect", { x, y: Y.th, width: TW, height: TH, rx: 3, fill: "#fff", stroke: C.line2, "stroke-dasharray": "3 2" }, svg);
      const g = el("g", { opacity: 0 }, svg);
      const clip = el("clipPath", { id: svg.dataset.uid + "c" + i }, svg);
      el("rect", { x, y: Y.th, width: TW, height: TH, rx: 3 }, clip);
      el("image", { href: `static/media/frames/h_${i}.webp`, x, y: Y.th, width: TW, height: TH, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${svg.dataset.uid}c${i})` }, g);
      const frame = el("rect", { x, y: Y.th, width: TW, height: TH, rx: 3, fill: "none", stroke: C.line2, "stroke-width": 1 }, g);
      thumbs.push({ g, frame }); phs.push(ph);
      flabs.push(text(svg, cx(i), Y.lab, i === 0 ? m("x", "a") : m("x", String(i)), { "text-anchor": "middle", "font-size": 12.5, fill: C.soft }));
    }
    text(svg, cx(0), Y.th - 6, "anchor", { "text-anchor": "middle", "font-size": 10.5, fill: C.anchor, "font-weight": 600 });

    /* SigLIP bar (frozen) */
    el("rect", { x: X0 - 6, y: Y.sig, width: xEnd - X0 + 12, height: 20, rx: 6, fill: C.frozen, stroke: C.frozenS }, svg);
    text(svg, (X0 + xEnd) / 2, Y.sig + 14, "Frozen SigLIP patch features  ·  256 × 1152 per view", { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    snowflake(svg, xEnd - 4, Y.sig + 10);

    /* encoder box with per-frame context markers */
    const encBox = el("rect", { x: X0 - 6, y: Y.enc, width: xEnd - X0 + 12, height: 38, rx: 8, fill: C.trained, stroke: C.trainedS, "stroke-width": 1.4 }, svg);
    text(svg, X0, Y.enc + 13, "causal context:", { "font-size": 10, fill: C.mute });
    const dots = [];
    for (let i = 0; i < N; i++) {
      const g = el("g", null, svg);
      dots.push(g);
    }
    function setDot(i, kind) {
      const g = dots[i]; g.innerHTML = "";
      const x = cx(i), y = Y.dot;
      if (kind === "sink") el("circle", { cx: x, cy: y, r: 4.5, fill: C.anchor }, g);
      else if (kind === "win") el("circle", { cx: x, cy: y, r: 4.5, fill: C.presentD }, g);
      else if (kind === "now") { el("circle", { cx: x, cy: y, r: 6, fill: C.presentD }, g); el("circle", { cx: x, cy: y, r: 9, fill: "none", stroke: C.presentD, "stroke-opacity": .35 }, g); }
      else if (kind === "out") el("circle", { cx: x, cy: y, r: 4, fill: "#fff", stroke: C.mute }, g);
      else { text(g, x, y + 4, "×", { "text-anchor": "middle", "font-size": 12, fill: C.frozenS }); }
    }

    /* delta tokens */
    const toks = [];
    for (let i = 1; i < N; i++) {
      const g = el("g", { opacity: 0 }, svg);
      for (let j = 0; j < 4; j++) el("rect", { x: cx(i) - 11 + j * 6, y: Y.tok, width: 4, height: 24, rx: 1, fill: C.delta }, g);
      text(g, cx(i), Y.tokL, m("δ", String(i)), { "text-anchor": "middle", "font-size": 12, fill: C.deltaD });
      toks[i] = g;
    }

    /* the vertical write path of the current frame */
    const path = el("path", { d: "", fill: "none", stroke: C.presentD, "stroke-width": 1.6, class: "flow", "marker-end": A("arrB") }, svg);

    /* decoder */
    el("rect", { x: X0 - 6, y: Y.dec, width: xEnd - X0 + 12, height: 36, rx: 8, fill: "#fff", stroke: C.trainedS, "stroke-width": 1.4, "stroke-dasharray": "5 3" }, svg);
    const decTxt = text(svg, (X0 + xEnd) / 2 + 30, Y.dec + 23, "", { "text-anchor": "middle", "font-size": 13 });
    decTxt.innerHTML = `${m("x̂", "k")} = ${m("x", "a")} + ${m("D")}(${m("x", "a")}, ${m("δ", "1:k")})   ·   intermediate ${m("x", "1:k−1")} withheld`;
    /* anchor feed into the decoder (dashed) */
    el("path", { d: `M ${cx(0)} ${Y.lab + 5} L ${cx(0)} ${Y.dec}`, fill: "none", stroke: C.anchor, "stroke-width": 1.4, "stroke-dasharray": "4 3", "marker-end": A("arr") }, svg);
    const span = el("path", { d: "", fill: "none", stroke: C.delta, "stroke-width": 2.2, "stroke-linecap": "round" }, svg);

    /* reconstructions */
    const recs = [];
    for (let i = 1; i < N; i++) {
      const g = el("g", { opacity: 0 }, svg);
      const x = cx(i) - 12;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++)
        el("rect", { x: x + b * 8.5, y: Y.rec + a * 8.5, width: 7.5, height: 7.5, rx: 1, fill: (a + b) % 2 ? C.deltaL : C.trained, stroke: C.trainedS, "stroke-width": .6 }, g);
      recs[i] = g;
    }
    const loss = text(svg, X0 - 6, Y.rec + 46, "", { "font-size": 12.5, fill: C.soft });
    loss.innerHTML = `Self-supervised objective:  ${m("ℒ", "rec")} = (1/${m("N")}) ∑ MSE(${m("x̂", "k")}, ${m("x", "k")})  in standardized SigLIP feature space`;

    /* ---- block-causal attention mask (right) ---- */
    const MX = 742, MY = 52, CS = 17;
    text(svg, MX + (N * CS) / 2, 14, `${m("E", "Δ")} block-causal mask`, { "text-anchor": "middle", "font-weight": 600, "font-size": 13 });
    text(svg, MX + (N * CS) / 2, 34, "key index →", { "text-anchor": "middle", "font-size": 11, fill: C.mute });
    text(svg, MX - 26, MY + (N * CS) / 2, "query index →", { "text-anchor": "middle", "font-size": 11, fill: C.mute, transform: `rotate(-90 ${MX - 26} ${MY + (N * CS) / 2})` });
    for (let i = 0; i < N; i++) {
      text(svg, MX + i * CS + CS / 2, MY - 5, i === 0 ? "a" : String(i), { "text-anchor": "middle", "font-size": 9, fill: C.mute });
      text(svg, MX - 6, MY + i * CS + CS / 2 + 3, i === 0 ? "a" : String(i), { "text-anchor": "end", "font-size": 9, fill: C.mute });
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      let f = "#fff";
      if (c === 0) f = C.delta;
      else if (r >= 1 && c >= Math.max(1, r - 7) && c <= r) f = C.deltaL;
      el("rect", { x: MX + c * CS + .5, y: MY + r * CS + .5, width: CS - 1, height: CS - 1, fill: f, stroke: f === "#fff" ? C.line : "#fff", "stroke-width": .8 }, svg);
    }
    const rowHi = el("rect", { x: MX - 1, y: MY, width: N * CS + 2, height: CS, rx: 2, fill: "none", stroke: C.presentD, "stroke-width": 2 }, svg);
    const lgY = MY + N * CS + 22;
    el("rect", { x: MX, y: lgY - 9, width: 11, height: 11, fill: C.delta }, svg);
    text(svg, MX + 16, lgY, `anchor sink ${m("x", "a")}`, { "font-size": 11, fill: C.soft });
    el("rect", { x: MX, y: lgY + 7, width: 11, height: 11, fill: C.deltaL }, svg);
    text(svg, MX + 16, lgY + 16, "8-frame causal window", { "font-size": 11, fill: C.soft });

    const cap = document.getElementById("figStage1Cap");
    let k = 0;
    function render() {
      for (let i = 0; i < N; i++) {
        const t = thumbs[i];
        const seen = i <= k;
        t.g.setAttribute("opacity", !seen ? 0 : (i === 0 || i === k || i >= k - 7) ? 1 : .35);
        phs[i].setAttribute("opacity", seen ? 0 : 1);
        t.frame.setAttribute("stroke", i === 0 ? C.anchor : i === k ? C.presentD : (i >= Math.max(1, k - 7) && i < k) ? C.present : C.line2);
        t.frame.setAttribute("stroke-width", i === 0 || i === k ? 2.4 : 1.4);
        flabs[i].setAttribute("fill", i === k && k > 0 ? C.presentD : i === 0 ? C.anchor : C.soft);
        flabs[i].setAttribute("font-weight", i === k ? 700 : 400);
        let kind = "fut";
        if (k === 0) kind = i === 0 ? "sink" : "fut";
        else if (i === 0) kind = "sink";
        else if (i === k) kind = "now";
        else if (i < k && i >= Math.max(1, k - 7)) kind = "win";
        else if (i < k) kind = "out";
        setDot(i, kind);
        if (i >= 1) {
          toks[i].setAttribute("opacity", i <= k ? 1 : 0);
          recs[i].setAttribute("opacity", i < k ? .45 : i === k ? 1 : 0);
        }
      }
      if (k >= 1) {
        toks[k].classList.remove("pop"); void toks[k].getBBox(); toks[k].classList.add("pop");
        recs[k].classList.remove("pop"); void recs[k].getBBox(); recs[k].classList.add("pop");
        path.setAttribute("d", `M ${cx(k)} ${Y.th + TH + 18} L ${cx(k)} ${Y.tok - 3}`);
        path.setAttribute("opacity", 1);
        span.setAttribute("d", `M ${cx(1) - 11} ${Y.tokL + 7} L ${cx(k) + 11} ${Y.tokL + 7}`);
        span.setAttribute("opacity", 1);
        encBox.classList.remove("pulse-box"); void encBox.getBBox(); encBox.classList.add("pulse-box");
      } else { path.setAttribute("opacity", 0); span.setAttribute("opacity", 0); }
      rowHi.setAttribute("y", MY + k * CS);
      if (cap) {
        if (k === 0) cap.innerHTML = `<b>Anchor initialization.</b> Reference feature map <span class="m">x<sub>a</sub></span> enters <span class="m">E<sub>Δ</sub></span> as 256 patch tokens to establish the attention sink and emits no delta tokens.`;
        else {
          const lo = Math.max(1, k - 7);
          const win = lo === k ? `<span class="m">x<sub>${k}</sub></span>` : `<span class="m">x<sub>${lo}</sub>…x<sub>${k}</sub></span>`;
          cap.innerHTML = `<b>Causal delta encoding (<span class="m">k</span> = ${k}).</b> Step <span class="m">x<sub>${k}</sub></span> attends to anchor <span class="m">x<sub>a</sub></span> and causal window ${win} to emit four delta tokens <span class="m c-delta">δ<sub>${k}</sub></span>; decoder <span class="m">D</span> reconstructs <span class="m">x̂<sub>${k}</sub></span> solely from <span class="m">x<sub>a</sub></span> and <span class="m c-delta">δ<sub>1:${k}</sub></span>.`;
        }
      }
    }
    render();
    const st = stepper(root, () => { k = k >= N - 1 ? 0 : k + 1; render(); return k === N - 1 ? 2200 : k === 0 ? 1100 : 1050; }, () => 1050);
    bindCtl(root, st, () => { k = 0; render(); });
  }

  /* play / pause / restart buttons under a figure */
  function bindCtl(root, st, restart) {
    const fig = root.closest(".fig");
    if (!fig) return;
    const pb = fig.querySelector("[data-ctl=play]");
    const rb = fig.querySelector("[data-ctl=restart]");
    const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    function sync() { if (pb) { pb.innerHTML = st.paused ? ICON_PLAY : ICON_PAUSE; pb.title = st.paused ? "Play" : "Pause"; } }
    if (pb) pb.addEventListener("click", () => { st.paused ? st.play() : st.pause(); sync(); });
    if (rb) rb.addEventListener("click", () => { restart(); st.play(); sync(); });
    if (REDUCED) st.pause();
    sync();
    return sync;
  }

  /* =========================================================================
     3. STREAM: segmented causal streaming with periodic re-anchoring (Fig. S1)
     ========================================================================= */
  function initStream() {
    const root = document.getElementById("figStream");
    if (!root) return;
    const K = 96, R = 32, L = 64, WIN = 8;
    const W = 1000, H = 236;
    const svg = svgRoot(root, W, H, "Interactive streaming timeline: frames arrive one at a time; the Delta Encoder re-anchors every 32 frames; each frame appends four delta tokens to an append-only memory that keeps the latest 64 transitions.");
    uid(svg); const A = arrowDefs(svg);
    const X0 = 136, X1 = 992, P = (X1 - X0) / K, CW = Math.max(3, P - 1.6);
    const cx = i => X0 + P * i + CW / 2;
    const Y = { f: 40, seg: 92, mem: 152 };
    const anchorOf = k => (k < R ? 0 : (Math.floor(k / R)) * R - 1);       // x_0, x_31, x_63, ...
    const segOf = k => (k < R ? 0 : Math.floor(k / R));

    const lab = (y, a, b) => { text(svg, 0, y, a, { "font-weight": 600, "font-size": 12.5 }); if (b) text(svg, 0, y + 14, b, { "font-size": 11, fill: C.mute }); };
    lab(Y.f + 9, "Stream " + m("x", "k"), "every " + m("S") + " steps");
    lab(Y.seg + 12, "Encoder " + m("E", "Δ"), "segmented (" + m("R") + " = 32)");
    lab(Y.mem + 10, "Memory " + m("M", "t"), "4 tokens / cam / step");

    const fr = [], mem = [];
    for (let i = 0; i < K; i++) fr.push(el("rect", { x: X0 + P * i, y: Y.f, width: CW, height: 20, rx: 1.5 }, svg));
    for (let i = 0; i < K; i++) mem.push(el("rect", { x: X0 + P * i, y: Y.mem, width: CW, height: 20, rx: 1.5 }, svg));
    const nowLab = text(svg, 0, Y.f - 8, "", { "text-anchor": "middle", "font-size": 12, fill: C.presentD, "font-weight": 700 });
    [0, 31, 63].forEach(a => text(svg, cx(a), Y.f - 8, m("x", String(a)), { "text-anchor": "middle", "font-size": 12, fill: C.anchor, class: "alab" }));
    const winBr = el("path", { d: "", fill: "none", stroke: C.presentD, "stroke-width": 1.4 }, svg);
    const winTxt = text(svg, 0, Y.f + 36, "", { "text-anchor": "middle", "font-size": 10.5, fill: C.presentD });

    /* segment boxes */
    const segs = [[1, 31, 0], [32, 63, 31], [64, 95, 63]].map(([a, b, an], j) => {
      const x = X0 + P * a - 1, w = P * (b - a + 1) - 1;
      const g = el("g", null, svg);
      const r = el("rect", { x, y: Y.seg, width: w, height: 30, rx: 6, fill: C.bg2 || "#faf9f7", stroke: C.line2, "stroke-width": 1.3 }, g);
      const t = text(g, x + w / 2, Y.seg + 19, `Segment ${j + 1}: anchor ${m("x", String(an))}, steps ${m("k")} = ${a}–${b}`, { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
      const arr = el("path", { d: `M ${cx(an)} ${Y.f + 21} C ${cx(an)} ${Y.f + 40}, ${x + 10} ${Y.f + 34}, ${x + 12} ${Y.seg - 2}`, fill: "none", stroke: C.anchor, "stroke-width": 1.4, "marker-end": A("arr") }, g);
      return { r, t, arr, g };
    });
    const write = el("path", { d: "", fill: "none", stroke: C.delta, "stroke-width": 1.6, class: "flow", "marker-end": A("arrO") }, svg);

    /* memory brackets */
    const evBr = el("path", { d: "", fill: "none", stroke: C.mute, "stroke-width": 1.2 }, svg);
    const evTx = text(svg, 0, Y.mem + 44, "", { "text-anchor": "middle", "font-size": 11, fill: C.mute });
    const kpBr = el("path", { d: "", fill: "none", stroke: C.deltaD, "stroke-width": 1.2 }, svg);
    const kpTx = text(svg, 0, Y.mem + 44, "", { "text-anchor": "middle", "font-size": 11, fill: C.deltaD, "font-weight": 600 });
    const nowLine = el("line", { x1: 0, x2: 0, y1: Y.f - 2, y2: Y.mem + 24, stroke: C.presentD, "stroke-width": 1, "stroke-dasharray": "2 3", opacity: .6 }, svg);

    const slider = document.getElementById("streamK");
    const kRead = document.getElementById("streamKRead");
    const rEnc = document.getElementById("streamEnc"), rWrite = document.getElementById("streamWrite"), rMem = document.getElementById("streamMem");
    slider.max = K - 1;
    const xs = i => `<span class="m">x<sub>${i}</sub></span>`;
    const ds = i => `<span class="m c-delta">δ<sub>${i}</sub></span>`;

    let k = 0;
    function render(flash) {
      const an = anchorOf(k), sg = segOf(k);
      const lo = Math.max(an + 1, k - WIN + 1, 1);
      for (let i = 0; i < K; i++) {
        let f = "#fff", s = C.line2, dash = "2 1.5", sw = .8;
        if (i <= k) { f = C.frozen; s = "none"; dash = null; }
        if (i === 0 || i === 31 || i === 63) { if (i <= k) { f = i === an ? C.anchor : "#7d8aa3"; } }
        if (k > 0 && i >= lo && i < k) { f = C.presentL; s = C.present; sw = 1; dash = null; }
        if (i === k) { f = C.presentD; s = "none"; }
        const r = fr[i]; r.setAttribute("fill", f); r.setAttribute("stroke", s); r.setAttribute("stroke-width", sw);
        dash ? r.setAttribute("stroke-dasharray", dash) : r.removeAttribute("stroke-dasharray");
        const mm = mem[i];
        const kept = i >= 1 && i <= k && i >= k - L + 1;
        const evicted = i >= 1 && i <= k && i < k - L + 1;
        if (kept) { mm.setAttribute("fill", i === k ? C.deltaD : C.delta); mm.setAttribute("stroke", "none"); mm.removeAttribute("stroke-dasharray"); mm.setAttribute("opacity", 1); }
        else if (evicted) { mm.setAttribute("fill", "#fff"); mm.setAttribute("stroke", C.frozenS); mm.setAttribute("stroke-dasharray", "2 1.5"); mm.setAttribute("opacity", 1); }
        else { mm.setAttribute("fill", "none"); mm.setAttribute("stroke", "none"); mm.setAttribute("opacity", 0); }
      }
      segs.forEach((s, j) => {
        const active = k >= 1 && j === sg;
        const done = j < sg;
        s.r.setAttribute("stroke", active ? C.presentD : C.line2);
        s.r.setAttribute("stroke-width", active ? 2 : 1.2);
        s.r.setAttribute("fill", active ? "#fff" : done ? "#f4f2ef" : "#fbfaf8");
        s.g.setAttribute("opacity", (j === 0 && k >= 0) || k >= [1, 32, 64][j] ? 1 : .32);
        s.arr.setAttribute("opacity", k >= [0, 32, 64][j] ? 1 : 0);
      });
      const nearA = [0, 31, 63].some(a => Math.abs(k - a) <= 3);
      nowLab.setAttribute("x", cx(k)); nowLab.setAttribute("y", nearA ? Y.f - 21 : Y.f - 8);
      nowLab.innerHTML = (k === 0 || k === 31 || k === 63) ? "" : m("x", String(k));
      nowLine.setAttribute("x1", cx(k)); nowLine.setAttribute("x2", cx(k));
      if (k >= 1) {
        winBr.setAttribute("d", `M ${X0 + P * lo} ${Y.f + 25} L ${X0 + P * lo} ${Y.f + 28} L ${X0 + P * k + CW} ${Y.f + 28} L ${X0 + P * k + CW} ${Y.f + 25}`);
        winTxt.setAttribute("x", (X0 + P * lo + X0 + P * k + CW) / 2);
        winTxt.innerHTML = k - lo >= 3 ? "window" : "";
        write.setAttribute("d", `M ${cx(k)} ${Y.seg + 31} L ${cx(k)} ${Y.mem - 3}`);
        write.setAttribute("opacity", 1);
      } else { winBr.setAttribute("d", ""); winTxt.innerHTML = ""; write.setAttribute("opacity", 0); }
      const keptLo = Math.max(1, k - L + 1);
      if (k - L + 1 > 1) {
        const a = X0 + P * 1, b = X0 + P * (keptLo - 1) + CW;
        evBr.setAttribute("d", `M ${a} ${Y.mem + 25} L ${a} ${Y.mem + 30} L ${b} ${Y.mem + 30} L ${b} ${Y.mem + 25}`);
        evTx.setAttribute("x", (a + b) / 2); evTx.innerHTML = (b - a) > 75 ? `FIFO evicted: ${m("δ", "1")}–${m("δ", String(keptLo - 1))}` : (b - a) > 30 ? "evicted" : "";
      } else { evBr.setAttribute("d", ""); evTx.innerHTML = ""; }
      if (k >= 1) {
        const a = X0 + P * keptLo, b = X0 + P * k + CW;
        kpBr.setAttribute("d", `M ${a} ${Y.mem + 25} L ${a} ${Y.mem + 30} L ${b} ${Y.mem + 30} L ${b} ${Y.mem + 25}`);
        kpTx.setAttribute("x", (a + b) / 2);
        const n = k - keptLo + 1;
        kpTx.innerHTML = (b - a) > 160 ? `retained in ${m("M", "t")}: ${n} steps × 2 cams × 4 = ${n * 8} tokens` : (b - a) > 40 ? `${n * 8} tokens` : "";
      } else { kpBr.setAttribute("d", ""); kpTx.innerHTML = ""; }

      slider.value = k;
      kRead.textContent = `k = ${k}  ·  t = ${k}S`;
      if (k === 0) {
        rEnc.innerHTML = `${xs(0)} initializes the <span class="m">E<sub>Δ</sub></span> anchor sink at RoPE origin <span class="m">τ</span> = 0 (<span class="v">no delta emitted</span>).`;
        rWrite.innerHTML = `Awaiting first inter-frame transition (<span class="m">k</span> ≥ 1).`;
        rMem.innerHTML = `<span class="m">M<sub>t</sub></span> = ∅ (<span class="v">0 history tokens</span>; policy conditions on <span class="m">o<sub>0</sub></span>).`;
      } else {
        const reanch = k >= R && k % R === 0;
        rEnc.innerHTML = reanch
          ? `<span class="v">Segment boundary:</span> KV cache and RoPE offset reset; ${xs(an)} becomes the new anchor sink, and ${xs(k)} attends to ${xs(an)}.`
          : `${xs(k)} attends to anchor sink ${xs(an)} + causal window ${lo === k ? xs(k) : xs(lo) + "–" + xs(k)} (<span class="v">${k - lo + 2} ≤ 9 KV blocks</span>).`;
        rWrite.innerHTML = `Appends immutable ${ds(k)} (<span class="v">4 tokens / camera</span>); prior tokens are never re-encoded as step-age <span class="m">γ(t − Sk)</span> updates.`;
        const n = k - keptLo + 1;
        rMem.innerHTML = `<span class="m">M<sub>t</sub></span> = {${ds(keptLo)}, …, ${ds(k)}}: <span class="v">${n * 8} tokens</span> across 2 cameras${k - L + 1 > 1 ? `; FIFO-evicted ${ds(1)}–${ds(keptLo - 1)}` : ""}.`;
        if (flash && reanch) { [rEnc].forEach(e => { e.parentElement.classList.remove("flash"); void e.parentElement.offsetWidth; e.parentElement.classList.add("flash"); }); }
      }
    }
    render();
    const st = stepper(root, () => {
      k = k >= K - 1 ? 0 : k + 1; render(true);
      if (k === K - 1) return 2600;
      if (k >= R && k % R === 0) return 1700;
      if (k === 0) return 900;
      return 150;
    }, () => 150);
    const sync = bindCtl(root, st, () => { k = 0; render(); });
    slider.addEventListener("input", () => { k = +slider.value; st.pause(); if (sync) sync(); render(true); });
    root.closest(".fig").querySelectorAll("[data-jump]").forEach(b => b.addEventListener("click", () => {
      k = +b.dataset.jump; st.pause(); if (sync) sync(); render(true);
    }));
  }

  /* =========================================================================
     4. POLICY: compressed past + full-resolution present (Fig. 2, bottom)
     ========================================================================= */
  function initPolicy() {
    const root = document.getElementById("figPolicy");
    if (!root) return;
    const W = 1000, H = 372;
    const svg = svgRoot(root, W, H, "Animated policy diagram: past frames pass through frozen SigLIP and the frozen Delta Encoder into 512 history tokens; the present two-camera view enters at full resolution as 512 tokens; the VLM's KV cache conditions the action expert.");
    uid(svg); const A = arrowDefs(svg);

    /* VLM */
    el("rect", { x: 20, y: 46, width: 620, height: 104, rx: 10, fill: "#fff", stroke: "#1d2327", "stroke-width": 1.5 }, svg);
    text(svg, 330, 66, "VLM Backbone (π<tspan dy='0.44em' font-size='0.72em'>0.5</tspan><tspan dy='-0.32em'> · Gemma-2B)</tspan>", { "text-anchor": "middle", "font-weight": 700, "font-size": 14 });
    text(svg, 168, 86, `causal memory ${m("M", "t")}`, { "text-anchor": "middle", "font-weight": 600, "font-size": 12.5 });
    const hCount = text(svg, 168, 101, "", { "text-anchor": "middle", "font-size": 11.5, fill: C.deltaD, "font-weight": 600 });
    text(svg, 444, 86, `current view ${m("o", "t")}`, { "text-anchor": "middle", "font-weight": 600, "font-size": 12.5 });
    text(svg, 444, 101, "full-res · 2 cams × 256 = 512 tokens", { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    text(svg, 604, 101, "instr.", { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    el("path", { d: "M 34 108 L 34 112 L 302 112 L 302 108", fill: "none", stroke: C.ink, "stroke-width": .9 }, svg);
    el("path", { d: "M 318 108 L 318 112 L 570 112 L 570 108", fill: "none", stroke: C.ink, "stroke-width": .9 }, svg);
    text(svg, 310, 128, "+", { "text-anchor": "middle", "font-size": 14, fill: C.soft });
    const hT = [], pT = [], iT = [];
    for (let i = 0; i < 64; i++) hT.push(el("rect", { x: 34 + i * 4.2, y: 118, width: 3, height: 20, rx: .6, fill: C.delta, opacity: .12 }, svg));
    for (let i = 0; i < 60; i++) pT.push(el("rect", { x: 318 + i * 4.2, y: 118, width: 3, height: 20, rx: .6, fill: C.present, opacity: .12 }, svg));
    for (let i = 0; i < 7; i++) iT.push(el("rect", { x: 584 + i * 6, y: 118, width: 4, height: 20, rx: .6, fill: C.txt, opacity: .15 }, svg));

    /* action expert */
    el("rect", { x: 712, y: 46, width: 268, height: 104, rx: 10, fill: "#fff", stroke: "#1d2327", "stroke-width": 1.5 }, svg);
    text(svg, 846, 66, "Action Expert", { "text-anchor": "middle", "font-weight": 700, "font-size": 14 });
    text(svg, 846, 86, `flow matching · noisy chunk ${m("a", "", "τ")}`, { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    const chips = [];
    for (let i = 0; i < 12; i++) chips.push(el("rect", { x: 744 + i * 17.5, y: 112, width: 12, height: 22, rx: 2, fill: "#fff", stroke: C.ink, "stroke-width": .9 }, svg));
    const kv = el("path", { d: "M 642 98 L 708 98", fill: "none", stroke: C.ink, "stroke-width": 1.5, "marker-end": A("arr") }, svg);
    text(svg, 676, 90, "KV cache", { "text-anchor": "middle", "font-size": 11, fill: C.soft });
    const out = el("rect", { x: 778, y: 6, width: 136, height: 24, rx: 12, fill: "#fff", stroke: C.ink, "stroke-width": 1 }, svg);
    const outT = text(svg, 846, 22, `action chunk ${m("a", "t:t+H")}`, { "text-anchor": "middle", "font-size": 12 });
    el("path", { d: "M 846 46 L 846 33", fill: "none", stroke: C.ink, "stroke-width": 1.3, "marker-end": A("arr") }, svg);
    el("rect", { x: 235, y: 6, width: 190, height: 24, rx: 12, fill: "#fff", stroke: C.ink, "stroke-width": .9, "stroke-dasharray": "4 3" }, svg);
    text(svg, 330, 22, `subgoal readout ${m("s", "t")} (optional)`, { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    el("path", { d: "M 330 46 L 330 33", fill: "none", stroke: C.ink, "stroke-width": 1.1, "marker-end": A("arr") }, svg);

    /* history path */
    el("rect", { x: 34, y: 176, width: 268, height: 28, rx: 7, fill: C.trained, stroke: C.trainedS, "stroke-width": 1.3 }, svg);
    text(svg, 168, 194, "History Adapter  (trainable, 5.8M)", { "text-anchor": "middle", "font-size": 12, "font-weight": 600 });
    el("rect", { x: 34, y: 228, width: 268, height: 28, rx: 7, fill: C.frozen, stroke: C.frozenS, "stroke-width": 1.3 }, svg);
    text(svg, 160, 246, `Delta Encoder ${m("E", "Δ")}  (frozen)`, { "text-anchor": "middle", "font-size": 12, "font-weight": 600 });
    snowflake(svg, 288, 242);
    const wr = el("g", null, svg);
    for (let j = 0; j < 4; j++) el("rect", { x: 186 + j * 6, y: 209, width: 4, height: 14, rx: 1, fill: C.delta }, wr);
    text(svg, 220, 220, m("δ", "k"), { "font-size": 12, fill: C.deltaD });
    text(svg, 148, 220, "append", { "text-anchor": "end", "font-size": 11, fill: C.soft });
    el("path", { d: "M 168 226 L 168 207", fill: "none", stroke: C.ink, "stroke-width": 1.2, "marker-end": A("arr") }, svg);
    const hUp = el("path", { d: "M 168 175 L 168 152", fill: "none", stroke: C.delta, "stroke-width": 1.8, "marker-end": A("arrO") }, svg);

    /* SigLIP */
    el("rect", { x: 34, y: 278, width: 536, height: 24, rx: 7, fill: C.frozen, stroke: C.frozenS, "stroke-width": 1.3 }, svg);
    text(svg, 302, 294, "SigLIP Vision Tower  (frozen)", { "text-anchor": "middle", "font-size": 12, "font-weight": 600 });
    snowflake(svg, 556, 290);
    el("path", { d: "M 168 277 L 168 259", fill: "none", stroke: C.ink, "stroke-width": 1.2, "marker-end": A("arr") }, svg);
    const pUp = el("path", { d: "M 444 277 L 444 152", fill: "none", stroke: C.presentD, "stroke-width": 1.8, "marker-end": A("arrB") }, svg);
    text(svg, 452, 210, "full-resolution", { "font-size": 11.5, fill: C.soft });
    text(svg, 452, 225, "patch tokens", { "font-size": 11.5, fill: C.soft });
    const iUp = el("path", { d: "M 604 336 L 604 152", fill: "none", stroke: C.mute, "stroke-width": 1.4, "marker-end": A("arrG") }, svg);
    text(svg, 604, 352, `instruction ${m("ℓ")}`, { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });

    /* past thumbnails */
    const past = [];
    for (let i = 0; i < 10; i++) {
      const x = 34 + i * 25;
      const g = el("g", { opacity: .25 }, svg);
      el("image", { href: `static/media/frames/h_${i}.webp`, x, y: 314, width: 23, height: 16, preserveAspectRatio: "xMidYMid slice" }, g);
      el("rect", { x, y: 314, width: 23, height: 16, fill: "none", stroke: i === 0 ? C.anchor : C.line2, "stroke-width": i === 0 ? 1.6 : .8 }, g);
      past.push(g);
    }
    text(svg, 292, 326, "…", { "font-size": 14, fill: C.soft });
    text(svg, 168, 350, "sampled history: anchor + 64 steps × 2 cameras", { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    el("path", { d: "M 168 312 L 168 305", fill: "none", stroke: C.ink, "stroke-width": 1.2, "marker-end": A("arr") }, svg);
    /* present thumbnails */
    const pres = el("g", { opacity: .35 }, svg);
    [["now_head", 388], ["now_wrist", 446]].forEach(([n, x]) => {
      el("image", { href: `static/media/frames/${n}.webp`, x, y: 312, width: 54, height: 36, preserveAspectRatio: "xMidYMid slice" }, pres);
      el("rect", { x, y: 312, width: 54, height: 36, fill: "none", stroke: C.presentD, "stroke-width": 1.8 }, pres);
    });
    text(svg, 444, 364, `current view ${m("o", "t")} (2 cameras)`, { "text-anchor": "middle", "font-size": 11.5, fill: C.soft });
    el("path", { d: "M 444 310 L 444 305", fill: "none", stroke: C.ink, "stroke-width": 1.2 }, svg);

    /* right: compression callout */
    const cx0 = 712;
    text(svg, cx0, 190, "64-step history budget (2 cameras)", { "font-size": 12.5, "font-weight": 600 });
    el("rect", { x: cx0, y: 202, width: 268, height: 18, rx: 4, fill: C.frozen }, svg);
    text(svg, cx0 + 8, 215, "full-frame patches", { "font-size": 11.5, fill: C.soft });
    text(svg, cx0 + 260, 215, "32,768", { "text-anchor": "end", "font-size": 11.5, "font-weight": 700 });
    el("rect", { x: cx0, y: 228, width: 4.2, height: 18, rx: 1.5, fill: C.delta }, svg);
    text(svg, cx0 + 12, 241, "CDM delta tokens", { "font-size": 11.5, fill: C.soft });
    text(svg, cx0 + 260, 241, "512", { "text-anchor": "end", "font-size": 11.5, "font-weight": 700, fill: C.deltaD });
    text(svg, cx0, 274, "64× compression", { "font-size": 22, "font-weight": 600, fill: C.deltaD, "font-family": SERIF });
    text(svg, cx0, 296, "", { "font-size": 11.5, fill: C.soft }).innerHTML =
      `Action expert accesses ${m("M", "t")} indirectly`;
    text(svg, cx0, 311, "", { "font-size": 11.5, fill: C.soft }).innerHTML = `via VLM KV states (direct path masked).`;
    text(svg, cx0, 340, "", { "font-size": 11.5, fill: C.soft }).innerHTML = `Objective: ${m("ℒ", "FM")} (+ auxiliary ${m("ℒ", "CE")})`;

    /* timeline loop */
    const T = 7600;
    let t0 = null, raf = null;
    function frame(ts) {
      if (t0 === null) t0 = ts;
      const t = (ts - t0) % T;
      const ph = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
      const h = ph(200, 2600), p = ph(2700, 3500), ins = ph(3550, 3900), kvp = ph(3950, 4300), den = ph(4300, 5600);
      past.forEach((g, i) => g.setAttribute("opacity", h * 10 > i ? 1 : .25));
      const nh = Math.round(h * 64);
      hT.forEach((r, i) => r.setAttribute("opacity", i < nh ? 1 : .12));
      hCount.textContent = `${nh} steps · 2 cams × 4 = ${nh * 8} tokens`;
      pres.setAttribute("opacity", p > 0 ? 1 : .35);
      const np = Math.round(p * 60);
      pT.forEach((r, i) => r.setAttribute("opacity", i < np ? 1 : .12));
      iT.forEach((r, i) => r.setAttribute("opacity", i < Math.round(ins * 7) ? 1 : .15));
      hUp.setAttribute("class", h > 0 && h < 1 ? "flow" : ""); pUp.setAttribute("class", p > 0 && p < 1 ? "flow" : "");
      iUp.setAttribute("class", ins > 0 && ins < 1 ? "flow" : "");
      kv.setAttribute("class", kvp > 0 && den < 1 ? "flow" : ""); kv.setAttribute("stroke-width", kvp > 0 && den < 1 ? 2.2 : 1.5);
      chips.forEach((c, i) => { const on = den * 12 > i; c.setAttribute("fill", on ? C.act : "#fff"); });
      const done = t > 5600;
      out.setAttribute("fill", done ? C.ink : "#fff"); outT.setAttribute("fill", done ? "#fff" : C.ink);
      raf = requestAnimationFrame(frame);
    }
    if (REDUCED) { frame(5800); cancelAnimationFrame(raf); raf = null; return; }
    whenVisible(root, () => { if (!raf) { t0 = null; raf = requestAnimationFrame(frame); } }, () => { if (raf) { cancelAnimationFrame(raf); raf = null; } });
  }

  /* =========================================================================
     5. POLICY ATTENTION MASK (Fig. 2, bottom right) - hover rows for meaning
     ========================================================================= */
  function initMask() {
    const root = document.getElementById("figMask");
    if (!root) return;
    const names = [m("δ", "k−3"), m("δ", "k−2"), m("δ", "k−1"), m("δ", "k"), "current", "instr.", "subgoal", "actions"];
    const N = 8, CS = 30, X0 = 96, Y0 = 86;
    const W = X0 + N * CS + 12, H = Y0 + N * CS + 10;
    const svg = svgRoot(root, W, H, "Policy attention mask; hover a row to see what it attends to.");
    const cell = (r, c) => {
      if (r < 4) return c < 4 && c <= r ? "h" : "0";
      if (r === 4 || r === 5) return c < 4 ? "h" : c === 4 ? "p" : c === 5 ? "i" : "0";
      if (r === 6) return c < 4 ? "h" : c === 4 ? "p" : c <= 6 ? "i" : "0";
      return c < 4 ? "x" : c === 4 ? "p" : c <= 6 ? "i" : "a";
    };
    const FILL = { h: C.delta, p: C.present, i: C.txt, a: C.act, "0": "#fff", x: "#fff" };
    const cells = [];
    for (let c = 0; c < N; c++) {
      const x = X0 + c * CS + CS / 2;
      text(svg, x, Y0 - 8, names[c], { "font-size": 11.5, fill: C.soft, transform: `rotate(-62 ${x} ${Y0 - 8})` });
    }
    for (let r = 0; r < N; r++) {
      text(svg, X0 - 8, Y0 + r * CS + CS / 2 + 4, names[r], { "text-anchor": "end", "font-size": 12, fill: C.soft });
      for (let c = 0; c < N; c++) {
        const k = cell(r, c);
        const rc = el("rect", { x: X0 + c * CS + 1, y: Y0 + r * CS + 1, width: CS - 2, height: CS - 2, rx: 2, fill: FILL[k], stroke: k === "0" || k === "x" ? C.line2 : "none" }, svg);
        cells.push({ r, c, rc });
      }
    }
    /* crossed-out block: actions do not attend to history */
    el("path", { d: `M ${X0 + 2} ${Y0 + 7 * CS + 2} L ${X0 + 4 * CS - 2} ${Y0 + 8 * CS - 2} M ${X0 + 4 * CS - 2} ${Y0 + 7 * CS + 2} L ${X0 + 2} ${Y0 + 8 * CS - 2}`, stroke: C.ink, "stroke-width": 1.1 }, svg);
    el("rect", { x: X0 + 1, y: Y0 + 7 * CS + 1, width: 4 * CS - 2, height: CS - 2, fill: "none", stroke: C.ink, "stroke-width": 1.2 }, svg);
    el("path", { d: `M ${X0 - 54} ${Y0 + 2} L ${X0 - 58} ${Y0 + 2} L ${X0 - 58} ${Y0 + 4 * CS - 2} L ${X0 - 54} ${Y0 + 4 * CS - 2}`, fill: "none", stroke: C.soft }, svg);
    text(svg, X0 - 64, Y0 + 2 * CS, "history", { "text-anchor": "middle", "font-size": 11, fill: C.soft, transform: `rotate(-90 ${X0 - 64} ${Y0 + 2 * CS})` });
    el("line", { x1: X0 + 4 * CS, x2: X0 + 4 * CS, y1: Y0 - 2, y2: Y0 + N * CS + 2, stroke: C.ink, "stroke-width": .8, "stroke-dasharray": "2 2" }, svg);
    el("line", { x1: X0 - 2, x2: X0 + N * CS + 2, y1: Y0 + 4 * CS, y2: Y0 + 4 * CS, stroke: C.ink, "stroke-width": .8, "stroke-dasharray": "2 2" }, svg);
    const hi = el("rect", { x: X0 - 3, y: Y0, width: N * CS + 6, height: CS, rx: 4, fill: "none", stroke: C.presentD, "stroke-width": 2.2 }, svg);

    const EXPL = [
      ["History block (oldest shown)", "Each delta block attends block-causally: only to itself and earlier transitions. Nothing in the past depends on the future."],
      ["History block", "Block-causal over earlier transitions, so a history token is identical whether the episode stops here or continues."],
      ["History block", "Block-causal over earlier transitions."],
      ["Newest history block", "The latest transition sees all retained earlier transitions, never the present view."],
      ["Present view", "The full-resolution current frames read the whole memory, the other present tokens and the instruction."],
      ["Instruction", "The instruction, like the present view, attends to all of the memory."],
      ["Subgoal text (optional)", "On LIBERO-Mem the VLM decodes progress text such as “2/3 bowl on plate” causally from the full prefix. It is predicted, never given."],
      ["Action tokens", "Actions do <em>not</em> attend to the memory directly (crossed block). History reaches them only through the VLM's KV states, keeping motor denoising grounded in the full-resolution present."]
    ];
    const ex = document.getElementById("figMaskExplain");
    let cur = 7, user = false, timer = null;
    function show(r) {
      cur = r;
      hi.setAttribute("y", Y0 + r * CS);
      cells.forEach(o => o.rc.setAttribute("opacity", o.r === r ? 1 : .38));
      if (ex) ex.innerHTML = `<b>${EXPL[r][0]}</b>${EXPL[r][1]}`;
    }
    for (let r = 0; r < N; r++) {
      const hit = el("rect", { x: 0, y: Y0 + r * CS, width: W, height: CS, fill: "transparent", class: "row-hit" }, svg);
      hit.addEventListener("mouseenter", () => { user = true; show(r); });
      hit.addEventListener("click", () => { user = true; show(r); });
    }
    svg.addEventListener("mouseleave", () => { user = false; });
    show(7);
    const order = [7, 0, 3, 4, 6, 7];
    let oi = 0;
    whenVisible(root, () => {
      if (timer || REDUCED) return;
      timer = setInterval(() => { if (user) return; oi = (oi + 1) % order.length; show(order[oi]); }, 3200);
    }, () => { if (timer) { clearInterval(timer); timer = null; } });
  }

  /* =========================================================================
     6. ATTENTION PROBE (supplementary): heatmap over the history + enrichment
     ========================================================================= */
  function initAttn() {
    const root = document.getElementById("figAttn");
    const A = window.CDM_DATA && window.CDM_DATA.attnProbe;
    if (!root || !A) return;
    const n = A.matrix.length, CS = 6.4, HX = 46, HY = 40, HW = n * CS;
    const W = 560, H = HY + HW + 52;
    const svg = svgRoot(root, W, H, "Heatmap of VLM attention over the history during one T5 demonstration, and attention enrichment by event type for CDM and pooled frames.");
    /* colour map of the paper figure: white, light orange, orange, dark brown over 0..4 x uniform */
    const stops = [[0, [255, 255, 255]], [4 / 3, [243, 201, 168]], [8 / 3, [224, 138, 74]], [4, [138, 61, 14]]];
    const col = v => {
      v = Math.max(0, Math.min(4, v));
      for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) {
        const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (v - a) / (b - a);
        return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * f)).join(",")})`;
      }
      return "rgb(138,61,14)";
    };
    text(svg, HX, 14, "(a) one held-out T5 episode", { "font-size": 12, "font-weight": 600 });
    el("rect", { x: HX, y: HY, width: HW, height: HW, fill: "#f2f0ed" }, svg);
    const rowsG = [];
    A.matrix.forEach((row, r) => {
      const g = el("g", { opacity: 0 }, svg);
      row.forEach((v, c) => { if (v !== null) el("rect", { x: HX + c * CS, y: HY + r * CS, width: CS + .3, height: CS + .3, fill: col(v) }, g); });
      rowsG.push(g);
    });
    A.putDown.forEach((c, i) => {
      el("path", { d: `M ${HX + c * CS + CS / 2 - 4} ${HY - 9} L ${HX + c * CS + CS / 2 + 4} ${HY - 9} L ${HX + c * CS + CS / 2} ${HY - 3} Z`, fill: C.presentD }, svg);
    });
    text(svg, HX + A.putDown[0] * CS - 6, HY - 13, "bowl put down", { "font-size": 10.5, fill: C.presentD, "text-anchor": "end" });
    [0, 10, 20, 30].forEach(c => text(svg, HX + c * CS + CS / 2, HY + HW + 14, String(c * 10), { "text-anchor": "middle", "font-size": 10.5, fill: C.soft }));
    text(svg, HX + HW / 2, HY + HW + 30, "history frame (control step)", { "text-anchor": "middle", "font-size": 11, fill: C.soft });
    [10, 20, 30].forEach(r => text(svg, HX - 5, HY + r * CS + CS / 2 + 4, String(A.steps[r]), { "text-anchor": "end", "font-size": 10.5, fill: C.soft }));
    text(svg, 10, HY + HW / 2, "query step t", { "text-anchor": "middle", "font-size": 11, fill: C.soft, transform: `rotate(-90 10 ${HY + HW / 2})` });
    /* colour bar */
    const CBX = HX + HW + 8, defs = el("defs", null, svg);
    const lg = el("linearGradient", { id: "attnGrad", x1: 0, y1: 1, x2: 0, y2: 0 }, defs);
    stops.forEach(([v, c]) => el("stop", { offset: v / 4, "stop-color": `rgb(${c.join(",")})` }, lg));
    el("rect", { x: CBX, y: HY, width: 8, height: HW, fill: "url(#attnGrad)", stroke: C.line2, "stroke-width": .6 }, svg);
    ["0", "1", "2", "3", "≥4"].forEach((t, i) => text(svg, CBX + 11, HY + HW - i * HW / 4 + 4, t, { "font-size": 10, fill: C.soft }));
    text(svg, CBX + 4, HY + HW + 14, "× unif.", { "text-anchor": "middle", "font-size": 10, fill: C.soft });

    /* (b) enrichment by event, counting tasks T3-T6 */
    const BX = 352, BW = 196, BY = HY, BH = HW, yMax = 2;
    const yb = v => BY + BH - v / yMax * BH;
    text(svg, BX - 22, 14, "(b) enrichment by event, T3–T6", { "font-size": 12, "font-weight": 600 });
    [0, .5, 1, 1.5, 2].forEach(v => {
      el("line", { x1: BX, x2: BX + BW, y1: yb(v), y2: yb(v), stroke: C.line }, svg);
      text(svg, BX - 6, yb(v) + 4, v.toFixed(1), { "text-anchor": "end", "font-size": 10.5, fill: C.soft });
    });
    el("line", { x1: BX, x2: BX + BW, y1: yb(1), y2: yb(1), stroke: C.ink, "stroke-dasharray": "2 3", "stroke-width": .9 }, svg);
    const cats = [["release", "put down"], ["grasp", "grasp"], ["carry", "carry"], ["other", "other"]];
    const gw = BW / cats.length, bw = gw * .34;
    const bars = [];
    cats.forEach(([key, lab], i) => {
      const gx = BX + i * gw;
      [["pool", "#b5b1aa"], ["cdm", C.delta]].forEach(([m2, c], j) => {
        const v = A.enrich[m2][key], x = gx + gw / 2 - bw + j * bw;
        const r = el("rect", { x: x + .5, y: yb(v), width: bw - 1, height: yb(0) - yb(v), fill: c, rx: 1.5 }, svg);
        Object.assign(r.style, { transformBox: "fill-box", transformOrigin: "50% 100%", transform: "scaleY(0)", transition: "transform .9s cubic-bezier(.2,.7,.2,1)" });
        bars.push([r, v]);
        const t = text(svg, x + bw / 2, yb(v) - 4, v.toFixed(2), { "text-anchor": "middle", "font-size": 9.5, fill: j ? C.deltaD : C.soft, "font-weight": j && key === "release" ? 700 : 400, opacity: 0 });
        bars.push([t, null]);
      });
      text(svg, gx + gw / 2, BY + BH + 14, lab, { "text-anchor": "middle", "font-size": 10.5, fill: key === "release" ? C.presentD : C.soft, "font-weight": key === "release" ? 600 : 400 });
    });
    el("line", { x1: BX, x2: BX + BW, y1: yb(0), y2: yb(0), stroke: C.soft }, svg);
    el("rect", { x: BX + BW - 96, y: BY + 4, width: 10, height: 10, fill: "#b5b1aa", rx: 2 }, svg);
    text(svg, BX + BW - 82, BY + 13, "pooled frames", { "font-size": 10.5, fill: C.soft });
    el("rect", { x: BX + BW - 96, y: BY + 20, width: 10, height: 10, fill: C.delta, rx: 2 }, svg);
    text(svg, BX + BW - 82, BY + 29, "CDM (ours)", { "font-size": 10.5, fill: C.soft });

    let done = false;
    function play() {
      if (done) return; done = true;
      if (REDUCED) { rowsG.forEach(g => g.setAttribute("opacity", 1)); finishBars(); return; }
      rowsG.forEach((g, i) => setTimeout(() => g.setAttribute("opacity", 1), 70 * i));
      setTimeout(finishBars, 70 * rowsG.length * 0.5);
    }
    function finishBars() {
      bars.forEach(([r, v]) => {
        if (v === null) { r.style.transition = "opacity .5s .7s"; r.setAttribute("opacity", 1); return; }
        requestAnimationFrame(() => { r.style.transform = "scaleY(1)"; });
      });
    }
    whenVisible(root, play);
    const cap = document.createElement("p");
    cap.className = "note";
    cap.innerHTML = "Masking the four most-attended history frames lowers CDM's progress readout by 6.4 points, versus 2.8 for random and 1.6 for least-attended frames (supplementary).";
    root.appendChild(cap);
  }

  document.addEventListener("DOMContentLoaded", () => {
    [initTeaser, initStage1, initStream, initPolicy, initMask, initAttn].forEach(f => {
      try { f(); } catch (e) { console.error(e); }
    });
  });
})();
