/* ============================================================================
   Causal Delta Memory (CDM) - page controller
   nav / progress / reveal, lightbox, lazy animated-WebP players,
   real-robot switcher, LIBERO-Mem table + explorer, RoboMME gallery,
   LIBERO-Long bars, ablation table <-> MSE chart, horizon chart, BibTeX copy.
   ============================================================================ */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const D = window.CDM_DATA;
  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>'
  };

  /* ---------------- nav, progress, reveal ---------------- */
  const bar = $(".progress__bar"), nav = $(".nav");
  const links = $$("[data-nav]");
  const secs = links.map(a => $(a.getAttribute("href"))).filter(Boolean);
  function onScroll() {
    const st = window.scrollY, dh = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${dh > 0 ? Math.min(1, st / dh) : 0})`;
    if (nav) nav.classList.toggle("nav--scrolled", st > 12);
    let act = null;
    secs.forEach(s => { if (s.getBoundingClientRect().top <= 140) act = s; });
    links.forEach(a => a.classList.toggle("is-active", !!act && a.getAttribute("href") === "#" + act.id));
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const burger = $(".nav__burger");
  if (burger) {
    burger.addEventListener("click", () => document.body.classList.toggle("nav-open"));
    links.forEach(a => a.addEventListener("click", () => document.body.classList.remove("nav-open")));
  }
  const rev = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    rev.forEach(r => io.observe(r));
  } else rev.forEach(r => r.classList.add("is-visible"));

  /* ---------------- lightbox (images and videos) ---------------- */
  const lb = $("#lightbox"), lbImg = $("#lightboxImg"), lbVid = $("#lightboxVid"), lbCap = $("#lightboxCap");
  function openLB(src, cap, speed) {
    const isVid = /\.mp4($|[?#])/.test(src);
    lbImg.style.display = isVid ? "none" : ""; lbVid.style.display = isVid ? "" : "none";
    if (isVid) {
      lbVid.src = src; lbVid.defaultPlaybackRate = lbVid.playbackRate = speed || 1;
      lbVid.addEventListener("loadedmetadata", () => { lbVid.playbackRate = speed || 1; }, { once: true });
      const pr = lbVid.play(); if (pr && pr.catch) pr.catch(() => {});
    } else lbImg.src = src;
    lbCap.textContent = cap || ""; lb.classList.add("is-open"); document.body.style.overflow = "hidden";
  }
  function closeLB() { lb.classList.remove("is-open"); lbImg.src = ""; lbVid.pause(); lbVid.removeAttribute("src"); lbVid.load(); document.body.style.overflow = ""; }
  lb.addEventListener("click", e => { if (e.target !== lbImg && e.target !== lbVid) closeLB(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && lb.classList.contains("is-open")) closeLB(); });
  document.addEventListener("click", e => {
    const z = e.target.closest("img[data-zoom]");
    if (z) openLB(z.dataset.full || z.currentSrc || z.src, z.dataset.caption || z.alt);
  });

  /* ---------------- video player: 3x by default (1x / 2x / 3x), speed toggle bottom-left ---------------- */
  const SPEEDS = [1, 2, 3];
  const vis = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    const p = e.target, v = p._vid;
    if (e.isIntersecting) {
      if (!v.getAttribute("src")) { v.src = p.dataset.src; v.load(); }
      if (!p._userPaused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
    } else v.pause();
  }), { threshold: 0.35 }) : null;
  function player({ anim, poster, alt, badge, badgeKind, badgeR, caption }) {
    const p = document.createElement("div");
    p.className = "player";
    p.dataset.src = anim;
    p.innerHTML = `<video muted loop playsinline preload="none" poster="${poster}" aria-label="${alt || ""}"></video>` +
      (badge ? `<span class="player__badge ${badgeKind ? "player__badge--" + badgeKind : ""}">${badge}</span>` : "") +
      (badgeR ? `<span class="player__badge player__badge--r">${badgeR}</span>` : "") +
      `<button type="button" class="speed-btn" data-a="speed" title="Playback speed (click to switch 1× / 2× / 3×)">3×</button>` +
      `<div class="player__btns"><button type="button" data-a="toggle" title="Pause">${ICON.pause}</button><button type="button" data-a="restart" title="Restart">${ICON.restart}</button><button type="button" data-a="zoom" title="Enlarge">${ICON.zoom}</button></div>`;
    const v = p.querySelector("video"); p._vid = v; p._speed = 3;
    const setRate = () => { v.defaultPlaybackRate = p._speed; v.playbackRate = p._speed; };
    v.addEventListener("loadedmetadata", setRate);
    const sb = p.querySelector("[data-a=speed]");
    sb.addEventListener("click", () => {
      p._speed = SPEEDS[(SPEEDS.indexOf(p._speed) + 1) % SPEEDS.length];
      sb.textContent = p._speed + "×"; setRate();
    });
    const tb = p.querySelector("[data-a=toggle]");
    const syncT = () => { tb.innerHTML = v.paused ? ICON.play : ICON.pause; tb.title = v.paused ? "Play" : "Pause"; p.classList.toggle("is-paused", v.paused); };
    v.addEventListener("play", syncT); v.addEventListener("pause", syncT);
    tb.addEventListener("click", () => {
      if (!v.getAttribute("src")) { v.src = anim; v.load(); }
      if (v.paused) { p._userPaused = false; v.play(); } else { p._userPaused = true; v.pause(); }
    });
    p.querySelector("[data-a=restart]").addEventListener("click", () => {
      if (!v.getAttribute("src")) { v.src = anim; v.load(); }
      p._userPaused = false; v.currentTime = 0; v.play();
    });
    p.querySelector("[data-a=zoom]").addEventListener("click", () => { v.pause(); openLB(anim, caption || alt, p._speed); });
    if (vis) vis.observe(p); else { v.src = anim; v.autoplay = true; }
    return p;
  }
  /* static players declared in HTML */
  $$("[data-player]").forEach(h => h.replaceWith(player({ anim: h.dataset.anim, poster: h.dataset.poster, alt: h.dataset.alt, badge: h.dataset.badge, badgeR: h.dataset.badgeR, caption: h.dataset.caption })));

  /* ---------------- real robot ---------------- */
  (function () {
    const R = D.realRobot, tabs = $("#rrTabs"), stage = $("#rrStage"), info = $("#rrInfo");
    if (!tabs) return;
    function show(i) {
      const t = R.tasks[i];
      $$(".pill", tabs).forEach((b, j) => b.classList.toggle("is-active", j === i));
      stage.innerHTML = "";
      stage.appendChild(player({
        anim: `static/media/real/${t.id}.mp4`, poster: `static/media/real/${t.id}_poster.webp`,
        alt: `${t.name}: CDM rollout on the Unitree G1D`, badge: `CDM · ${t.name}`,
        caption: `${t.name}: ${t.instruction}`
      }));
      info.innerHTML = `<p class="rr__instr">“${t.instruction}”</p>
        <p class="rr__need"><span class="probe">${t.probe}</span>${t.need}</p>
        <div class="kpis">
          <div class="kpi"><b style="color:#b4602a">${t.cdm}%</b><span>CDM (Ours)</span></div>
          <div class="kpi"><b>${t.pi05}%</b><span>π<sub>0.5</sub> (no memory)</span></div>
          <div class="kpi"><b>${t.memvla}%</b><span>MemoryVLA</span></div>
        </div>`;
    }
    R.tasks.forEach((t, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "pill"; b.textContent = t.name;
      b.addEventListener("click", () => show(i)); tabs.appendChild(b);
    });
    show(0);
    const cats = R.tasks.map(t => t.name).concat(["Average"]);
    CDMCharts.bars($("#chartReal"), {
      label: "Real-world complete-task success rates", fit: true, aspect: 0.74, minH: 260, maxH: 330, yMax: 100, yLabel: "Success rate (%)",
      cats, sepBefore: 5, boldCat: 5, values: "ours", unit: "%",
      margin: { b: 48 },
      series: R.methods.map(mm => ({ name: mm.name, color: mm.color, stroke: mm.stroke, ours: mm.key === "cdm", v: R.tasks.map(t => t[mm.key]).concat([R.avg[mm.key]]) }))
    });
    /* wrap long category labels */
    $$("#chartReal svg > text").forEach(t => {
      const w = t.textContent.split(" ");
      if (w.length < 2) return;
      const x = t.getAttribute("x");
      t.textContent = "";
      w.forEach((s, i) => { const ts = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); ts.setAttribute("x", x); ts.setAttribute("dy", i ? "1.15em" : "0"); ts.textContent = s; t.appendChild(ts); });
    });
  })();

  /* ---------------- LIBERO-Mem table + explorer ---------------- */
  (function () {
    const host = $("#lmTable");
    if (!host) return;
    const rows = D.liberoMemTable;
    const best = Array.from({ length: 10 }, (_, j) => Math.max(...rows.map(r => r.v[j])));
    const f = v => (Number.isInteger(v) ? v : v.toFixed(1));
    host.innerHTML = `<table class="dtable"><thead>
      <tr><th></th><th colspan="2" class="grp">State</th><th colspan="4" class="grp">Count</th><th colspan="2" class="grp">Order</th><th colspan="2" class="grp">Identity</th><th class="grp"></th></tr>
      <tr><th>Method</th>${Array.from({ length: 10 }, (_, j) => `<th class="${[0, 2, 6, 8].includes(j) ? "grp" : ""}">T${j + 1}</th>`).join("")}<th class="grp">Avg.</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="${r.ours ? "ours" : ""}"><td>${r.m}</td>${r.v.map((v, j) => `<td class="${[0, 2, 6, 8].includes(j) ? "grp " : ""}${v === best[j] ? "best" : ""}">${f(v)}</td>`).join("")}<td class="grp ${r.ours ? "best" : ""}">${r.avg.toFixed(1)}</td></tr>`).join("")}
      </tbody></table>`;

    const tabs = $("#lmTabs"), panel = $("#lmPanel");
    const groups = ["State", "Count", "Order", "Identity"];
    groups.forEach(gname => {
      const g = document.createElement("span"); g.className = "pill-group";
      g.innerHTML = `<span class="pill-group__lab">${gname}</span>`;
      D.liberoMem.forEach((t, i) => {
        if (t.group !== gname) return;
        const b = document.createElement("button"); b.type = "button"; b.className = "pill"; b.dataset.i = i; b.textContent = t.id;
        b.addEventListener("click", () => show(i)); g.appendChild(b);
      });
      tabs.appendChild(g);
    });
    function show(i) {
      const t = D.liberoMem[i];
      $$(".pill", tabs).forEach(b => b.classList.toggle("is-active", +b.dataset.i === i));
      const prior = rows.filter(r => !r.ours);
      const top = prior.reduce((a, r) => (r.v[i] > a.v[i] ? r : a), prior[0]);
      const ours = rows.find(r => r.ours).v[i];
      panel.innerHTML = `<div class="lm">
        <div>
          <span class="probe">${t.group}</span>
          <h4>${t.id} · ${t.name}</h4>
          <p>${t.task}</p>
          <p class="remember"><b>Memory requirement.</b> ${t.remember}</p>
          <div class="lm__score"><div class="is-ours"><b>${f(ours)}%</b>CDM (Ours)</div><div><b>${f(top.v[i])}%</b>Best prior (${top.m})</div></div>
        </div>
        <div class="lm__vids">
          <figure style="margin:0" id="lmOk"><figcaption>CDM closed-loop rollout · agent + wrist views</figcaption></figure>
          <figure style="margin:0" id="lmFail"><figcaption>Characteristic failure mode under strict evaluation</figcaption></figure>
        </div></div>`;
      $("#lmOk").prepend(player({ anim: `static/media/liberomem/${t.code}_ok.mp4`, poster: `static/media/liberomem/${t.code}_ok_poster.webp`, alt: `${t.id} CDM rollout`, badge: "Success", badgeKind: "ok", caption: `${t.id} (${t.name}): successful CDM rollout` }));
      $("#lmFail").prepend(player({ anim: `static/media/liberomem/${t.code}_fail.mp4`, poster: `static/media/liberomem/${t.code}_fail_poster.webp`, alt: `${t.id} failure mode`, badge: "Failure mode", badgeKind: "fail", caption: `${t.id} (${t.name}): characteristic non-Markovian failure mode` }));
    }
    show(6);
    addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const r = panel.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0 || /input|textarea/i.test(document.activeElement.tagName)) return;
      const cur = $$(".pill", tabs).findIndex(b => b.classList.contains("is-active"));
      const order = $$(".pill", tabs).map(b => +b.dataset.i);
      const nx = (cur + (e.key === "ArrowRight" ? 1 : -1) + order.length) % order.length;
      show(order[nx]);
    });
  })();

  /* ---------------- RoboMME ---------------- */
  (function () {
    const host = $("#chartRoboMME");
    if (!host) return;
    const S = D.robommeSuites;
    CDMCharts.bars(host, {
      label: "RoboMME suite-level success rates", fit: true, aspect: 0.4, minH: 280, maxH: 340, yMax: 100, yLabel: "Success rate (%)", cats: S.suites, sepBefore: 4, boldCat: 4,
      values: "ours", unit: "%", groupPad: .12,
      series: S.series.map(s => Object.assign({ ours: /CDM/.test(s.name) }, s))
    });
    const gal = $("#rmGallery"), pills = $("#rmPills");
    D.robomme.forEach(c => {
      const card = document.createElement("div"); card.className = "clip"; card.dataset.suite = c.suite;
      card.appendChild(player({ anim: `static/media/robomme/${c.id}.mp4`, poster: `static/media/robomme/${c.id}_poster.webp`, alt: `${c.name} rollout`, badge: c.name, caption: `RoboMME ${c.name}: ${c.desc}` }));
      const better = c.cdm > c.oracle;
      card.insertAdjacentHTML("beforeend", `<div class="clip__body"><div class="clip__name">${c.name}<span class="clip__suite">${c.suite}</span></div>
        <p class="clip__desc">${c.desc}</p>
        <div class="clip__nums"><span>CDM <b>${c.cdm.toFixed(1)}%</b></span><span>Oracle subgoals ${c.oracle.toFixed(1)}%${better ? " ▲" : ""}</span></div></div>`);
      gal.appendChild(card);
    });
    ["All", "Counting", "Permanence", "Reference", "Imitation"].forEach((s, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "pill" + (i ? "" : " is-active"); b.textContent = s;
      b.addEventListener("click", () => {
        $$(".pill", pills).forEach(x => x.classList.toggle("is-active", x === b));
        $$(".clip", gal).forEach(c => c.classList.toggle("is-hidden", s !== "All" && c.dataset.suite !== s));
      });
      pills.appendChild(b);
    });
  })();

  /* ---------------- LIBERO-Long ---------------- */
  (function () {
    const host = $("#llBars");
    if (!host) return;
    const lo = 50, hi = 100;
    host.innerHTML = D.liberoLong.map(r => `<div class="hbar ${r.ours ? "is-ours" : ""}"><span class="hbar__m">${r.m}</span>
      <span class="hbar__t"><i style="--w:${((r.v - lo) / (hi - lo) * 100).toFixed(1)}%"></i></span><span class="hbar__v">${r.v.toFixed(1)}</span></div>`).join("");
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { host.classList.add("is-in"); io.disconnect(); } }), { threshold: .3 });
    io.observe(host);
  })();

  /* ---------------- ablation table + reconstruction MSE ---------------- */
  (function () {
    const host = $("#ladderTable");
    if (!host) return;
    const COL = { pool: ["#a8a49c", "6 4"], pair: ["#4f9a5e", "8 3 2 3"], single: ["#4c7cc4", null], cdm: ["#e08a4a", null] };
    host.innerHTML = `<table class="dtable"><thead>
      <tr><th></th><th colspan="2" class="grp">Tokenization &amp; Streaming</th><th colspan="2" class="grp">Recon. MSE ↓</th><th colspan="2" class="grp">Success (%) ↑</th><th class="grp"></th></tr>
      <tr><th>History Representation</th><th class="grp">Encoder Context</th><th>Reference Frame</th><th class="grp">1–32</th><th>33–67</th><th class="grp">All</th><th>T7–T8</th><th class="grp">Latency (ms) ↓</th></tr></thead><tbody>
      ${D.ladder.map(r => `<tr data-key="${r.key}" class="${r.ours ? "ours" : ""}"><td><span class="sw" style="background:${COL[r.key][0]}"></span>${r.name}</td><td class="grp">${r.ctx}</td><td>${r.ref}</td>
        <td class="grp ${r.mseIn === 0.17 ? "best" : ""}">${r.mseIn.toFixed(2)}</td><td class="${r.ours ? "best" : ""}">${r.mseOut.toFixed(2)}</td>
        <td class="grp ${r.ours ? "best" : ""}">${r.all.toFixed(1)}</td><td class="${r.ours ? "best" : ""}">${r.order.toFixed(1)}</td><td class="grp">${r.ms.toFixed(2)}</td></tr>`).join("")}
      </tbody></table>`;
    const M = D.reconMSE;
    const fmt3 = v => v.toFixed(3);
    const SETS = {
      tok: {
        yMax: 1.2, yTicks: [0, .3, .6, .9, 1.2], vlines: [{ x: 32, label: "pre-training horizon (k = 32)" }],
        notes: [{ x: 44, y: 1.07, text: "Pairwise diverges to 4.21 at k = 67", color: "#4f9a5e" }],
        series: [
          { key: "pool", name: "Spatial frame pooling", color: COL.pool[0], dash: COL.pool[1], v: M.pool },
          { key: "pair", name: "Pairwise deltas", color: COL.pair[0], dash: COL.pair[1], v: M.pair },
          { key: "single", name: "Single-anchor stream", color: COL.single[0], v: M.single },
          { key: "cdm", name: "CDM (Ours)", color: COL.cdm[0], v: M.cdm, width: 2.6 }
        ]
      },
      re: {
        yMax: .8, yTicks: [0, .2, .4, .6, .8], vlines: [{ x: 32, label: "re-anchor (R = 32)" }, { x: 64, label: "" }],
        notes: [],
        series: [
          { key: "windowed", name: "Windowed, no re-anchoring", color: "#4c7cc4", dash: "7 4", v: M.windowed },
          { key: "oracle", name: "Oracle re-anchoring (ground-truth x_a)", color: "#4f9a5e", dash: "2 3", v: M.oracle },
          { key: "cdm", name: "Closed-loop re-anchoring on x̂_a (CDM, Ours)", color: COL.cdm[0], v: M.cdm, width: 2.6 }
        ]
      }
    };
    /* both panels are shown side by side; table rows highlight panel (a) */
    function draw(set, el) {
      const st = SETS[set];
      return CDMCharts.lines(el, {
        label: "Closed-loop SigLIP feature reconstruction MSE", fit: true, aspect: 0.7, minH: 300, maxH: 400,
        n: 68, xMin: 1, xMax: 67, yMax: st.yMax, yTicks: st.yTicks,
        yFmt: v => v.toFixed(1), xTicks: [[1, "1"], [16, "16"], [32, "32"], [48, "48"], [67, "67"]],
        xLabel: "History step k (stride S = 10)", yLabel: "Closed-loop SigLIP MSE", vlines: st.vlines, notes: st.notes,
        series: st.series.map(x => Object.assign({}, x)), vFmt: fmt3, xName: i => `Step k = ${i}`
      });
    }
    const chart = draw("tok", $("#chartMSE"));
    if ($("#chartMSE2")) draw("re", $("#chartMSE2"));
    $$("tr[data-key]", host).forEach(r => {
      r.addEventListener("mouseenter", () => chart.highlight(r.dataset.key));
      r.addEventListener("mouseleave", () => { const sel = $("tr.is-sel", host); chart.highlight(sel ? sel.dataset.key : null); });
      r.addEventListener("click", () => {
        const on = !r.classList.contains("is-sel");
        $$("tr[data-key]", host).forEach(x => x.classList.toggle("is-sel", on && x === r));
        chart.highlight(on ? r.dataset.key : null);
      });
    });
  })();

  /* ---------------- test-time history horizon ---------------- */
  (function () {
    const host = $("#chartHorizon");
    if (!host) return;
    const H = D.horizon;
    CDMCharts.lines(host, {
      label: "Order-tracking success vs. retained history", fit: true, aspect: 0.62, minH: 280, maxH: 360, n: 6, xMin: 0, xMax: 5, yMax: 100, yTicks: [0, 25, 50, 75, 100],
      xTicks: H.labels.map((l, i) => [i, l]), xLabel: "Retained test-time history steps H (stride S = 10)", yLabel: "Success rate (%)",
      series: [
        { key: "t7", name: "T7 · Swap Two Bowls", color: "#e08a4a", v: H.t7, markers: true, width: 2.4 },
        { key: "t8", name: "T8 · Rotate Three Bowls", color: "#b4602a", dash: "6 4", v: H.t8, markers: true, width: 2.4 }
      ],
      vFmt: v => v + "%", xName: i => `H = ${H.labels[i]}`
    });
  })();

  /* ---------------- BibTeX copy ---------------- */
  const cp = $("#bibCopy");
  if (cp) cp.addEventListener("click", () => {
    const txt = $("#bibText").innerText;
    const done = () => { cp.textContent = "Copied"; setTimeout(() => (cp.textContent = "Copy"), 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => {});
    else { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) {} ta.remove(); }
  });
  /* "coming soon" buttons */
  $$("[aria-disabled=true]").forEach(a => a.addEventListener("click", e => e.preventDefault()));
})();
