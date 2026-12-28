// Draws study hours as columns: one month by day, one year by month. Rows come from data-rows.
(function () {
  const root = document.querySelector(".hours");
  const hours = new Map(JSON.parse(root.dataset.rows).map((r) => [r.day, r.hours]));
  const pad = (n) => String(n).padStart(2, "0");
  const date = (y, m, d, opts) =>
    new Date(Date.UTC(y, m, d)).toLocaleDateString("tr-TR", { timeZone: "UTC", ...opts });
  const num = (v) => v.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
  const sum = (list) => list.reduce((a, b) => a + (b.value || 0), 0);
  const el = (name, attrs, text) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const monthTotals = new Map();
  for (const [day, h] of hours) {
    const key = day.slice(0, 7);
    monthTotals.set(key, (monthTotals.get(key) || 0) + h);
  }

  // A period is a running number: months since year 0, or the year itself.
  const recorded = [...hours.keys()].sort();
  const monthIndex = (day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const first = recorded[0], last = recorded[recorded.length - 1];
  const periods = {
    month: {
      min: monthIndex(first),
      max: monthIndex(last),
      peak: Math.max(...hours.values()),
      name: (p) => date(Math.floor(p / 12), p % 12, 1, { month: "long", year: "numeric" }),
      columns(p) {
        const y = Math.floor(p / 12), m = p % 12;
        const count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
        return Array.from({ length: count }, (_, i) => ({
          tick: String(i + 1),
          name: date(y, m, i + 1, { day: "numeric", month: "long", year: "numeric" }),
          value: hours.get(`${y}-${pad(m + 1)}-${pad(i + 1)}`),
        }));
      },
    },
    year: {
      min: Number(first.slice(0, 4)),
      max: Number(last.slice(0, 4)),
      peak: Math.max(...monthTotals.values()),
      name: (p) => String(p),
      columns: (p) =>
        Array.from({ length: 12 }, (_, m) => ({
          tick: date(p, m, 1, { month: "short" }),
          name: date(p, m, 1, { month: "long", year: "numeric" }),
          value: monthTotals.get(`${p}-${pad(m + 1)}`),
        })),
    },
  };

  root.querySelectorAll(".period").forEach((section) => {
    const period = periods[section.dataset.period];
    const box = section.querySelector(".chart-box");
    const prev = section.querySelector(".period-prev");
    const next = section.querySelector(".period-next");
    const tip = document.createElement("div");
    tip.className = "chart-tip";
    const tipValue = document.createElement("strong");
    const tipName = document.createElement("span");
    tip.append(tipValue, tipName);

    let at = period.max;
    let columns = [];
    let current = 0;
    let show = () => {};

    function draw() {
      const W = box.clientWidth, H = 260;
      const m = { top: 16, right: 0, bottom: 32, left: 52 };
      // One scale for every period, so months and years can be compared.
      const peak = Math.max(1, period.peak);
      const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => peak / s <= 4) || 200;
      const top = Math.ceil(peak / step) * step;
      const slot = (W - m.left - m.right) / columns.length;
      const bar = Math.min(24, Math.max(2, slot - 2));
      const x = (i) => m.left + (i + 0.5) * slot;
      const y = (v) => H - m.bottom - (v / top) * (H - m.top - m.bottom);

      const svg = el("svg", { width: W, height: H, "aria-hidden": "true" });
      for (let v = 0; v <= top; v += step) {
        svg.append(
          el("line", { class: "grid", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }),
          el("text", { x: m.left - 10, y: y(v) + 4, "text-anchor": "end" }, num(v) + " sa")
        );
      }
      const every = Math.ceil(28 / slot);
      const bars = columns.map((c, i) => {
        if (i % every === 0) svg.append(el("text", { x: x(i), y: H - 8, "text-anchor": "middle" }, c.tick));
        if (!c.value) return null;
        const l = x(i) - bar / 2, r = x(i) + bar / 2, b = y(0), t = y(c.value);
        const q = Math.min(4, bar / 2, b - t);
        const n = el("path", { class: "bar", d: `M${l},${b}V${t + q}Q${l},${t} ${l + q},${t}H${r - q}Q${r},${t} ${r},${t + q}V${b}Z` });
        svg.append(n);
        return n;
      });
      box.replaceChildren(svg, tip);
      tip.hidden = true;

      show = (i) => {
        const on = i !== null;
        tip.hidden = !on;
        bars.forEach((n, k) => n && n.classList.toggle("dim", on && k !== i));
        if (!on) return;
        current = i;
        const c = columns[i];
        tipValue.textContent = c.value === undefined ? "Kayıt yok" : num(c.value) + " saat";
        tipName.textContent = c.name;
        const w = tip.offsetWidth, px = x(i) + bar / 2 + 8;
        tip.style.left = (px + w > W ? x(i) - bar / 2 - 8 - w : px) + "px";
      };
      svg.onpointermove = svg.onpointerdown = (e) => {
        const px = e.clientX - svg.getBoundingClientRect().left;
        show(Math.min(columns.length - 1, Math.max(0, Math.floor((px - m.left) / slot))));
      };
      svg.onpointerleave = () => show(null);
    }

    function go(p) {
      at = p;
      columns = period.columns(p);
      current = 0;
      section.querySelector(".period-name").textContent = period.name(p);
      section.querySelector(".period-sum").textContent = num(sum(columns)) + " saat";
      prev.disabled = p <= period.min;
      next.disabled = p >= period.max;
      draw();
    }
    prev.onclick = () => go(at - 1);
    next.onclick = () => go(at + 1);

    box.onfocus = () => { if (box.matches(":focus-visible")) show(current); };
    box.onblur = () => show(null);
    box.onkeydown = (e) => {
      const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!move) return;
      e.preventDefault();
      show(Math.min(columns.length - 1, Math.max(0, current + move)));
    };

    go(at);
    let width = box.clientWidth;
    new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      draw();
    }).observe(box);
  });
})();
