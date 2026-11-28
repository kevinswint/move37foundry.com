(() => {
  document.documentElement.classList.remove("no-js");

  const svg = document.getElementById("goban");
  const field = document.querySelector(".field");
  const caption = document.getElementById("caption");
  const whisper = document.getElementById("whisper");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const N = 19;
  const R = 0.46;
  const M37 = [14, 8];

  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  svg.setAttribute("viewBox", "-1 -1 20 20");
  const defs = el("defs", {}, svg);
  const gb = el("radialGradient", { id: "sb", cx: "34%", cy: "28%", r: "78%" }, defs);
  el("stop", { offset: "0", "stop-color": "#6a6a68" }, gb);
  el("stop", { offset: ".42", "stop-color": "#1d1d1c" }, gb);
  el("stop", { offset: "1", "stop-color": "#030303" }, gb);
  const gw = el("radialGradient", { id: "sw", cx: "34%", cy: "28%", r: "80%" }, defs);
  el("stop", { offset: "0", "stop-color": "#ffffff" }, gw);
  el("stop", { offset: ".7", "stop-color": "#ebe8e1" }, gw);
  el("stop", { offset: "1", "stop-color": "#c2beb4" }, gw);
  const blur = el("filter", { id: "sh", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
  el("feGaussianBlur", { stdDeviation: "0.09" }, blur);

  const lines = el("g", {}, svg);
  for (let i = 0; i < N; i++) {
    const delay = Math.abs(i - 9) * 45 + "ms";
    el("line", { x1: 0, y1: i, x2: N - 1, y2: i, pathLength: 1, style: "transition-delay:" + delay }, lines);
    el("line", { x1: i, y1: 0, x2: i, y2: N - 1, pathLength: 1, style: "transition-delay:" + delay }, lines);
  }
  for (const x of [3, 9, 15]) for (const y of [3, 9, 15]) el("circle", { cx: x, cy: y, r: 0.075, class: "hoshi" }, svg);

  const stones = el("g", {}, svg);
  const ghost = el("circle", { r: R, fill: "url(#sw)", class: "ghost" }, svg);
  const cross = el("g", { class: "cross" }, svg);
  el("line", { x1: -0.28, y1: 0, x2: 0.28, y2: 0 }, cross);
  el("line", { x1: 0, y1: -0.28, x2: 0, y2: 0.28 }, cross);

  const hairline = () => {
    const px = svg.getBoundingClientRect().width;
    if (!px) return;
    const w = (20 / px) * (devicePixelRatio >= 2 ? 0.75 : 1);
    svg.querySelectorAll("line").forEach((l) => l.setAttribute("stroke-width", w));
  };
  hairline();
  addEventListener("resize", hairline);

  function stone(x, y, color) {
    const g = el("g", { class: reduce ? "stone" : "stone land" }, stones);
    el("circle", { cx: x + 0.05, cy: y + 0.09, r: R, fill: "rgba(0,0,0,0.32)", filter: "url(#sh)" }, g);
    el("circle", {
      cx: x, cy: y, r: R,
      fill: color === "b" ? "url(#sb)" : "url(#sw)",
      class: color === "b" ? "face b" : "face w"
    }, g);
    if (!reduce) {
      const rip = el("circle", { cx: x, cy: y, r: R, class: "ripple" }, stones);
      rip.setAttribute("stroke-width", svg.querySelector("line").getAttribute("stroke-width"));
      setTimeout(() => rip.remove(), 2400);
    }
    return g;
  }

  const say = (lines) => {
    caption.replaceChildren(...lines.map((t) => {
      const s = document.createElement("span");
      s.textContent = t;
      s.className = reduce ? "" : "hide";
      return s;
    }));
    if (!reduce) {
      caption.getBoundingClientRect();
      caption.querySelectorAll(".hide").forEach((s, i) => setTimeout(() => s.classList.remove("hide"), 30 + i * 900));
    }
  };

  let landedAt = 0;
  let answered = false;
  let ready = false;

  function arrive() {
    stone(M37[0], M37[1], "b");
    landedAt = performance.now();
    ready = true;
    say(["Your move."]);
  }

  if (reduce) {
    svg.classList.add("drawn");
    arrive();
  } else {
    svg.getBoundingClientRect();
    setTimeout(() => svg.classList.add("drawn"), 60);
    setTimeout(arrive, 2600);
  }

  const cell = (evt) => {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [Math.max(0, Math.min(N - 1, Math.round(p.x))), Math.max(0, Math.min(N - 1, Math.round(p.y)))];
  };
  const is37 = ([x, y]) => x === M37[0] && y === M37[1];

  function showWhisper(on) {
    if (!ready) return;
    if (on) {
      const ctm = svg.getScreenCTM();
      const f = field.getBoundingClientRect();
      const right = ctm.a * (M37[0] + R) + ctm.e - f.left;
      const left = ctm.a * (M37[0] - R) + ctm.e - f.left;
      const y = ctm.d * M37[1] + ctm.f - f.top;
      const flip = right + whisper.offsetWidth + 24 > f.width;
      whisper.classList.toggle("flip", flip);
      whisper.style.left = (flip ? left : right) + "px";
      whisper.style.top = y + "px";
    }
    whisper.classList.toggle("on", on);
  }

  svg.addEventListener("pointermove", (evt) => {
    if (evt.pointerType === "touch") return;
    const c = cell(evt);
    const onStone = ready && is37(c);
    showWhisper(onStone);
    const canPlay = ready && !answered && !onStone;
    cross.setAttribute("transform", "translate(" + c[0] + " " + c[1] + ")");
    cross.classList.toggle("on", !answered);
    ghost.setAttribute("cx", c[0]);
    ghost.setAttribute("cy", c[1]);
    ghost.classList.toggle("on", canPlay);
    svg.style.cursor = answered ? "default" : "";
  });
  svg.addEventListener("pointerleave", () => {
    ghost.classList.remove("on");
    cross.classList.remove("on");
    showWhisper(false);
  });

  svg.addEventListener("click", (evt) => {
    if (!ready) return;
    const c = cell(evt);
    if (is37(c)) {
      showWhisper(!whisper.classList.contains("on"));
      return;
    }
    if (answered) return;
    answered = true;
    ghost.classList.remove("on");
    cross.classList.remove("on");
    svg.style.cursor = "default";
    stone(c[0], c[1], "w");
    const secs = (performance.now() - landedAt) / 1000;
    if (secs >= 900) {
      say(["You took " + Math.round(secs / 60) + " minutes.", "Longer than Lee Sedol."]);
    } else {
      const t = secs < 60 ? secs.toFixed(1) + " seconds" : Math.round(secs / 60) + (secs < 90 ? " minute" : " minutes");
      say(["You answered in " + t + ".", "Lee Sedol took nearly fifteen minutes."]);
    }
  });

  const fades = document.querySelectorAll(".fade");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    fades.forEach((n) => io.observe(n));
  } else {
    fades.forEach((n) => n.classList.add("in"));
  }

  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
