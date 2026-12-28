// Draws the weight line on /kilo/ from the rows in data-rows.
(function () {
  const box = document.querySelector(".chart-box");
  const rows = JSON.parse(box.dataset.rows).map((r) => ({ t: Date.parse(r.day), kg: r.kg }));
  const DAY = 864e5;
  const fmt = (opts) => {
    const f = new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", ...opts });
    return (t) => f.format(t);
  };
  const longDate = fmt({ day: "numeric", month: "long", year: "numeric" });
  const kg = (v, digits = 1) =>
    v.toLocaleString("tr-TR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const el = (name, attrs, text) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.hidden = true;
  const tipValue = document.createElement("strong");
  const tipDay = document.createElement("span");
  tip.append(tipValue, tipDay);

  let show = () => {};
  let current = rows.length - 1;

  function draw() {
    const W = box.clientWidth, H = 300;
    const m = { top: 16, right: 16, bottom: 32, left: 44 };
    const t0 = rows[0].t, t1 = rows[rows.length - 1].t;
    const values = rows.map((r) => r.kg);
    const lo = Math.min(...values), hi = Math.max(...values);

    // Clean y steps, at least about 2 kg tall so small changes do not look dramatic.
    const span = Math.max(hi - lo, 2);
    const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => span / s <= 5) || 100;
    const mid = (hi + lo) / 2;
    const y0 = Math.floor(Math.min(lo, mid - span / 2) / step) * step;
    const y1 = Math.ceil(Math.max(hi, mid + span / 2) / step) * step;
    const x = (t) => m.left + ((t - t0) / (t1 - t0)) * (W - m.left - m.right);
    const y = (v) => H - m.bottom - ((v - y0) / (y1 - y0)) * (H - m.top - m.bottom);

    const svg = el("svg", { width: W, height: H, "aria-hidden": "true" });
    for (let v = y0; v <= y1 + 1e-9; v += step) {
      svg.append(
        el("line", { class: "grid", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }),
        el("text", { x: m.left - 10, y: y(v) + 4, "text-anchor": "end" }, kg(v, step < 1 ? 1 : 0))
      );
    }

    // Evenly spaced whole-day x ticks, counted back from the latest record.
    const days = Math.round((t1 - t0) / DAY);
    const every = Math.ceil(days / Math.max(1, Math.floor((W - m.left - m.right) / 90)));
    const label = days > 330 ? fmt({ month: "short", year: "numeric" }) : fmt({ day: "numeric", month: "short" });
    for (let t = t1; t >= t0; t -= every * DAY) {
      const anchor = t === t1 ? "end" : x(t) - m.left < 25 ? "start" : "middle";
      svg.append(el("text", { x: x(t), y: H - 8, "text-anchor": anchor }, label(t)));
    }

    svg.append(el("path", { class: "line", d: "M" + rows.map((r) => x(r.t) + "," + y(r.kg)).join("L") }));
    const last = rows[rows.length - 1];
    svg.append(el("circle", { class: "dot", cx: x(last.t), cy: y(last.kg), r: 4 }));

    const cross = el("line", { class: "cross", y1: m.top, y2: H - m.bottom, visibility: "hidden" });
    const dot = el("circle", { class: "dot", r: 5, visibility: "hidden" });
    svg.append(cross, dot);
    box.replaceChildren(svg, tip);

    show = (i) => {
      const on = i !== null;
      tip.hidden = !on;
      cross.setAttribute("visibility", on ? "visible" : "hidden");
      dot.setAttribute("visibility", on ? "visible" : "hidden");
      if (!on) return;
      current = i;
      const px = x(rows[i].t);
      cross.setAttribute("x1", px);
      cross.setAttribute("x2", px);
      dot.setAttribute("cx", px);
      dot.setAttribute("cy", y(rows[i].kg));
      tipValue.textContent = kg(rows[i].kg) + " kg";
      tipDay.textContent = longDate(rows[i].t);
      const w = tip.offsetWidth;
      tip.style.left = (px + 12 + w > W ? px - 12 - w : px + 12) + "px";
    };

    svg.onpointermove = svg.onpointerdown = (e) => {
      const px = e.clientX - svg.getBoundingClientRect().left;
      let best = 0;
      rows.forEach((r, i) => {
        if (Math.abs(x(r.t) - px) < Math.abs(x(rows[best].t) - px)) best = i;
      });
      show(best);
    };
    svg.onpointerleave = () => show(null);
  }

  box.onfocus = () => { if (box.matches(":focus-visible")) show(current); };
  box.onblur = () => show(null);
  box.onkeydown = (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    show(Math.min(rows.length - 1, Math.max(0, current + move)));
  };

  let width = 0;
  new ResizeObserver(() => {
    if (box.clientWidth === width) return;
    width = box.clientWidth;
    draw();
  }).observe(box);
})();
