// Charts on /durum/. One month selector drives both sections: weight as a line, and work
// hours as columns stacked by topic. Each section also charts the selected month's year.
(function () {
  const root = document.querySelector(".status");
  const pad = (n) => String(n).padStart(2, "0");
  const date = (y, m, d, opts) =>
    new Date(Date.UTC(y, m, d)).toLocaleDateString("tr-TR", { timeZone: "UTC", ...opts });
  const num = (v, min = 0) =>
    v.toLocaleString("tr-TR", { minimumFractionDigits: min, maximumFractionDigits: 1 });
  const known = (list) => list.filter((v) => v !== undefined);
  const total = (list) => known(list).reduce((a, b) => a + b, 0);
  const niceStep = (span, parts) => [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => span / s <= parts) || 200;
  const svgEl = (name, attrs, text) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const html = (name, cls, text) => {
    const n = document.createElement(name);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  // A series holds one value per day and one per month.
  function makeSeries(rows, monthValue) {
    const days = new Map(rows.map((r) => [r.day, r.value]));
    const lists = new Map();
    for (const [day, v] of days) {
      const key = day.slice(0, 7);
      lists.set(key, [...(lists.get(key) || []), v]);
    }
    return { days, months: new Map([...lists].map(([k, l]) => [k, monthValue(l)])) };
  }

  // The columns of a period; values has one entry per series, undefined where nothing is recorded.
  function columnsFor(series, period, y, m) {
    const year = period === "year";
    const count = year ? 12 : new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Array.from({ length: count }, (_, i) => {
      const key = year ? `${y}-${pad(i + 1)}` : `${y}-${pad(m + 1)}-${pad(i + 1)}`;
      return {
        tick: year ? date(y, i, 1, { month: "short" }) : String(i + 1),
        name: year
          ? date(y, i, 1, { month: "long", year: "numeric" })
          : date(y, m, i + 1, { day: "numeric", month: "long", year: "numeric" }),
        values: series.map((s) => (year ? s.months : s.days).get(key)),
      };
    });
  }

  // Shared frame: grid, ticks, tooltip, pointer and keyboard. `kind` supplies scale, marks and tooltip.
  function makeChart(box, series, kind) {
    const period = box.dataset.period;
    const tip = html("div", "chart-tip");
    let columns = [];
    let current = 0;
    let show = () => {};

    function draw() {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W) return; // inside a closed <details>
      const m = { top: 20, right: 0, bottom: 28, left: 52 };
      const { low, high, step } = kind.scale(columns, period);
      const slot = (W - m.left - m.right) / columns.length;
      const x = (i) => m.left + (i + 0.5) * slot;
      const y = (v) => H - m.bottom - ((v - low) / (high - low)) * (H - m.top - m.bottom);
      const bar = Math.min(24, Math.max(2, slot - 2));

      const svg = svgEl("svg", { width: W, height: H, "aria-hidden": "true" });
      for (let v = low; v <= high + 1e-9; v += step) {
        svg.append(
          svgEl("line", { class: "grid", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }),
          svgEl("text", { x: m.left - 8, y: y(v) + 4, "text-anchor": "end" }, num(v) + kind.unit)
        );
      }
      const every = Math.ceil(28 / slot);
      columns.forEach((c, i) => {
        if (i % every === 0) svg.append(svgEl("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, c.tick));
      });
      const highlight = kind.marks(svg, columns, { x, y, bar, slot, period, top: m.top, bottom: H - m.bottom });
      box.replaceChildren(svg, tip);
      tip.hidden = true;

      show = (i) => {
        tip.hidden = i === null;
        highlight(i);
        if (i === null) return;
        current = i;
        tip.replaceChildren(...kind.tip(columns[i], period));
        const w = tip.offsetWidth, gap = bar / 2 + 8;
        const left = x(i) + gap + w > W ? x(i) - gap - w : x(i) + gap;
        tip.style.left = Math.max(0, left) + "px";
      };
      svg.onpointermove = svg.onpointerdown = (e) => {
        const px = e.clientX - svg.getBoundingClientRect().left;
        show(Math.min(columns.length - 1, Math.max(0, Math.floor((px - m.left) / slot))));
      };
      svg.onpointerleave = () => show(null);
    }

    box.onfocus = () => { if (box.matches(":focus-visible")) show(current); };
    box.onblur = () => show(null);
    box.onkeydown = (e) => {
      const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!move) return;
      e.preventDefault();
      show(Math.min(columns.length - 1, Math.max(0, current + move)));
    };
    let width = 0;
    new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      draw();
    }).observe(box);

    return {
      draw,
      go(y, m) {
        columns = columnsFor(series, period, y, m);
        current = 0;
        draw();
        return columns;
      },
    };
  }

  // Weight
  const kiloBox = root.querySelector("#kilo");
  const kilo = makeSeries(JSON.parse(kiloBox.dataset.rows), (l) => total(l) / l.length);
  const kiloKind = {
    unit: " kg",
    scale(columns) {
      // At least about 2 kg tall, so small changes do not look dramatic.
      const values = known(columns.map((c) => c.values[0]));
      const min = values.length ? Math.min(...values) : kilo.days.values().next().value;
      const max = values.length ? Math.max(...values) : min;
      const span = Math.max(max - min, 2), mid = (min + max) / 2, step = niceStep(span, 4);
      return { step, low: Math.floor((mid - span / 2) / step) * step, high: Math.ceil((mid + span / 2) / step) * step };
    },
    marks(svg, columns, { x, y, top, bottom }) {
      const points = columns.map((c, i) => [i, c.values[0]]).filter((p) => p[1] !== undefined);
      if (points.length > 1) {
        svg.append(svgEl("path", { class: "line", d: "M" + points.map(([i, v]) => x(i) + "," + y(v)).join("L") }));
      }
      if (points.length) {
        const [i, v] = points[points.length - 1];
        svg.append(svgEl("circle", { class: "dot", cx: x(i), cy: y(v), r: 4 }));
      }
      const cross = svgEl("line", { class: "cross", y1: top, y2: bottom, visibility: "hidden" });
      const dot = svgEl("circle", { class: "dot", r: 5, visibility: "hidden" });
      svg.append(cross, dot);
      return (i) => {
        const v = i === null ? undefined : columns[i].values[0];
        cross.setAttribute("visibility", i === null ? "hidden" : "visible");
        dot.setAttribute("visibility", v === undefined ? "hidden" : "visible");
        if (i === null) return;
        cross.setAttribute("x1", x(i));
        cross.setAttribute("x2", x(i));
        if (v === undefined) return;
        dot.setAttribute("cx", x(i));
        dot.setAttribute("cy", y(v));
      };
    },
    tip(c, period) {
      const v = c.values[0];
      return [
        html("strong", "", v === undefined ? "Kayıt yok" : num(v, 1) + " kg"),
        html("span", "", c.name + (period === "year" ? " ortalaması" : "")),
      ];
    },
  };

  // Work hours, stacked by topic
  const workBox = root.querySelector("#calisma");
  const topics = JSON.parse(workBox.dataset.topics).map((t) => ({ ...t, ...makeSeries(t.rows, total) }));
  const tint = (t) => `--light:${t.renk[0]};--dark:${t.renk[1]}`;
  let only = null; // index of the single topic on show, or null for all
  const shown = (values) => values.map((v, i) => (only === null || only === i ? v : undefined));
  const peak = (period) => {
    // The largest column over all time, so months can be compared with each other.
    const sums = new Map();
    topics.forEach((t, i) => {
      if (only !== null && only !== i) return;
      for (const [k, v] of period === "year" ? t.months : t.days) sums.set(k, (sums.get(k) || 0) + v);
    });
    return Math.max(1, ...sums.values());
  };
  const workKind = {
    unit: " sa",
    scale(columns, period) {
      const max = peak(period), step = niceStep(max, 4);
      return { step, low: 0, high: Math.ceil(max / step) * step };
    },
    marks(svg, columns, { x, y, bar, slot, period }) {
      const groups = columns.map((c, i) => {
        const parts = shown(c.values).map((v, k) => [k, v]).filter((p) => p[1]);
        if (!parts.length) return null;
        const g = svgEl("g", { class: "stack" });
        const l = x(i) - bar / 2, r = x(i) + bar / 2;
        let sum = 0;
        parts.forEach(([k, v], n) => {
          const b = y(sum), top = n === parts.length - 1;
          sum += v;
          const t = Math.min(b - 1, y(sum) + (top ? 0 : 2)); // 2px gap between topics
          const q = top ? Math.min(4, bar / 2, b - t) : 0;
          g.append(svgEl("path", {
            class: "tint",
            style: tint(topics[k]),
            d: `M${l},${b}V${t + q}Q${l},${t} ${l + q},${t}H${r - q}Q${r},${t} ${r},${t + q}V${b}Z`,
          }));
        });
        if (period === "year" && slot >= 34) {
          g.append(svgEl("text", { x: x(i), y: y(sum) - 6, "text-anchor": "middle" }, num(sum)));
        }
        svg.append(g);
        return g;
      });
      return (i) => groups.forEach((g, k) => g && g.classList.toggle("dim", i !== null && k !== i));
    },
    tip(c) {
      const values = shown(c.values);
      const nodes = [
        html("strong", "", known(values).length ? num(total(values)) + " saat" : "Kayıt yok"),
        html("span", "", c.name),
      ];
      if (only === null) {
        // Top of the stack first, to match the column.
        values.forEach((v, k) => {
          if (!v) return;
          const row = html("div", "tip-row");
          const swatch = html("i", "swatch tint");
          swatch.style.cssText = tint(topics[k]);
          row.append(swatch, html("span", "", topics[k].ad), html("b", "", num(v)));
          nodes.splice(2, 0, row);
        });
      }
      return nodes;
    },
  };

  const setText = (section, cls, s) => { section.querySelector(cls).textContent = s; };
  const charts = (section, series, kind) =>
    [...section.querySelectorAll(".chart-box")].map((box) => makeChart(box, series, kind));
  const sections = [];

  if (kilo.days.size) {
    const [month, year] = charts(kiloBox, [kilo], kiloKind);
    sections.push((y, m) => {
      const v = known(month.go(y, m).map((c) => c.values[0]));
      year.go(y, m);
      const diff = v.length > 1 ? Math.round((v[v.length - 1] - v[0]) * 10) / 10 : null;
      const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
      setText(kiloBox, ".topic-sum", !v.length ? "Kayıt yok"
        : num(v[v.length - 1], 1) + " kg" + (diff === null ? "" : ` (${sign}${num(Math.abs(diff), 1)} kg)`));
      setText(kiloBox, ".topic-year", y);
      setText(kiloBox, ".topic-year-sum", "Aylık ortalama");
    });
  }

  if (topics.some((t) => t.days.size)) {
    const [month, year] = charts(workBox, topics, workKind);
    let yearColumns = [];
    const yearSum = () =>
      setText(workBox, ".topic-year-sum", num(total(yearColumns.flatMap((c) => shown(c.values)))) + " saat");
    const keys = topics.map((t, i) => {
      const key = html("button", "key");
      key.type = "button";
      key.setAttribute("aria-pressed", "false");
      const swatch = html("i", "swatch tint");
      swatch.style.cssText = tint(t);
      const value = html("b");
      key.append(swatch, html("span", "", t.ad), value);
      key.onclick = () => {
        only = only === i ? null : i;
        keys.forEach((k, n) => k.key.setAttribute("aria-pressed", String(only === n)));
        workBox.classList.toggle("filtered", only !== null);
        month.draw();
        year.draw();
        yearSum();
      };
      workBox.querySelector(".keys").append(key);
      return { key, value };
    });
    sections.push((y, m) => {
      const columns = month.go(y, m);
      yearColumns = year.go(y, m);
      keys.forEach((k, i) => { k.value.textContent = num(total(columns.map((c) => c.values[i]))); });
      setText(workBox, ".topic-sum", "Toplam " + num(total(columns.flatMap((c) => c.values))) + " saat");
      setText(workBox, ".topic-year", y);
      yearSum();
    });
  }

  // Months are counted from year 0 so moving across a year is plain arithmetic.
  const index = (day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const recorded = [kilo, ...topics].flatMap((s) => [...s.days.keys()]).sort();
  const first = index(recorded[0]), last = index(recorded[recorded.length - 1]);
  const prev = root.querySelector(".month-prev"), next = root.querySelector(".month-next");
  let at;
  function go(p) {
    at = p;
    const y = Math.floor(p / 12), m = p % 12;
    root.querySelector(".month-nav h2").textContent = date(y, m, 1, { month: "long", year: "numeric" });
    prev.disabled = p <= first;
    next.disabled = p >= last;
    sections.forEach((update) => update(y, m));
  }
  prev.onclick = () => go(at - 1);
  next.onclick = () => go(at + 1);
  go(last);
})();
