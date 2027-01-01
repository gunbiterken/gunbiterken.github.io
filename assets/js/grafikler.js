// Charts on /diyet/ and /zaman/; each page has one of the two sections below. The selector shows 30
// days ending today and moves 30 days at a time. Weight is a line with diet and fasting columns
// under it, time spent is columns stacked by topic.
(function () {
  const root = document.querySelector(".charts");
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

  const tint = (t) => `--light:${t.renk[0]};--dark:${t.renk[1]}`;

  // A column from base up to top, with its upper corners rounded by q.
  const columnPath = (l, r, top, base, q) =>
    `M${l},${base}V${top + q}Q${l},${top} ${l + q},${top}H${r - q}Q${r},${top} ${r},${top + q}V${base}Z`;

  // A series maps each recorded day to its value.
  const makeSeries = (rows) => new Map(rows.map((r) => [r.day, r.value]));

  // Days are whole numbers counted from 1970, so moving the range is plain arithmetic.
  const DAY = 864e5, SPAN = 30;
  const dayNumber = (iso) => Date.parse(iso) / DAY;

  // The days ending on day `end`; values has one entry per series, undefined where nothing is
  // recorded. `group` is the month.
  function columnsFor(series, end) {
    return Array.from({ length: SPAN }, (_, i) => {
      const day = new Date((end - SPAN + 1 + i) * DAY);
      const parts = [day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()];
      return {
        tick: String(parts[2]),
        group: date(...parts, { month: "short" }),
        name: date(...parts, { day: "numeric", month: "long", year: "numeric" }),
        values: series.map((s) => s.get(day.toISOString().slice(0, 10))),
      };
    });
  }

  // Shared frame: grid, ticks, tooltip, pointer and keyboard. `kind` supplies scale, marks and tooltip.
  // Charts given the same `group` share their days: pointing at one marks the day in all of them.
  function makeChart(box, series, kind, group = []) {
    const tip = html("div", "chart-tip");
    let columns = [];
    let current = 0;
    let show = () => {};
    let mark = () => {};
    group.push((i) => mark(i));

    function draw() {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W) return; // not laid out yet
      const axis = !box.classList.contains("no-axis"); // a chart below carries the ticks
      const m = { top: 20, right: 8, bottom: axis ? 42 : 10, left: 60 };
      const { low, high, step } = kind.scale(columns);
      const slot = (W - m.left - m.right) / columns.length;
      const x = (i) => m.left + (i + 0.5) * slot;
      const y = (v) => H - m.bottom - ((v - low) / (high - low)) * (H - m.top - m.bottom);
      const bar = Math.min(24, Math.max(2, slot - 2));

      const svg = svgEl("svg", { width: W, height: H, "aria-hidden": "true" });
      for (let v = low; v <= high + 1e-9; v += step) {
        svg.append(
          svgEl("line", { class: "grid", x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }),
          svgEl("text", { x: m.left - 8, y: y(v) + 4, "text-anchor": "end" }, kind.label(v))
        );
      }
      // Ticks count back from the newest column; the month is named where it changes.
      const every = Math.ceil(28 / slot);
      let named;
      columns.forEach((c, i) => {
        if (!axis || (columns.length - 1 - i) % every) return;
        svg.append(svgEl("text", { x: x(i), y: H - 22, "text-anchor": "middle" }, c.tick));
        if (c.group !== named) svg.append(svgEl("text", { class: "group", x: x(i), y: H - 5, "text-anchor": "middle" }, c.group));
        named = c.group;
      });
      const cross = svgEl("line", { class: "cross", y1: 0, y2: H - m.bottom, visibility: "hidden" });
      if (kind.cross) svg.append(cross);
      const highlight = kind.marks(svg, columns, { x, y, bar });
      box.replaceChildren(svg, tip);
      tip.hidden = true;

      mark = (i) => {
        highlight(i);
        cross.setAttribute("visibility", i === null ? "hidden" : "visible");
        if (i === null) return;
        cross.setAttribute("x1", x(i));
        cross.setAttribute("x2", x(i));
      };
      show = (i) => {
        tip.hidden = i === null;
        group.forEach((fn) => fn(i));
        if (i === null) return;
        current = i;
        tip.replaceChildren(...kind.tip(columns[i]));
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
      go(end) {
        columns = columnsFor(series, end);
        current = 0;
        draw();
        return columns;
      },
    };
  }

  // Weight, diet and fasting: one value of each per day
  const kiloBox = root.querySelector("#kilo");
  const fields = ["kilo", "diyet", "açlık"];
  const body = fields.map((field) =>
    makeSeries(
      JSON.parse(kiloBox?.dataset.rows ?? "[]")
        .filter((r) => r.values[field] !== undefined)
        .map((r) => ({ day: r.day, value: r.values[field] }))
    )
  );
  const kilo = body[0];
  const bodyText = [(v) => num(v, 1) + " kg", (v) => num(v), (v) => num(v) + " saat"];
  const bodyTip = (c) => {
    const nodes = [
      html("strong", "", known(c.values).length ? c.name : "Kayıt yok"),
      html("span", "", known(c.values).length ? "" : c.name),
    ];
    c.values.forEach((v, k) => {
      if (v === undefined) return;
      const row = html("div", "tip-row");
      row.append(html("span", "", kiloBox.querySelector(`[data-field="${fields[k]}"]`).dataset.name), html("b", "", bodyText[k](v)));
      nodes.push(row);
    });
    return nodes;
  };
  const kiloKind = {
    cross: true,
    label: (v) => num(v) + " kg",
    scale(columns) {
      // At least about 2 kg tall, so small changes do not look dramatic.
      const values = known(columns.map((c) => c.values[0]));
      const min = values.length ? Math.min(...values) : kilo.values().next().value ?? 0;
      const max = values.length ? Math.max(...values) : min;
      const span = Math.max(max - min, 2), mid = (min + max) / 2, step = niceStep(span, 4);
      return { step, low: Math.floor((mid - span / 2) / step) * step, high: Math.ceil((mid + span / 2) / step) * step };
    },
    marks(svg, columns, { x, y }) {
      const points = columns.map((c, i) => [i, c.values[0]]).filter((p) => p[1] !== undefined);
      if (points.length > 1) {
        svg.append(svgEl("path", { class: "line", d: "M" + points.map(([i, v]) => x(i) + "," + y(v)).join("L") }));
      }
      if (points.length) {
        const [i, v] = points[points.length - 1];
        svg.append(svgEl("circle", { class: "dot", cx: x(i), cy: y(v), r: 4 }));
      }
      const dot = svgEl("circle", { class: "dot", r: 5, visibility: "hidden" });
      svg.append(dot);
      return (i) => {
        const v = i === null ? undefined : columns[i].values[0];
        dot.setAttribute("visibility", v === undefined ? "hidden" : "visible");
        if (v === undefined) return;
        dot.setAttribute("cx", x(i));
        dot.setAttribute("cy", y(v));
      };
    },
    tip: bodyTip,
  };
  // Diet and fasting: plain columns on a fixed scale that starts at zero.
  const barKind = (k, colors, high, step, label) => ({
    cross: true,
    label,
    scale: () => ({ low: 0, high, step }),
    marks(svg, columns, { x, y, bar }) {
      const marks = columns.map((c, i) => {
        const v = c.values[k];
        if (v === undefined) return null;
        const top = Math.min(y(0) - 2, y(v)); // a recorded zero stays visible
        const mark = svgEl("path", {
          class: "tint stack",
          style: tint({ renk: colors }),
          d: columnPath(x(i) - bar / 2, x(i) + bar / 2, top, y(0), Math.min(4, bar / 2, y(0) - top)),
        });
        svg.append(mark);
        return mark;
      });
      return (i) => marks.forEach((n, at) => n && n.classList.toggle("dim", i !== null && at !== i));
    },
    tip: bodyTip,
  });
  const fastDays = Math.ceil(Math.max(24, ...body[2].values()) / 24);
  const bodyKinds = {
    kilo: kiloKind,
    diyet: barKind(1, ["#00838f", "#2bb3bf"], 100, 50, (v) => num(v)),
    açlık: barKind(2, ["#5060b8", "#8a9af5"], fastDays * 24, fastDays * 12, (v) => num(v) + " sa"),
  };

  // Time spent, stacked by topic
  const timeBox = root.querySelector("#zaman");
  const topics = JSON.parse(timeBox?.dataset.topics ?? "[]").map((t) => ({ ...t, days: makeSeries(t.rows) }));
  const topicDays = topics.map((t) => t.days);
  const lost = topics.findIndex((t) => t.kayip);
  let only = null; // index of the single topic on show, or null for all
  const shown = (values) => values.map((v, i) => (only === null || only === i ? v : undefined));
  const peak = () => {
    // The largest column over all time, so ranges can be compared with each other.
    const sums = new Map();
    topics.forEach((t, i) => {
      if (only !== null && only !== i) return;
      for (const [k, v] of t.days) sums.set(k, (sums.get(k) || 0) + v);
    });
    return Math.max(1, ...sums.values());
  };
  const timeKind = {
    label: (v) => num(v) + " sa",
    scale() {
      if (only === null) return { step: 6, low: 0, high: 24 };
      const max = peak(), step = niceStep(max, 4);
      return { step, low: 0, high: Math.ceil(max / step) * step };
    },
    marks(svg, columns, { x, y, bar }) {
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
            d: columnPath(l, r, t, b, q),
          }));
        });
        svg.append(g);
        return g;
      });
      return (i) => groups.forEach((g, k) => g && g.classList.toggle("dim", i !== null && k !== i));
    },
    tip(c) {
      const values = shown(c.values), any = known(values).length;
      const nodes = [
        html("strong", "", any ? c.name : "Kayıt yok"),
        html("span", "", any ? "" : c.name),
      ];
      // Top of the stack first, to match the column.
      values.forEach((v, k) => {
        if (only === null ? !v : v === undefined) return;
        const row = html("div", "tip-row");
        const swatch = html("i", "swatch tint");
        swatch.style.cssText = tint(topics[k]);
        row.append(swatch, html("span", "", topics[k].ad), html("b", "", num(v)));
        nodes.splice(2, 0, row);
      });
      return nodes;
    },
  };

  const setText = (section, cls, s) => { section.querySelector(cls).textContent = s; };
  const sections = [];

  if (body.some((s) => s.size)) {
    const group = [];
    const boxes = [...kiloBox.querySelectorAll(".chart-box")].map((box) =>
      makeChart(box, body, bodyKinds[box.dataset.field], group)
    );
    const sums = [...kiloBox.querySelectorAll("[data-sum]")];
    sections.push((end) => {
      boxes.forEach((chart) => chart.go(end));
      const columns = columnsFor(body, end);
      const v = known(columns.map((c) => c.values[0]));
      const diff = v.length > 1 ? Math.round((v[v.length - 1] - v[0]) * 10) / 10 : null;
      const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
      setText(kiloBox, ".topic-sum", !v.length ? "Kayıt yok"
        : num(v[v.length - 1], 1) + " kg" + (diff === null ? "" : ` (${sign}${num(Math.abs(diff), 1)} kg)`));
      sums.forEach((node) => {
        const k = fields.indexOf(node.dataset.sum);
        const list = known(columns.map((c) => c.values[k]));
        node.textContent = list.length ? "Ortalama " + bodyText[k](total(list) / list.length) : "Kayıt yok";
      });
    });
  }

  if (topicDays.some((s) => s.size)) {
    const chart = makeChart(timeBox.querySelector(".chart-box"), topicDays, timeKind);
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
        timeBox.classList.toggle("filtered", only !== null);
        chart.draw();
      };
      timeBox.querySelector(".keys").append(key);
      return { key, value };
    });
    sections.push((end) => {
      const columns = chart.go(end);
      keys.forEach((k, i) => { k.value.textContent = num(total(columns.map((c) => c.values[i]))); });
      const list = known(columns.map((c) => c.values[lost]));
      const mean = total(list) / list.length;
      setText(timeBox, ".topic-sum", list.length
        ? `${topics[lost].ad} günde ${num(mean)} saat (%${Math.round((mean / 24) * 100)})`
        : columns.some((c) => known(c.values).length) ? "" : "Kayıt yok");
    });
  }

  const recorded = [...body, ...topicDays].flatMap((s) => [...s.keys()]).sort();
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
  const first = dayNumber(recorded[0]);
  const last = Math.max(today, dayNumber(recorded[recorded.length - 1])); // show days entered ahead too
  const prev = root.querySelector(".range-prev"), next = root.querySelector(".range-next");
  const dateFormat = new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
  const table = root.querySelector("table");
  const rows = [...table.querySelectorAll("[data-day]")];
  let end;
  function go(to) {
    end = to;
    const latest = end === last, start = end - SPAN + 1;
    const dates = [start, end].map((n) => dateFormat.format(n * DAY)).join(" – ");
    root.querySelector(".range-nav strong").textContent = latest ? `Son ${SPAN} gün` : "";
    root.querySelector(".range-nav span").textContent = dates;
    prev.disabled = start <= first;
    next.disabled = latest;
    sections.forEach((update) => update(end));
    // The table lists the same days as the charts.
    rows.forEach((row) => {
      const day = dayNumber(row.dataset.day);
      row.hidden = day < start || day > end;
    });
    table.hidden = rows.every((row) => row.hidden);
    root.querySelector(".no-rows").hidden = !table.hidden;
  }
  prev.onclick = () => go(end - SPAN);
  next.onclick = () => go(end + SPAN);
  go(last);
})();
