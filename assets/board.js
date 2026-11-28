(() => {
  const svg = document.getElementById("board");
  if (!svg) return;

  const NS = "http://www.w3.org/2000/svg";
  const N = 19;
  const R = 0.47;
  const card = svg.closest(".board-card");
  const callout = document.getElementById("callout");
  const counter = document.getElementById("counter");
  const replayBtn = document.getElementById("replay");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // An illustrative opening, not a real game record. Move 37 is a fifth-line
  // shoulder hit on white's fourth-line stone at (15, 9).
  const OPENING = [
    [15, 3], [3, 3], [16, 15], [3, 15], [5, 2], [2, 5], [9, 2], [15, 9],
    [16, 11], [13, 15], [15, 13], [9, 16], [13, 2], [12, 4], [14, 5], [10, 4],
    [16, 7], [6, 15], [2, 9], [3, 11], [5, 9], [4, 7], [14, 11], [11, 16],
    [16, 17], [14, 17], [15, 16], [8, 13], [6, 11], [11, 11], [10, 13], [12, 13],
    [9, 9], [12, 8], [7, 6], [11, 6]
  ];
  const MOVE_37 = [14, 8];

  const el = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  };

  svg.setAttribute("viewBox", "-0.9 -0.9 19.8 19.8");

  const defs = el("defs", {}, svg);
  const black = el("radialGradient", { id: "g-black", cx: "35%", cy: "30%", r: "75%" }, defs);
  el("stop", { offset: "0%", "stop-color": "#7b818c" }, black);
  el("stop", { offset: "38%", "stop-color": "#23262c" }, black);
  el("stop", { offset: "100%", "stop-color": "#020203" }, black);
  const surface = el("radialGradient", { id: "g-board", cx: "70%", cy: "20%", r: "95%" }, defs);
  el("stop", { offset: "0%", "stop-color": "#323944" }, surface);
  el("stop", { offset: "100%", "stop-color": "#1a1e24" }, surface);
  const white = el("radialGradient", { id: "g-white", cx: "35%", cy: "30%", r: "80%" }, defs);
  el("stop", { offset: "0%", "stop-color": "#ffffff" }, white);
  el("stop", { offset: "70%", "stop-color": "#e4e2da" }, white);
  el("stop", { offset: "100%", "stop-color": "#b9b6ab" }, white);
  const glow = el("filter", { id: "glow", x: "-100%", y: "-100%", width: "300%", height: "300%" }, defs);
  el("feGaussianBlur", { stdDeviation: "0.35", result: "b" }, glow);
  const merge = el("feMerge", {}, glow);
  el("feMergeNode", { in: "b" }, merge);
  el("feMergeNode", { in: "SourceGraphic" }, merge);

  el("rect", { x: -0.9, y: -0.9, width: 19.8, height: 19.8, rx: 0.5, fill: "url(#g-board)" }, svg);
  const grid = el("g", { class: "grid" }, svg);
  for (let i = 0; i < N; i++) {
    const edge = i === 0 || i === N - 1 ? "edge" : "";
    el("line", { x1: 0, y1: i, x2: N - 1, y2: i, class: edge }, grid);
    el("line", { x1: i, y1: 0, x2: i, y2: N - 1, class: edge }, grid);
  }
  for (const x of [3, 9, 15]) for (const y of [3, 9, 15]) el("circle", { cx: x, cy: y, r: 0.11, class: "hoshi" }, grid);

  const stonesLayer = el("g", {}, svg);
  const fxLayer = el("g", {}, svg);
  const ghost = el("circle", { r: R, class: "ghost", fill: "url(#g-black)" }, svg);

  let occupied = new Set();
  let moveNo = 0;
  let playing = false;
  let timers = [];
  let marker37 = null;

  const key = (x, y) => x + "," + y;

  function placeStone(x, y, opts = {}) {
    moveNo += 1;
    const isBlack = moveNo % 2 === 1;
    occupied.add(key(x, y));
    const g = el("g", { class: "stone" + (opts.animate ? " enter" : "") }, stonesLayer);
    el("circle", { cx: x + 0.04, cy: y + 0.07, r: R, fill: "rgba(0,0,0,0.55)" }, g);
    el("circle", {
      cx: x, cy: y, r: R,
      fill: isBlack ? "url(#g-black)" : "url(#g-white)",
      stroke: isBlack ? "rgba(255,255,255,0.32)" : "rgba(0,0,0,0.25)",
      "stroke-width": 0.03,
      filter: opts.special ? "url(#glow)" : null
    }, g);
    const t = el("text", { x, y: y + 0.01, class: "num", fill: isBlack ? "rgba(255,255,255,0.72)" : "rgba(0,0,0,0.62)" }, g);
    t.textContent = moveNo;
    if (opts.special) {
      t.setAttribute("fill", "#5ef0b0");
      t.setAttribute("font-weight", "700");
    }
    updateCounter();
    return g;
  }

  function ring(x, y, cls) {
    const c = el("circle", { cx: x, cy: y, r: R + 0.04, class: "ring " + cls }, fxLayer);
    if (cls === "flash") setTimeout(() => c.remove(), 1200);
    return c;
  }

  function updateCounter() {
    const next = moveNo + 1;
    const who = next % 2 === 1 ? "black" : "white";
    if (playing) counter.innerHTML = "Move <b>" + String(moveNo).padStart(3, "0") + "</b>";
    else counter.innerHTML = "Move <b>" + String(next).padStart(3, "0") + "</b> &middot; your move (" + who + ")";
    ghost.setAttribute("fill", who === "black" ? "url(#g-black)" : "url(#g-white)");
  }

  function positionCallout(x, y) {
    if (!callout) return;
    const box = svg.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const scale = box.width / 19.8;
    const px = box.left - cardBox.left + (x + 0.9) * scale;
    const py = box.top - cardBox.top + (y + 0.9) * scale - R * scale;
    callout.style.left = px + "px";
    callout.style.top = py + "px";
    const half = callout.offsetWidth / 2;
    const overflowRight = Math.max(0, px + half - (cardBox.width - 8));
    const overflowLeft = Math.max(0, half - px - 8);
    const shift = overflowLeft - overflowRight;
    callout.style.setProperty("--shift", shift + "px");
  }

  function showCallout() {
    positionCallout(MOVE_37[0], MOVE_37[1]);
    callout.classList.add("on");
  }

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    stonesLayer.replaceChildren();
    fxLayer.replaceChildren();
    occupied = new Set();
    moveNo = 0;
    marker37 = null;
    if (callout) callout.classList.remove("on");
  }

  function finish37(animate) {
    placeStone(MOVE_37[0], MOVE_37[1], { animate, special: true });
    marker37 = ring(MOVE_37[0], MOVE_37[1], "pulse");
    playing = false;
    updateCounter();
    showCallout();
  }

  function play() {
    reset();
    if (reduceMotion) {
      OPENING.forEach(([x, y]) => placeStone(x, y));
      finish37(false);
      return;
    }
    playing = true;
    updateCounter();
    let t = 350;
    OPENING.forEach(([x, y]) => {
      timers.push(setTimeout(() => placeStone(x, y, { animate: true }), t));
      t += 95;
    });
    timers.push(setTimeout(() => finish37(true), t + 650));
  }

  function pointToCell(evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    return [x, y];
  }

  svg.addEventListener("pointermove", (evt) => {
    if (playing || evt.pointerType === "touch") return;
    const cell = pointToCell(evt);
    if (!cell || occupied.has(key(cell[0], cell[1]))) {
      ghost.classList.remove("on");
      return;
    }
    ghost.setAttribute("cx", cell[0]);
    ghost.setAttribute("cy", cell[1]);
    ghost.classList.add("on");
  });
  svg.addEventListener("pointerleave", () => ghost.classList.remove("on"));

  svg.addEventListener("click", (evt) => {
    if (playing) return;
    const cell = pointToCell(evt);
    if (!cell || occupied.has(key(cell[0], cell[1]))) return;
    ghost.classList.remove("on");
    placeStone(cell[0], cell[1], { animate: !reduceMotion });
    if (!reduceMotion) ring(cell[0], cell[1], "flash");
    if (callout) callout.classList.remove("on");
    if (marker37) marker37.classList.remove("pulse");
  });

  replayBtn.addEventListener("click", play);
  window.addEventListener("resize", () => {
    if (callout && callout.classList.contains("on")) positionCallout(MOVE_37[0], MOVE_37[1]);
  });

  play();
})();

(() => {
  document.documentElement.classList.remove("no-js");
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((n) => n.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((n) => io.observe(n));

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
