/* Chapter 6a lab: four complex-plane benches, using the shared prediction engine. */
(function () {
  "use strict";

  const P = window.MATHS6A;
  const { add, sub, scale, abs, arg, fromPolar, distance, num, cx } = P;
  const zero = [0, 0];
  const tau = 2 * Math.PI;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const mix = (a, b, t) => add(a, scale(sub(b, a), t));
  const span = (z) => Math.max(Math.abs(z[0]), Math.abs(z[1]));
  const range = (...points) => Math.max(2, ...points.filter(Boolean).map((z) => span(z) + 1));
  const title = {
    ratio: "6.8 Circles from a ratio of distances",
    pole: "6.9 Möbius maps",
    steps: "6.10 Simple steps",
    images: "6.11–6.12 Images of lines and circles",
  };

  function drawing(ctx, colours, width, height, stacked) {
    const c = colours;
    const axisTags = [];
    function text(str, x, y, colour = c.ink, align = "left") {
      ctx.font = "600 13px " + c.font;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillStyle = colour;
      ctx.fillText(str, x, y);
    }
    function stroke(points, colour, weight = 1.5, dash = []) {
      if (points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.strokeStyle = colour;
      ctx.lineWidth = weight;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function ring(x, y, r, colour, fill) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    function plane(index, count, label, R) {
      const vertical = stacked && count === 2;
      const cellWidth = width / (vertical ? 1 : count);
      const cellHeight = (height - 96) / (vertical ? count : 1);
      const x = (vertical ? 0 : cellWidth * index) + 10;
      const y = (vertical ? cellHeight * index : 0) + 30;
      const w = cellWidth - 20;
      const h = cellHeight - 33;
      const ox = x + w / 2;
      const oy = y + h / 2;
      const per = Math.min(w, h) / (2 * R);
      const edges = [w / 2 / per, h / 2 / per];
      const pixel = ([u, v]) => [ox + per * u, oy - per * v];
      const world = ([u, v]) => [(u - ox) / per, (oy - v) / per];
      const labels = [];
      function tag(str, tx, ty, colour = c.muted, align = "center", pointLabel = false) {
        ctx.font = "600 13px " + c.font;
        const tw = ctx.measureText(str).width;
        const left = tx - (align === "right" ? tw : align === "center" ? tw / 2 : 0);
        const box = [left - 2, ty - 8, left + tw + 2, ty + 8];
        if (box[0] < x || box[2] > x + w || box[1] < y || box[3] > y + h) return false;
        if (pointLabel && labels.some(([l, t, r, b]) =>
          box[0] < r && box[2] > l && box[1] < b && box[3] > t
        )) return false;
        labels.push(box);
        const drawTag = () => {
          ctx.font = "600 13px " + c.font;
          ctx.textAlign = align;
          ctx.textBaseline = "middle";
          ctx.strokeStyle = c.paper;
          ctx.lineWidth = 3;
          ctx.lineJoin = "round";
          ctx.strokeText(str, tx, ty);
          text(str, tx, ty, colour, align);
        };
        if (colour === c.muted) axisTags.push(drawTag);
        else drawTag();
        return true;
      }
      text(label, ox, y - 11, c.ink, "center");
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, h);
      const unit = Math.max(1, 10 ** Math.floor(Math.log10(36 / per)));
      const tick = unit * Math.ceil(36 / per / unit);
      for (let j = -Math.floor(edges[0] / tick); j <= Math.floor(edges[0] / tick); j++) {
        if (!j) continue;
        const px = pixel([j * tick, 0])[0];
        stroke([[px, y], [px, y + h]], c.line, 1);
      }
      for (let j = -Math.floor(edges[1] / tick); j <= Math.floor(edges[1] / tick); j++) {
        if (!j) continue;
        const py = pixel([0, j * tick])[1];
        stroke([[x, py], [x + w, py]], c.line, 1);
      }
      stroke([[x, oy], [x + w, oy]], c.muted, 1);
      stroke([[ox, y], [ox, y + h]], c.muted, 1);
      tag("Im", ox + 7, y + 10, c.muted, "left");
      tag("Re", x + w - 4, oy - 11, c.muted, "right");
      for (let j = -Math.floor((w / 2 - 22) / (per * tick)); j <= Math.floor((w / 2 - 22) / (per * tick)); j++) {
        if (!j) continue;
        const px = pixel([j * tick, 0])[0];
        stroke([[px, oy - 3], [px, oy + 3]], c.muted, 1);
        tag(num(j * tick), px, oy + 12);
      }
      for (let j = -Math.floor((h / 2 - 12) / (per * tick)); j <= Math.floor((h / 2 - 12) / (per * tick)); j++) {
        if (!j) continue;
        const py = pixel([0, j * tick])[1];
        stroke([[ox - 3, py], [ox + 3, py]], c.muted, 1);
        tag(num(j * tick), ox - 7, py, c.muted, "right");
      }

      function clip(draw) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        draw();
        ctx.restore();
      }
      function curve(eq, colour, opacity = 1) {
        const g = P.geometry(eq);
        clip(() => {
          ctx.globalAlpha = opacity;
          if (g.kind === "circle") {
            ring(...pixel(g.mid), g.r * per, colour);
          } else {
            const extent = abs(g.mid) + Math.hypot(...edges);
            stroke([pixel(add(g.mid, scale(g.along, -extent))), pixel(add(g.mid, scale(g.along, extent)))], colour, 2);
          }
        });
      }
      function path(points, colour, weight = 1.5, dash = []) {
        clip(() => stroke(points.map(pixel), colour, weight, dash));
      }
      function segment(a, b, colour, dash = []) {
        if (a && b) path([a, b], colour, 1.5, dash);
      }
      function point(z, name, colour, fill = c.paper, direction = [1, 0], position = "above", anchor = zero) {
        const ray = z === null ? direction : sub(z, anchor);
        const reach = Math.max(...ray.map((v, i) => Math.abs(v) / (edges[i] - Math.sign(v) * anchor[i])));
        const edge = z === null || reach > 0.94;
        const pos = edge ? add(anchor, scale(ray, 0.9 / reach)) : z;
        const [px, py] = pixel(pos);
        if (edge) {
          const angle = -arg(ray);
          const tip = [px + 4 * Math.cos(angle), py + 4 * Math.sin(angle)];
          const tail = (turn) => [tip[0] - 8 * Math.cos(angle + turn), tip[1] - 8 * Math.sin(angle + turn)];
          stroke([tail(-0.55), tip, tail(0.55)], colour, 2);
        } else {
          ring(px, py, 4, colour, fill);
        }
        if (name) {
          const label = z === null ? name + " → ∞" : name;
          const dy = position === "above" ? -13 : 13;
          const dx = px > ox ? -7 : 7;
          const tryLabel = (u, v) => tag(label, px + u, py + v, c.ink, u < 0 ? "right" : "left", true);
          const placed = [dy, -dy].some((v) => [dx, -dx, 3 * dx].some((u) => tryLabel(u, v))) ||
            tryLabel(dx, 32 * Math.sign(dy));
          if (!placed) {
            tag(label, clamp(px, x + 37, x + w - 37), clamp(py + dy, y + 9, y + h - 9), c.ink);
          }
        }
      }
      return { curve, point, pixel, world, path, segment, R };
    }
    function footer(lines) {
      let y = height - 85;
      ctx.font = "600 13px " + c.font;
      for (const line of lines.filter(Boolean)) {
        let row = "";
        for (const word of line.split(" ")) {
          const next = row ? row + " " + word : word;
          if (row && ctx.measureText(next).width > width - 24) {
            text(row, width / 2, y, c.ink, "center");
            y += 16;
            row = word;
          } else {
            row = next;
          }
        }
        text(row, width / 2, y, c.ink, "center");
        y += 16;
      }
    }
    return { c, plane, footer, drawAxisTags: () => axisTags.forEach((draw) => draw()) };
  }

  function ratioView(g, st) {
    const { a, b, k } = st.scene;
    const eq = P.ratioCurve(a, b, k);
    const geom = P.geometry(eq);
    const marks = range(a, b);
    const full = Math.max(marks, 1.12 * (span(geom.mid) + (geom.r || 0)));
    // Keep both marks visible when k is close to 1 and the circle becomes very large.
    const local = !st.locked && (!geom.r || full > 2 * marks);
    const R = local ? 2 * marks : full;
    const pl = g.plane(0, 1, "z-plane", R);
    const reach = local ? R * 0.55 : geom.r ? Math.PI * geom.r : R * 0.73;
    const t = st.locked ? st.t * (geom.r ? 2 : 1) : st.parameter;
    const z = P.ratioTrace(st.scene, t, reach);
    if (st.t > 0) {
      if (local && geom.r) {
        const arc = Array.from({ length: 65 }, (_, i) => P.ratioTrace(st.scene, i / 32 - 1, 3 * R));
        pl.path(arc, g.c.blue, 2);
      } else {
        pl.curve(eq, g.c.blue, st.t);
      }
    }
    pl.segment(a, b, g.c.muted, [3, 4]);
    pl.segment(a, z, g.c.ink);
    pl.segment(b, z, g.c.blue);
    pl.point(a, "a", g.c.ink);
    pl.point(b, "b", g.c.ink);
    pl.point(z, "z", g.c.blue, g.c.course);
    const rows = [
      ["Fixed marks", "a = " + cx(a) + ", b = " + cx(b)],
      ["Distances", "|z − a| = " + num(distance(z, a)) + " · |z − b| = " + num(distance(z, b))],
      ["Ratio", "k = " + k],
    ];
    if (st.t === 1 && geom.r) rows.push(["Circle", "c = " + cx(geom.mid) + ", r = " + num(geom.r)]);
    const ratio = rows[2][1];
    const caption = local && geom.r ? "Nearby arc of the circle · " + ratio :
      st.t === 1 && geom.r ? rows[3][1] + " · " + ratio : ratio;
    g.footer([rows[1][1], caption]);
    return {
      rows,
      grip: {
        label: "Point z on the ratio set", pixel: pl.pixel(z),
        drag: (p) => {
          const w = pl.world(p);
          if (!geom.r) {
            const d = sub(w, P.ratioTrace(st.scene, 0, reach));
            st.parameter = clamp((d[0] * geom.along[0] + d[1] * geom.along[1]) / reach, -1, 1);
          } else {
            const initial = arg(sub(P.ratioTrace(st.scene, 0, reach), geom.mid));
            const delta = arg(sub(w, geom.mid)) - initial;
            st.parameter = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) / Math.min(Math.PI, reach / geom.r), -1, 1);
          }
        },
        nudge: (dx, dy, step) => {
          const next = st.parameter + (dx || dy) * step / 7;
          st.parameter = geom.r && !local ? ((next + 3) % 2) - 1 : clamp(next, -1, 1);
        },
      },
    };
  }

  function polePoint(st, t) {
    const { m, start, end } = st.scene;
    if (!st.locked) return st.z;
    if (end !== null) return mix(start, end, t);
    if (t === 1) return null;
    return add(m.s, scale(sub(start, m.s), 1 / (1 - t)));
  }

  function poleView(g, st) {
    const { m, start, end } = st.scene;
    const { p, s } = m;
    const z = polePoint(st, st.t);
    const w = P.map(m, z);
    const left = g.plane(0, 2, "Input z", Math.ceil(range(s, start, end)));
    const right = g.plane(1, 2, "Image w", Math.ceil(range(p, P.map(m, start))));
    const dz = sub(z || start, s);
    const ray = abs(dz) ? dz : sub(start, s);
    const imageRay = sub(P.map(m, add(s, ray)), p);
    if (st.locked && st.t > 0) {
      // Draw the same path on both planes. The output samples spread apart near the pole.
      for (let i = 1; i <= 12; i++) {
        const t = st.t * i / 12;
        const sample = polePoint(st, t);
        const mapped = P.map(m, sample);
        if (i < 12 && sample && span(sample) < left.R * 0.86) left.point(sample, "", g.c.line);
        if (st.t > 0 && i < 12 && mapped && span(mapped) < right.R * 0.86) right.point(mapped, "", g.c.line);
      }
    }
    if (!st.scene.hidePole || st.t > 0) {
      left.segment(s, z, g.c.muted, [4, 3]);
      left.point(s, "s", g.c.ink);
    }
    left.point(z, "z", g.c.blue, g.c.course, ray, "below", s);
    if (st.t > 0) {
      right.segment(p, w, g.c.muted, [4, 3]);
      right.point(p, "p", g.c.ink);
      right.point(w, "w", g.c.blue, g.c.course, imageRay, "below", p);
    }
    const gap = z === null ? "∞" : num(distance(z, s));
    const imageGap = w === null ? "∞" : num(distance(w, p));
    const rows = [["Input", "z = " + cx(z) + " · gap = " + gap], ["Image", "w = " + cx(w) + " · gap = " + imageGap]];
    g.footer(st.t ? rows.map((r) => r[1]) : [rows[0][1], "Follow z as it moves"]);
    rows.push(["Split form", P.mapText(m)]);
    return {
      rows,
      grip: {
        label: "Input z", pixel: z && left.pixel(z),
        drag: (xy) => {
          st.z = left.world(xy).map((v, i) => {
            const value = clamp(v, -0.9 * left.R, 0.9 * left.R);
            return Math.abs(value - s[i]) < 0.13 ? s[i] : value;
          });
        },
        nudge: (dx, dy, d) => { st.z = add(st.z, [dx * d, dy * d]).map((v) => clamp(v, -left.R * 0.9, left.R * 0.9)); },
      },
    };
  }

  function stepsView(g, st) {
    const { m, curve, z, toStep } = st.scene;
    // The engine eases the overall reveal. Give the individual moves equal time.
    const progress = (1 - Math.cbrt(1 - st.t)) * toStep;
    const step = st.locked ? Math.min(toStep, Math.floor(progress) + 1) : st.step;
    const previous = P.stepFigure(m, curve, z, Math.max(0, step - 1));
    const target = P.stepFigure(m, curve, z, step);
    const time = progress - step + 1;
    const drawn = st.locked ? P.stepTransition(m, previous, step, 1 - Math.pow(1 - time, 3)) : { ...target, opacity: 1 };
    const extent = (f) => {
      const geom = P.geometry(f.curve);
      return Math.ceil(Math.min(range(f.z) + 4, range(f.z, geom.mid) + (geom.r || 0)));
    };
    const source = st.locked ? previous : P.stepFigure(m, curve, z, 0);
    const left = g.plane(0, 2, st.locked ? P.stepNames[step - 1] : "Start", st.locked ? extent(source) : 5);
    const right = g.plane(1, 2, P.stepNames[step], st.t ? Math.max(extent(previous), extent(target)) : extent(previous));
    left.curve(source.curve, g.c.ink);
    left.point(source.z, st.locked ? "in" : "z", g.c.ink, g.c.course);
    if (step === 2 && st.locked) left.segment(zero, previous.z, g.c.muted, [4, 3]);
    if (st.t) {
      right.curve(drawn.curve, g.c.blue, drawn.opacity);
      if (step === 2) right.segment(zero, drawn.z, g.c.muted, [4, 3]);
      if (drawn.opacity > 0.15) right.point(drawn.z, "out", g.c.blue, g.c.course);
    }
    const rows = [["Move", "Step " + step + " of " + (P.stepNames.length - 1) + " · " + P.stepNames[step]],
      ["Point before", cx(previous.z)], ["Point after", cx(drawn.z)]];
    g.footer(st.t ? [rows[0][1], cx(previous.z) + " → " + cx(drawn.z)] : ["Follow the marked point and its circle"]);
    rows.push(["Split form", P.mapText(m)]);
    return {
      rows,
      grip: {
        label: "Marked point of the starting circle", pixel: left.pixel(z),
        drag: (xy) => changeStart(left.world(xy)),
        nudge: (dx, dy, d) => changeStart(add(z, [dx * d, dy * d])),
      },
    };
    function changeStart(next) {
      const mark = next.map((v) => clamp(v, -3.2, 3.2));
      st.scene.z = mark;
      st.scene.curve = P.stepInput(mark);
    }
  }

  function imagesView(g, st) {
    const { m, shape, showFixed, disc } = st.scene;
    const eq = P.inputCurve(st.scene);
    const image = P.imageCurve(m, eq);
    const a = P.geometry(eq);
    const b = P.geometry(image);
    const fixed = !st.locked || showFixed ? P.fixedPoints(m) : [];
    const radius = (f, cap, base) => Math.ceil(Math.min(cap, Math.max(base, span(f.mid) + (f.r || 0) + 1)));
    const left = g.plane(0, 2, "Original curve", radius(a, 16, range(m.s, ...fixed)));
    const right = g.plane(1, 2, "Image curve", st.t ? radius(b, 16, range(m.p, ...fixed)) : range(m.p));
    const from = (t) => a.r ? add(a.mid, fromPolar(a.r, t * tau)) : add(a.mid, scale(a.along, t * left.R * 0.8));
    const end = disc ? 0.3 : b.kind === "line" ? 0.5 : 1;
    const parameter = st.locked ? end * st.t : st.parameter;
    const z = from(parameter);
    const w = P.map(m, z);
    left.curve(eq, g.c.ink);
    left.point(m.s, "s", g.c.muted, g.c.paper, [1, 0], "below");
    left.point(z, "z", g.c.ink, g.c.course);
    if (st.t > 0) {
      right.curve(image, g.c.blue, st.t);
      for (let i = 1; st.locked && i <= 10; i++) {
        const sample = P.map(m, from(parameter * i / 11));
        if (sample && span(sample) < right.R * 0.86) right.point(sample, "", g.c.line);
      }
      const anchor = b.kind === "line" ? b.mid : zero;
      const nearImage = w === null ? P.map(m, from(parameter - 0.001)) : w;
      const toward = sub(nearImage || add(anchor, [1, 0]), anchor);
      const ray = b.kind === "line" ? scale(b.along, Math.sign(toward[0] * b.along[0] + toward[1] * b.along[1]) || 1) : toward;
      right.point(w, "w", g.c.blue, g.c.course, ray, "above", anchor);
      if (disc) {
        left.point(a.mid, "inside", g.c.blue);
        right.point(P.map(m, a.mid), "outside", g.c.blue, g.c.paper, [1, 0], "below");
      }
      if (st.t === 1) {
        fixed.forEach((f, i) => {
          left.point(f, "F" + (i + 1), g.c.blue, g.c.paper, [1, 0], "below");
          right.point(f, "F" + (i + 1), g.c.blue, g.c.paper, [1, 0], "below");
        });
      }
    }
    const rows = [["Curve", shape + " → " + b.kind], ["Matched point", cx(z) + " → " + cx(w)]];
    if (fixed.length) rows.push(["Fixed points", fixed.map(cx).join(" and ")]);
    g.footer(st.t ? [rows[0][1] + " · " + rows[1][1], st.t === 1 && fixed.length ? "Fixed: " + rows[2][1] : ""] : ["Follow one point from z to w"]);
    rows.push(["Split form", P.mapText(m)]);
    return {
      rows,
      grip: {
        label: "Point on the original curve", pixel: left.pixel(z),
        drag: (xy) => {
          const relative = sub(left.world(xy), a.mid);
          st.parameter = a.r ? (arg(relative) || 0) / tau : clamp(relative[1] / (left.R * 0.8), -1, 1);
        },
        nudge: (dx, dy, d) => {
          const next = st.parameter + (dx || dy) * d / 5;
          st.parameter = a.r ? ((next + 2) % 1) : clamp(next, -1, 1);
        },
      },
    };
  }

  const views = { ratio: ratioView, pole: poleView, steps: stepsView, images: imagesView };
  const fixed = P.fixed();
  const defaults = {
    ratio: () => ({ a: [5, 2], b: [3, 1], k: 1.25 }),
    pole: () => ({ m: { p: [1, -1], q: [2, 0], s: [-1, 1] }, start: [2, 1], end: [-1, 1] }),
    steps: () => ({ m: { p: [1, 1], q: [0, 3], s: [-1, 0] }, curve: P.stepInput([1, 1]), z: [1, 1], toStep: 4 }),
    images: () => ({ m: { p: [1, 0], q: [3, 0], s: [-1, 0] }, shape: "circle", offset: 2, r: 2 }),
  };

  function bench(id) {
    const section = document.querySelector('[data-experiment="' + id + '"]');
    const stage = section.querySelector(".stage");
    const canvas = stage.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const overlay = stage.querySelector(".handles");
    const form = section.querySelector("form");
    const note = stage.querySelector("[data-note]");
    const instruction = note.textContent;
    const rows = form.querySelector("[data-rows]");
    const input = (name) => form.querySelector("[data-" + name + "]");
    const svgNS = "http://www.w3.org/2000/svg";
    const handle = document.createElementNS(svgNS, "g");
    const hit = document.createElementNS(svgNS, "circle");
    handle.setAttribute("class", "pt");
    handle.setAttribute("role", "button");
    hit.setAttribute("class", "hit");
    hit.setAttribute("r", "12");
    handle.appendChild(hit);
    overlay.appendChild(handle);
    let st, grip, drag, queued = false;

    function paint() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(render);
    }

    function render() {
      queued = false;
      const w = stage.clientWidth, h = stage.clientHeight;
      if (w < 80 || h < 130) return;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      overlay.setAttribute("viewBox", "0 0 " + w + " " + h);
      const style = getComputedStyle(stage);
      const token = (key) => style.getPropertyValue("--" + key).trim();
      const c = { ink: token("ink"), muted: token("muted"), line: token("line"), paper: token("paper"),
        blue: token("fau-mark"), course: token("course"), font: token("f-display") || "sans-serif" };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const g = drawing(ctx, c, w, h, token("stack-planes") === "1");
      const screen = views[id](g, st);
      g.drawAxisTags();
      grip = st.locked ? null : screen.grip;
      handle.style.display = grip ? "" : "none";
      handle.setAttribute("tabindex", grip ? "0" : "-1");
      if (grip) {
        handle.setAttribute("transform", "translate(" + grip.pixel.join(" ") + ")");
        handle.setAttribute("aria-label", grip.label + ". Arrow keys move it. Hold Shift to move farther.");
        rows.replaceChildren(...screen.rows.map(([key, value]) => {
          const row = document.createElement("div");
          const name = document.createElement("dt");
          const reading = document.createElement("dd");
          name.textContent = key;
          reading.textContent = value;
          row.append(name, reading);
          return row;
        }));
      }
      const hint = st.locked ? "Predict first, then press Reveal" : instruction;
      const noteText = st.guess ? "Your guess: " + st.guess : hint;
      if (note.textContent !== noteText) note.textContent = noteText;
      note.toggleAttribute("data-guess", Boolean(st.guess));
    }

    function xy(e) {
      const box = stage.getBoundingClientRect();
      return [e.clientX - box.left - stage.clientLeft, e.clientY - box.top - stage.clientTop];
    }
    function near(e) {
      return grip && distance(xy(e), grip.pixel) <= 30;
    }

    stage.addEventListener("pointerdown", (e) => {
      if (drag != null || !near(e)) return;
      e.preventDefault();
      drag = e.pointerId;
      try { stage.setPointerCapture(drag); } catch (_) { /* A cancelled pointer has no capture. */ }
      stage.classList.add("dragging");
      handle.focus({ preventScroll: true });
    });
    stage.addEventListener("pointermove", (e) => {
      if (drag === e.pointerId && grip) {
        grip.drag(xy(e));
        paint();
      } else {
        stage.classList.toggle("can-grab", e.pointerType === "mouse" && !!near(e));
      }
    });
    function release(e) {
      if (e.pointerId !== drag) return;
      drag = null;
      stage.classList.remove("dragging");
    }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => stage.addEventListener(ev, release));
    stage.addEventListener("pointerleave", () => stage.classList.remove("can-grab"));
    handle.addEventListener("keydown", (e) => {
      const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!direction || !grip) return;
      e.preventDefault();
      grip.nudge(...direction, e.shiftKey ? 0.65 : 0.16);
      paint();
    });

    function own(name, min, max) {
      const field = form.querySelector('[data-own="' + name + '"]');
      const value = window.Expr.compile(field.value);
      const n = value.error ? NaN : value.fn(NaN);
      const valid = Number.isFinite(n) && n >= min && n <= max;
      field.setAttribute("aria-invalid", String(!valid));
      if (!valid) return { error: "Enter a number from " + num(min) + " to " + num(max) + " for " + field.labels[0].textContent.trim() + "." };
      return { value: n };
    }
    function syncControls() {
      if (id === "steps") {
        input("prev").disabled = st.step === 0;
        input("next").disabled = st.step === P.stepNames.length - 1;
        input("step").textContent = "Step " + st.step + " of " + (P.stepNames.length - 1) + " · " + P.stepNames[st.step];
      } else if (id === "images") {
        const line = st.scene.shape === "line";
        form.querySelector("[data-radius-row]").hidden = line;
        form.querySelector('[data-own="radius"]').disabled = line;
      }
    }
    function update(e) {
      if (st.locked) return;
      const s = st.scene;
      let error;
      if (id === "ratio") {
        const k = own("ratio", 0.25, 4);
        error = k.error;
        if (!error) s.k = k.value;
      } else if (id === "pole" || id === "steps") {
        const q = own(id === "pole" ? "strength" : "stretch", 0.25, 6);
        error = q.error;
        s.m.q = fromPolar(q.value ?? abs(s.m.q), +input("turn").value * Math.PI / 2);
      } else {
        s.shape = input("shape").value;
        const offset = own("offset", -5, 5);
        const radius = s.shape === "line" ? { value: s.r } : own("radius", 0.25, 5);
        error = offset.error || radius.error;
        if (!offset.error) s.offset = offset.value;
        if (!radius.error) s.r = radius.value;
        if (e && e.target === input("shape")) st.parameter = 0.15;
      }
      form.querySelector("[data-own-msg]").textContent = error || "";
      syncControls();
      paint();
    }
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    if (id === "steps") {
      for (const [name, delta] of [["prev", -1], ["next", 1]]) {
        input(name).addEventListener("click", () => {
          st.step = clamp(st.step + delta, 0, P.stepNames.length - 1);
          syncControls();
          paint();
        });
      }
    } else if (id === "pole") {
      input("at-pole").addEventListener("click", () => {
        st.z = st.scene.m.s;
        paint();
      });
    }
    window.addEventListener("resize", paint);
    if (window.ResizeObserver) new ResizeObserver(paint).observe(stage);
    if (window.MutationObserver) new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    function reset(scene, locked) {
      drag = null;
      grip = null;
      stage.classList.remove("dragging", "can-grab");
      st = { scene, locked, t: locked ? 0 : 1, z: scene.start, step: 0, parameter: 0.15, guess: null };
      if (!locked) {
        form.reset();
        update();
      }
      paint();
    }
    function challenge(q) {
      return {
        ...q,
        options: q.options.map((label) => [label, label]),
        stage: () => reset(q.scene, true),
        preview: (guess) => { st.guess = guess; paint(); },
        reveal: () => {
          const shown = st;
          return Lab.tween(1600, (t) => {
            if (st === shown) {
              st.t = t;
              paint();
            }
          });
        },
      };
    }

    Lab.experiment({
      id, title: title[id],
      card: section.querySelector(".challenge"),
      lock(on) { if (st) st.locked = on; },
      setup(c) { c.stage(); },
      sandbox: () => reset(defaults[id](), false),
      challenges: fixed[id].map(challenge),
      generate: () => challenge(P.generated(id)),
    });
  }

  Object.keys(views).forEach(bench);
})();
