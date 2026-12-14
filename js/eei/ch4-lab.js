/* EEI Chapter 4 experiments: predict a magnetic result, then reveal it on the bench. */
(function () {
  const P = window.EEI4;
  const W = 360, H = 310;
  const RADIUS_X = 50, RADIUS_WIDTH = 260, RADIUS_Y = 207;
  const forceDirections = ["Away from you (−z)", "Zero force", "Towards you (+z)"];
  const mm = (value) => value * 1e-3;
  const degrees = (angle) => angle * Math.PI / 180;
  const between = (start, end, t) => start + (end - start) * t;
  const wire = (s, rho = s.rho) => P.wireField(s.I, mm(2), mm(rho));
  const toroid = (s, rho = s.rho) => P.toroidField(s.N, s.I, mm(40), mm(44), mm(rho));
  const boundary = (s) => P.interfaceFields(s.mu1, s.mu2, s.Hn, s.Ht);
  const coil = (s) => P.toroidInductance(s.N, s.I, s.mu, mm(s.a), mm(s.b), mm(s.h));
  const gap = (s) => P.airGap(mm(s.length), s.area * 1e-6, s.mu, mm(s.gap), s.N, s.I,
    s.mode === "target" ? s.target * 1e-3 : undefined);
  const force = (s) => P.wireForce(s.I, s.length, s.B, s.angle);

  function fmt(value, unit = "", digits = 3) {
    if (value === 0) return unit === "°" ? "0°" : ["0", unit].filter(Boolean).join(" ");
    const prefixes = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]];
    const magnitude = Math.abs(value);
    const [scale, prefix] = unit && unit !== "°" && unit !== "turns"
      ? prefixes.find(([scale]) => magnitude >= 0.9995 * scale) || prefixes.at(-1)
      : [1, ""];
    const number = Number((magnitude / scale).toPrecision(digits));
    const text = (value < 0 ? "−" : "") + number;
    return unit === "°" ? text + unit : [text, prefix + unit].filter(Boolean).join(" ");
  }

  function drawing(ctx, colours, font, mono) {
    const { ink, line, muted } = colours;
    function path(points, color, width = 2, dash = []) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function segment(x, y, x1, y1, color = line, width, dash) {
      path([[x, y], [x1, y1]], color, width, dash);
    }
    function arrow(x, y, x1, y1, color = ink) {
      const length = Math.hypot(x1 - x, y1 - y);
      if (length < 1) return;
      const a = Math.atan2(y1 - y, x1 - x), head = Math.min(7, length * 0.6);
      segment(x, y, x1, y1, color, 2.5);
      path([[x1 - head * Math.cos(a - 0.5), y1 - head * Math.sin(a - 0.5)], [x1, y1],
        [x1 - head * Math.cos(a + 0.5), y1 - head * Math.sin(a + 0.5)]], color, 2.5);
    }
    function circle(x, y, radius, stroke, fill, dash = []) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    function rect(x, y, width, height, fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, width, height);
    }
    function area(points, fill) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.fill();
      ctx.restore();
    }
    function label(value, x, y, color = ink, size = 14, maxWidth = 330, family = font) {
      ctx.fillStyle = color;
      ctx.font = "600 " + size + "px " + family;
      ctx.textAlign = "center";
      ctx.fillText(value, x, y, maxWidth);
    }
    function read(...lines) {
      lines.forEach((value, i) => label(value, 180, 236 + i * 19, ink, 13, 330, mono));
    }
    function direction(x, y, sign, color, radius = 11, dash = []) {
      circle(x, y, radius, color, null, dash);
      if (sign > 0) circle(x, y, radius * 0.24, null, color);
      else if (sign < 0) {
        const d = radius * 0.44;
        segment(x - d, y - d, x + d, y + d, color);
        segment(x - d, y + d, x + d, y - d, color);
      } else segment(x - 4, y, x + 4, y, muted);
    }
    function tintCircle(x, y, radius) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      circle(x, y, radius, null, colours.blue);
      ctx.restore();
    }
    return { ...colours, path, segment, arrow, circle, rect, area, label, read, direction, tintCircle };
  }

  // Show the perpendicular projection before the out-of-plane force symbol grows.
  function drawForce(d, s, t, guess) {
    const result = force(s), a = degrees(s.angle);
    const x = 119, y = 124, fieldLength = 77 * s.B / Math.max(0.4, s.B);
    const Bx = x + fieldLength * Math.cos(a), By = result.perpendicular ? y - fieldLength * Math.sin(a) : y;
    d.segment(28, y, 212, y, d.ink, 3);
    d.label("+x", 221, 130, d.muted, 12);
    if (s.I) d.arrow(119 - 43 * Math.sign(s.I), 153, 119 + 43 * Math.sign(s.I), 153);
    d.label("I = " + fmt(s.I, "A"), x, 178);
    if (s.B) d.arrow(x, y, Bx, By, d.blue);
    d.label("B = " + fmt(s.B, "T") + " at " + fmt(s.angle, "°"), 119, 30, d.ink);
    d.label("Force along z", 278, 82);
    if (t > 0 && result.perpendicular) {
      d.segment(Bx, By, x, By, d.muted, 1, [4, 4]);
      d.arrow(x, y, x, y + (By - y) * t, d.blue);
    }
    if (t > 0) d.direction(278, y, Math.sign(result.Fz), d.ink, 11 + 17 * t * Math.min(1, Math.abs(result.Fz) / 0.3));
    const guessedDirection = forceDirections.indexOf(guess);
    if (guessedDirection !== -1) d.direction(278, 175, guessedDirection - 1, d.muted, 10, [3, 3]);
    if (t === 1) {
      const direction = result.Fz === 0 ? "zero force" : result.Fz > 0 ? "towards you" : "away from you";
      d.read("Bᵧ = " + fmt(result.perpendicular, "T"), "Fz = " + fmt(result.Fz, "N") + "  ·  " + direction);
      return "Signed perpendicular flux density " + fmt(result.perpendicular, "T") + ". Force along z " + fmt(result.Fz, "N") + ", " + direction + ".";
    }
  }

  function radiusRuler(d, rho, max) {
    d.segment(RADIUS_X, RADIUS_Y, RADIUS_X + RADIUS_WIDTH, RADIUS_Y, d.muted);
    d.label("0", RADIUS_X - 16, RADIUS_Y + 4, d.muted, 12);
    d.label(max + "", RADIUS_X + RADIUS_WIDTH + 18, RADIUS_Y + 4, d.muted, 12);
    d.label("Contour radius (mm)", 180, 193, d.muted, 13);
    d.circle(RADIUS_X + RADIUS_WIDTH * rho / max, RADIUS_Y, 5, d.ink, d.paper);
  }

  // Both panels use the same moving radius, crossing the conductor edge on one continuous sweep.
  function drawWire(d, s, t) {
    const rho = (s.sweepTo ?? s.rho) * t;
    const result = wire(s, rho);
    const r = 8.6 * rho;
    d.circle(86, 102, 17.2, d.ink, d.course);
    if (!s.sweepTo && t < 1 && s.rho > 0) d.circle(86, 102, 8.6 * s.rho, d.line, null, [4, 4]);
    if (t > 0) {
      d.circle(86, 102, Math.min(17.2, r), null, d.blue);
      if (r > 1 && s.I) d.arrow(86, 102 - r, 86 - Math.sign(s.I) * Math.min(18, r), 102 - r, d.ink);
    }
    if (r > 0) d.circle(86, 102, r, d.muted, null, [4, 4]);
    d.direction(86, 102, Math.sign(s.I), d.ink, 8);
    d.label("Wire radius 2 mm", 86, 177, d.muted, 12);

    const x = (mm) => 184 + 17.5 * mm;
    const peak = Math.abs(wire(s, 2).H);
    const y = (field) => 153 - 97 * Math.abs(field) / (peak || 1);
    d.arrow(x(0), y(0), x(8) + 10, y(0), d.muted);
    d.arrow(x(0), y(0), x(0), 40, d.muted);
    d.segment(x(2), 51, x(2), y(0), d.line, 1, [4, 4]);
    d.label("|Hφ| (A/m)", 225, 33, d.ink, 13);
    d.label("2", x(2), 170, d.muted, 12);
    d.label("ρ (mm)", 310, 170, d.muted, 12);
    if (t > 0) {
      // Trace the visited radii, including the kink at the wire surface.
      const points = Array.from({ length: Math.floor(rho * 5) + 1 }, (_, i) => [x(i / 5), y(wire(s, i / 5).H)]);
      d.path([...points, [x(rho), y(result.H)]], d.blue);
      if (!s.sweepTo && t === 1) {
        const remaining = Array.from({ length: 41 }, (_, i) => i / 5).filter((r) => r > rho);
        d.path([[x(rho), y(result.H)], ...remaining.map((r) => [x(r), y(wire(s, r).H)])], d.blue);
      }
      d.circle(x(rho), y(result.H), 5, d.ink, d.course);
      if (peak && rho >= 2 && s.sweepTo) {
        d.circle(x(2), y(peak), 4, d.ink, d.paper);
        d.label("Peak: " + fmt(peak, "A/m"), 275, 48, d.ink, 12);
      }
    }
    radiusRuler(d, t === 0 && !s.sweepTo ? s.rho : rho, 8);
    if (t > 0) return contourReadout(d, rho, result);
  }

  function contourReadout(d, rho, result) {
    const readout = "Enclosed current " + fmt(result.enclosed, "A") + "  ·  Hφ " + fmt(result.H, "A/m");
    d.read("At ρ = " + fmt(mm(rho), "m"), readout);
    return "At contour radius " + fmt(mm(rho), "m") + ". " + readout;
  }

  function drawToroid(d, s, t) {
    const rho = s.rho * t;
    const x = 103, y = 101, scale = 1.32, r = rho * scale;
    d.circle(x, y, 44 * scale, d.ink, d.course);
    d.circle(x, y, 40 * scale, d.ink, d.paper);
    if (t < 1 && s.rho > 0) d.circle(x, y, s.rho * scale, d.line, null, [4, 4]);
    if (t > 0 && r > 0) {
      d.tintCircle(x, y, r);
    }
    if (r > 0) d.circle(x, y, r, d.muted, null, [4, 4]);
    // Six representative pairs stand for N crossings of each sign around the winding.
    const count = Math.min(6, s.N);
    [40, 44].forEach((radius, side) => {
      for (let i = 0; i < count; i++) {
        const a = 2 * Math.PI * i / count - Math.PI / 2 + side * 0.12;
        const sign = Math.sign(s.I) * (side ? -1 : 1);
        d.direction(x + Math.cos(a) * radius * scale, y + Math.sin(a) * radius * scale, sign, d.ink, 4);
      }
    });
    d.label("Ideal tightly wound toroid", 245, 47, d.ink, 13, 184);
    d.label("Core radii: 40 and 44 mm", 245, 67, d.muted, 12, 184);
    d.label(s.N + " turns  ·  " + fmt(s.I, "A") + " per turn", 245, 89, d.ink, 13, 184);
    if (t > 0) {
      d.label("Inner current: " + fmt(rho >= 40 ? s.N * s.I : 0, "A"), 245, 116);
      d.label("Return current: " + fmt(rho >= 44 ? -s.N * s.I : 0, "A"), 245, 138);
      const Hphi = toroid(s, rho).H;
      if (Hphi) {
        const a = -Math.PI / 3, ax = x + r * Math.cos(a), ay = y + r * Math.sin(a);
        const halfLength = Math.sign(Hphi) * 13 * 40 / rho;
        const dx = halfLength * Math.sin(a), dy = -halfLength * Math.cos(a);
        d.arrow(ax - dx, ay - dy, ax + dx, ay + dy, d.blue);
      }
    }
    radiusRuler(d, t === 0 ? s.rho : rho, 60);
    if (t > 0) return contourReadout(d, rho, toroid(s, rho));
  }

  function drawBoundary(d, s, t) {
    const r = boundary(s);
    // Each panel has one scale. Dashed projections compare the normal and tangential components.
    function panel(cx, title, n1, t1, n2, t2) {
      const y = 131, scale = 65 / (Math.max(Math.hypot(n1, t1), Math.hypot(n2, t2)) || 1);
      const x1 = cx - n1 * scale, y1 = y + t1 * scale;
      const x2 = cx + n2 * scale * t, y2 = y - t2 * scale * t;
      d.rect(cx - 77, 54, 77, 160, d.panel);
      d.rect(cx, 54, 77, 160, d.paper);
      d.segment(cx, 54, cx, 214, d.ink);
      d.arrow(cx - 77, y, cx + 77, y, d.muted);
      d.label(title, cx, 29);
      d.label("1", cx - 60, 73, d.muted);
      d.label("2", cx + 60, 73, d.muted);
      d.segment(x1, y1, x1, y, d.muted, 1, [4, 4]);
      d.segment(x1, y1, cx, y1, d.muted, 1, [4, 4]);
      d.arrow(x1, y1, cx, y, d.blue);
      if (t > 0) {
        d.segment(x2, y2, x2, y, d.muted, 1, [4, 4]);
        d.segment(x2, y2, cx, y2, d.muted, 1, [4, 4]);
        d.arrow(cx, y, x2, y2, d.blue);
      }
    }
    panel(93, "Flux density B", r.Bn, r.Bt1, r.Bn, r.Bt2);
    panel(267, "Field strength H", s.Hn, r.Ht, r.Hn2, r.Ht);
    if (t === 1) {
      const angles = s.Hn || s.Ht ? fmt(r.alpha1, "°") + " → " + fmt(r.alpha2, "°") : "no field";
      d.read("Both sides: normal B " + fmt(r.Bn, "T") + "  ·  tangential H " + fmt(r.Ht, "A/m"),
        "Side 2: normal H " + fmt(r.Hn2, "A/m") + "  ·  tangential B " + fmt(r.Bt2, "T"),
        "Angles from normal: " + angles);
      return "Normal B " + fmt(r.Bn, "T") + ", tangential H " + fmt(r.Ht, "A/m")
        + " on both sides. Side 2 normal H " + fmt(r.Hn2, "A/m") + ", tangential B " + fmt(r.Bt2, "T")
        + ". Angles from the normal: " + angles + ".";
    }
    d.label("Relative permeabilities: " + s.mu1 + " and " + s.mu2, 180, 236);
  }

  // The filled area under B adds up the flux through one turn.
  function drawCoil(d, s, t) {
    const start = { ...s, N: s.compareTurns ?? s.N, I: s.compareCurrent ?? s.I };
    const turns = Math.round(between(start.N, s.N, t));
    const current = between(start.I, s.I, t);
    const now = { ...s, N: turns, I: current };
    const result = coil(now), before = coil(start);
    const comparing = Boolean(s.compareTurns || s.compareCurrent);
    const sweep = comparing ? 1 : Math.min(1, t / 0.55);
    const linkProgress = comparing ? 1 : Math.max(0, (t - 0.55) / (1 - 0.55));
    const left = 40, width = 135, base = 158;
    const maxDrive = Math.max(start.N * start.I, s.N * s.I);
    const fieldHeight = maxDrive ? 82 * turns * current / maxDrive : 0;
    const points = Array.from({ length: 25 }, (_, i) => {
      const f = sweep * i / 24;
      return [left + width * f, base - fieldHeight * s.a / between(s.a, s.b, f)];
    });
    d.label("Flux density across the core", 108, 39, d.ink, 13);
    d.rect(left, 64, width, 94, d.panel);
    d.segment(left, base, left + width, base, d.muted);
    d.label(s.a + " mm", left + 6, 176, d.muted, 12);
    d.label(s.b + " mm", left + width - 6, 176, d.muted, 12);
    d.label(fieldHeight && !comparing && sweep === 1 ? "Dashed: mean-path field" : "Radius from the centre", 108, 198, d.muted, 12);
    if (t > 0 || comparing) {
      d.area([[left, base], ...points, [left + width * sweep, base]], d.blue);
      if (fieldHeight && !comparing && sweep === 1) {
        const meanY = base - fieldHeight * s.a / ((s.a + s.b) / 2);
        d.segment(left, meanY, left + width, meanY, d.muted, 1.5, [4, 3]);
      }
      d.path(points, d.blue);
    }

    if (s.compareCurrent) {
      d.label("Stored energy", 271, 39);
      d.path([[231, base], [231, base - 82], [260, base - 82], [260, base]], d.muted, 1.5);
      const energyHeight = 82 * result.energy / before.energy;
      d.rect(282, base - energyHeight, 29, energyHeight, d.blue);
      d.segment(220, base, 321, base, d.muted);
      d.label("Before", 245, 176, d.muted, 12);
      d.label("Now", 297, 176, d.muted, 12);
      d.label("Current " + fmt(current, "A"), 271, 198, d.ink, 13);
    } else {
      d.label(turns + " winding turns", 271, 39);
      const strokes = s.compareTurns ? Math.round(6 * turns / s.N) : Math.min(6, turns);
      for (let i = 0; i < strokes; i++) {
        const x = 228 + i * 17;
        const linked = current && linkProgress > (i + 0.5) / strokes;
        d.path([[x, 148], [x - 7, 86], [x + 5, 65], [x + 12, 126], [x, 148]], linked ? d.blue : d.ink);
      }
      if (current && linkProgress) d.arrow(211, 108, 211 + 115 * linkProgress, 108, d.blue);
      d.label("Same flux in each turn", 271, 198, d.muted, 12);
    }

    if (!t) return;
    if (!comparing && t < 1) {
      const swept = coil({ ...now, b: between(s.a, s.b, sweep) }).flux;
      const counted = Math.floor(turns * linkProgress);
      d.read("Flux swept per turn: " + fmt(swept, "Wb"), "Turns counted: " + counted + " of " + turns,
        "Linkage so far: " + fmt(swept * counted, "Wb"));
      return;
    }
    const summary = s.compareTurns ? "Inductance ×" + fmt(result.L / before.L) : s.compareCurrent ?
      "Energy: " + fmt(before.energy, "J") + " → " + fmt(result.energy, "J") :
      "L = " + fmt(result.L, "H") + "  ·  mean-path L ≈ " + fmt(result.mean, "H");
    d.read("One turn: " + fmt(result.flux, "Wb") + "  ·  linkage: " + fmt(result.linkage, "Wb"), summary,
      comparing ? "L = " + fmt(result.L, "H") : "Stored energy: " + fmt(result.energy, "J"));
    if (t === 1) return "Inductance " + fmt(result.L, "H") + ". Mean-path estimate " + fmt(result.mean, "H") +
      ". Flux through one turn " + fmt(result.flux, "Wb") + ", linkage " + fmt(result.linkage, "Wb") +
      ", energy " + fmt(result.energy, "J") + ". " + (comparing ? summary + "." : "");
  }

  // The cut is exaggerated. The continuous flux path and the split in voltage tell different stories.
  function drawGap(d, s, t) {
    const startGap = s.compareGap ?? 0;
    const currentGap = between(startGap, s.gap, t);
    const result = gap({ ...s, gap: currentGap }), before = gap({ ...s, gap: startGap });
    const cut = 30 * Math.sqrt(currentGap / 5);
    const core = [[251, 103 - cut], [251, 62], [65, 62], [65, 144], [251, 144], [251, 103 + cut]];
    d.path(core, d.course, 22);
    let winding = Math.min(6, s.N ?? 6);
    if (s.mode === "target") {
      winding = t > 0 || s.compareGap ? Math.max(1, Math.round(6 * result.turns / gap(s).turns)) : 0;
    }
    for (let i = 0; i < winding; i++) {
      const y = 74 + 10 * i;
      d.segment(51, y, 79, y + 6, d.ink, 2);
    }
    d.label("Core and winding", 124, 37, d.ink);
    d.label("Air gap", 308, 88);
    d.label(t ? fmt(mm(currentGap), "m") : fmt(mm(startGap), "m"), 308, 108);
    if (t === 0 && s.gap !== startGap) d.label("Opens to " + fmt(mm(s.gap), "m"), 308, 128, d.muted, 12, 86);
    if (t > 0 && result.flux) {
      const thickness = 1.5 + 3 * result.B / before.B;
      d.path([...core, core[0]], d.blue, thickness);
      if (cut > 4) d.arrow(251, 103 + cut, 251, 103 - cut, d.blue);
      d.arrow(153, 144, 188, 144, d.blue);
      d.arrow(159, 62, 124, 62, d.blue);
    }
    if (t > 0) {
      const coreShare = result.coreR / result.R;
      const corePercent = Math.round(100 * coreShare);
      d.label(s.I ? "Share of magnetic voltage drop" : "Share of total reluctance", 180, 173, d.muted, 13);
      d.rect(43, 182, 274 * coreShare, 9, d.blue);
      d.rect(43 + 274 * coreShare, 182, 274 * (1 - coreShare), 9, d.course);
      d.label("Core " + corePercent + "%", 93, 210, d.ink, 12);
      d.label("Air " + (100 - corePercent) + "%", 257, 210, d.ink, 12);
      const turnCount = s.compareGap ? fmt(before.turns) + " → " + fmt(result.turns, "turns") : fmt(result.turns, "turns");
      const density = s.compareGap ? fmt(before.B, "T") + " → " + fmt(result.B, "T") : fmt(result.B, "T");
      d.read("Reluctance: " + fmt(result.R, "A/Wb") + "  ·  Aₗ = " + fmt(result.AL, "H"),
        turnCount + "  ·  L = " + fmt(result.L, "H"), "Flux density: " + density);
      if (t !== 1) return;
      return "Total reluctance " + fmt(result.R, "A/Wb") + ", inductance factor " + fmt(result.AL, "H")
        + ", " + turnCount + ", inductance " + fmt(result.L, "H")
        + ", flux density " + density + ". Core " + corePercent
        + "% of the " + (s.I ? "magnetic voltage drop." : "total reluctance.");
    }
  }

  // Keep the correct key and the plotted result tied to the same physics calculation.
  function question(id, short, prompt, state, answer, choices, why, position) {
    const labels = [...new Set(choices)].filter((label) => label !== answer);
    if (position === undefined) {
      labels.splice(Math.floor(Math.random() * (labels.length + 1)), 0, answer);
    } else {
      labels.splice(position, 0, answer);
    }
    return { id, short, prompt, state, answer, options: labels.map((label) => [label, label]), why };
  }

  function numeric(id, short, prompt, state, unit, value, wrong, why, position) {
    const answer = fmt(value, unit);
    return question(id, short, prompt, state, answer, wrong.map((n) => fmt(n, unit)), why(answer), position);
  }

  const pick = (items) => items[Math.floor(Math.random() * items.length)];
  const frac = (top, bottom) => '<span class="frac"><span>' + top + '</span><span>' + bottom + '</span></span>';
  const forceBase = { I: 3, length: 0.25, B: 0.4, angle: 30 };
  const wireBase = { I: 6, rho: 1 };
  const toroidBase = { N: 300, I: 0.4, rho: 42 };
  const boundaryBase = { mu1: 4, mu2: 1, Hn: 25, Ht: 50 };
  const coilBase = { N: 120, I: 0.4, mu: 80, a: 30, b: 50, h: 10 };
  const gapBase = { length: 100, area: 100, mu: 2000, gap: 1, N: 200, I: 0.25, mode: "turns", target: 0.5 };
  const targetBase = { ...gapBase, length: 94.2, mu: 1000, gap: 2, I: 0.4, mode: "target" };
  function forcePrompt(s) {
    return "A " + fmt(s.length, "m") + " wire carries " + fmt(Math.abs(s.I), "A") +
      " to the " + (s.I < 0 ? "left (−x)" : "right (+x)") + ". A uniform " + fmt(s.B, "T") +
      " field is at " + fmt(s.angle, "°") + " from +x (positive angles turn anticlockwise).";
  }
  function forceMagnitude(id, short, s, position) {
    const result = force(s), full = Math.abs(s.I) * s.length * s.B;
    return numeric(id, short, forcePrompt(s) + " What is the force magnitude?", s, "N", Math.abs(result.Fz),
      [full, full * Math.abs(Math.cos(degrees(s.angle)))],
      (answer) => "Only the perpendicular field component contributes. Multiply its magnitude by the current magnitude and wire length. " +
        "|<var>F</var>| ≈ " + fmt(Math.abs(s.I), "A") + " · " + fmt(s.length, "m") + " · " +
        fmt(Math.abs(result.perpendicular), "T", 6) + " ≈ " + answer + ".", position);
  }
  function forceDirection(id, short, s, position) {
    const { Fz, perpendicular } = force(s);
    const answer = forceDirections[Math.sign(Fz) + 1];
    return question(id, short, forcePrompt(s) + " Which way does the force point?", s, answer,
      ["Towards you (+z)", "Away from you (−z)", "Zero force"],
      Fz === 0 ? "The field runs along the wire, so its perpendicular component is zero. That leaves zero force." :
        "Point the fingers of your right hand " + (s.I < 0 ? "left" : "right") + " along the current and curl them " +
        (perpendicular < 0 ? "down" : "up") + " towards the " + fmt(Math.abs(perpendicular), "T") +
        " perpendicular field component. Your thumb points " + (Fz < 0 ? "away from you" : "towards you") +
        ", with a force of " + fmt(Math.abs(Fz), "N") + ".", position);
  }

  function wirePrompt(s) {
    return "A long wire of radius 2 mm carries " + fmt(s.I, "A") +
      " out of the page, spread evenly across the wire. Take a circle of radius " + fmt(mm(s.rho), "m") + " centred on the wire.";
  }
  function wireStrength(id, short, s, position) {
    const r = wire(s);
    const surface = wire(s, 2).H;
    const wrongBranch = s.rho < 2 ? P.wireField(s.I, mm(s.rho), mm(s.rho)).H : surface * s.rho / 2;
    return numeric(id, short, wirePrompt(s) + " What is the field strength along the circle?", s, "A/m", r.H,
      [wrongBranch, surface],
      (answer) => "The contour encloses " + fmt(r.enclosed, "A", 5) +
        (s.rho < 2 ? " because it covers only part of the uniformly conducting disk. " : ", the full current. ") +
        "Divide by the circumference, 2π · " + fmt(mm(s.rho), "m") + ", to get " + answer + ".", position);
  }

  function toroidPrompt(s) {
    return "An ideal toroid has radii 40 mm and 44 mm and " + s.N + " turns carrying " + fmt(s.I, "A") +
      " each. Take an anticlockwise circle of radius " + s.rho + " mm. The inner crossings count positive.";
  }
  function toroidEnclosed(id, short, s, position) {
    const result = toroid(s);
    const outside = s.rho >= 44;
    return numeric(id, short, toroidPrompt(s) + " What is its signed enclosed current?", s, "A", result.enclosed,
      [s.N * s.I, 2 * s.N * s.I],
      (answer) => (outside ? "Each turn crosses the disk twice in opposite senses. Adding the signed crossings gives " :
        "The disk lies in the hole and contains no winding crossings. Its enclosed current is ") +
        answer + ", so the ideal field there is zero.", position);
  }
  function toroidStrength(id, short, s, position) {
    const result = toroid(s);
    return numeric(id, short, toroidPrompt(s) + " What is the field strength along the circle?", s, "A/m",
      result.H, [result.H / s.N, result.H * 2],
      (answer) => "The disk meets one positive crossing per turn, so it encloses " + s.N + " · " + fmt(s.I, "A") +
        " = " + fmt(result.enclosed, "A") + ". Divide by the circumference, 2π · " + s.rho +
        " mm, to get " + answer + ".", position);
  }

  function boundaryPrompt(s) {
    return "Relative permeability is " + s.mu1 + " on side 1 and " + s.mu2 +
      " on side 2, with no free surface current. On side 1, H is " + fmt(s.Hn, "A/m") +
      " across the boundary (normal) and " + fmt(s.Ht, "A/m") + " along it (tangential).";
  }
  function refraction(id, s, position) {
    const r = boundary(s), wrongRatio = P.interfaceFields(s.mu2, s.mu1, s.Hn, s.Ht);
    return numeric(id, "Angle in material 2", boundaryPrompt(s) + " What is the angle from the normal on side 2?",
      s, "°", r.alpha2, [r.alpha1, wrongRatio.alpha2],
      (answer) => "Match normal <var>B</var> and tangential <var>H</var>. On side 2, the angle is arctan of " +
        frac(fmt(r.Ht, "A/m"), fmt(r.Hn2, "A/m")) + ", which gives " + answer + ".", position);
  }

  function coilPrompt(s) {
    return "An ideal rectangular toroid has " + s.N + " turns, μr = " + s.mu + ", radii " + s.a + " and " + s.b +
      " mm, and height " + s.h + " mm.";
  }
  function inductance(id, s, position) {
    const r = coil(s);
    return numeric(id, "Integrated inductance", coilPrompt(s) + " What inductance do you get by integrating the field?", s,
      "H", r.L, [r.mean, r.L / s.N],
      (answer) => "The field falls with radius. Adding up the flux in thin slices gives ln " + frac(s.b, s.a) + " ≈ " +
        fmt(Math.log(s.b / s.a), "", 6) + " when integrated across the core. Multiply the logarithm by " +
        frac("μ<var>N</var><sup>2</sup><var>h</var>", "2π") + " with μ = μ₀μᵣ to get " + answer +
        ". The mean-radius estimate gives " + fmt(r.mean, "H") + ".", position);
  }

  function gapPrompt(s) {
    return "A core of material path length " + fmt(mm(s.length), "m") + " and μr = " + s.mu +
      " has a " + s.gap + " mm air gap with the same " + s.area + " mm² cross section. Neglect fringing and leakage.";
  }
  function targetTurns(id, s, position) {
    const result = gap(s), sealed = gap({ ...s, gap: 0 });
    return numeric(id, "Turns at fixed inductance", gapPrompt(s) + " How many turns give " +
      fmt(s.target * 1e-3, "H") + " before rounding to whole turns?", s, "turns", result.turns,
      [sealed.turns, sealed.turns * result.R / sealed.R],
      (answer) => "The series reluctance is about " + fmt(result.R, "A/Wb", 6) +
        ". Take the square root of the product of the unrounded reluctance and " + fmt(s.target * 1e-3, "H") +
        " to get " + answer + ". Leaving out the gap gives only " + fmt(sealed.turns, "turns") + ".", position);
  }

  const experiments = [
    {
      id: "wire-force", title: "4.2 Wire force", ref: "4.2", draw: drawForce,
      challenges: [
        forceDirection("parallel", "Parallel field", { ...forceBase, angle: 0 }, 2),
        forceMagnitude("oblique", "Oblique field", forceBase, 1),
        forceDirection("reverse-current", "Reversed current", { ...forceBase, I: -3, angle: 90 }, 0),
        forceDirection("reverse-both", "Two reversals", { ...forceBase, I: -3, angle: -150 }, 2),
      ],
      generate: () => forceMagnitude("gen-wire-force", "Force magnitude",
        { I: pick([2, 4, 6]), B: pick([0.1, 0.2, 0.5]), length: pick([0.15, 0.25, 0.5]), angle: pick([30, 60]) }),
    },
    {
      id: "wire-field", title: "4.3 Straight-wire field", ref: "4.3", draw: drawWire, radiusMax: 8,
      challenges: [
        numeric("interior-current", "Current inside the contour", wirePrompt(wireBase) + " How much current is enclosed?",
          wireBase, "A", wire(wireBase).enclosed, [6, 3],
          (answer) => "Uniform current density means the enclosed current follows the area fraction. Half the radius gives one quarter of 6 A, so the contour encloses " + answer + ".", 2),
        wireStrength("interior-field", "Field inside the wire", wireBase, 0),
        wireStrength("exterior-field", "Field outside the wire", { ...wireBase, rho: 6 }, 1),
        numeric("field-peak", "Field on the surface", "The same long 2 mm radius wire carries 6 A uniformly. Which of the radii 1, 2 and 6 mm has the strongest field?",
          { ...wireBase, rho: 2, sweepTo: 6 }, "m", mm([1, 2, 6].reduce((best, rho) => wire(wireBase, rho).H > wire(wireBase, best).H ? rho : best)),
          [mm(1), mm(6)], (answer) => "Inside, the enclosed current grows with radius squared and the field grows linearly. Outside, the current is fixed and only the circumference grows. The two branches meet at the maximum at " + answer + ".", 1),
      ],
      generate: () => wireStrength("gen-wire-field", "Field at a chosen radius",
        { I: pick([2, 4, 6, 8, 10]), rho: pick([0.5, 1.5, 3, 5, 7, 8]) }),
    },
    {
      id: "toroid-field", title: "4.3 Toroid field", ref: "4.3", draw: drawToroid, radiusMax: 60,
      challenges: [
        toroidEnclosed("hole", "Contour in the hole", { ...toroidBase, rho: 30 }, 0),
        toroidStrength("mean-radius", "Field at the mean radius", toroidBase, 2),
        toroidEnclosed("outside", "Return crossings", { ...toroidBase, rho: 50 }, 1),
        numeric("inner-radius", "Stronger field at smaller radius",
          toroidPrompt({ ...toroidBase, rho: 40 }) + " What is the field strength just inside the core at that radius?",
          { ...toroidBase, rho: 40 }, "A/m", toroid(toroidBase, 40).H, [toroid(toroidBase).H, 0],
          (answer) => "The enclosed current is still " + fmt(toroid(toroidBase).enclosed, "A") +
            ". Its shorter path increases the field from " + fmt(toroid(toroidBase).H, "A/m") + " at the mean radius to " + answer + ".", 2),
      ],
      generate: () => toroidStrength("gen-toroid-field", "Field within the core",
        { N: pick([120, 240, 300, 400]), I: pick([0.3, 0.5, 0.8]), rho: pick([41, 42, 43]) }),
    },
    {
      id: "field-refraction", title: "4.4 Field refraction", ref: "4.4", draw: drawBoundary,
      challenges: [
        numeric("normal-h", "Normal field strength", boundaryPrompt(boundaryBase) + " What is the normal H on side 2?",
          boundaryBase, "A/m", boundary(boundaryBase).Hn2, [25, 6.25],
          (answer) => "Normal <var>B</var> is continuous. Side 2 has one quarter of the permeability, so it needs four times the normal <var>H</var>, or " + answer + ".", 1),
        numeric("tangent-h", "Tangential field strength", boundaryPrompt(boundaryBase) + " What is the tangential H on side 2?",
          boundaryBase, "A/m", boundary(boundaryBase).Ht, [200, 12.5],
          (answer) => "Ampère’s law keeps the tangential <var>H</var> equal across this boundary because there is no free sheet current. It stays at " + answer + ".", 2),
        numeric("tangent-b", "Tangential flux density", boundaryPrompt(boundaryBase) + " What is the tangential B on side 2?",
          boundaryBase, "T", boundary(boundaryBase).Bt2, [boundary(boundaryBase).Bt1, boundary(boundaryBase).Bn],
          (answer) => "Tangential <var>H</var> stays at 50 A/m. Multiply by side 2’s permeability, μ<sub>0</sub>, to get " + answer + ".", 0),
        refraction("refracted-angle", boundaryBase, 1),
      ],
      generate: () => refraction("gen-field-refraction", { mu1: pick([2, 3, 4, 6]), mu2: 1,
        Hn: pick([20, 25, 40]), Ht: pick([35, 50, 80]) }),
    },
    {
      id: "toroid-inductance", title: "4.6 Toroid inductance", ref: "4.6", draw: drawCoil,
      challenges: [
        inductance("integrate-core", coilBase, 2),
        numeric("double-turns", "Double the turns",
          coilPrompt(coilBase) + " Double the turns at fixed current and core. By what factor does L change?",
          { ...coilBase, N: 240, compareTurns: 120 }, "", coil({ ...coilBase, N: 240 }).L / coil(coilBase).L, [1, 2],
          (answer) => "Doubling the turns doubles the field at fixed current. Twice as many turns then link twice the flux per turn, so the inductance multiplies by " + answer + ".", 1),
        numeric("flux-per-turn", "Flux through one turn", coilPrompt(coilBase) + " At 0.400 A, how much flux crosses one turn?",
          coilBase, "Wb", coil(coilBase).flux, [coil(coilBase).linkage, coil(coilBase).flux / coilBase.N],
          (answer) => "The integrated inductance times 0.400 A gives a total linkage of about " +
            fmt(coil(coilBase).linkage, "Wb", 6) + ". Divide it by 120 linked turns to get " + answer + " through one turn.", 0),
        numeric("half-current-energy", "Energy at half current",
          coilPrompt(coilBase) + " Halve the current from 0.400 A to 0.200 A. How much magnetic energy is stored?",
          { ...coilBase, I: 0.2, compareCurrent: coilBase.I }, "J", coil({ ...coilBase, I: 0.2 }).energy, [coil(coilBase).energy / 2, coil(coilBase).energy],
          (answer) => "The geometry and permeability give an inductance of about " + fmt(coil(coilBase).L, "H", 6) +
            ". Use " + frac("1", "2") + "<var>L</var><var>I</var><sup>2</sup> at 0.200 A to get " + answer +
            ", a quarter of the energy at 0.400 A.", 2),
      ],
      generate: () => inductance("gen-toroid-inductance", { ...coilBase, N: pick([80, 100, 160, 240]),
        mu: pick([40, 100, 160]), b: pick([50, 60, 75]), h: pick([8, 10, 12]) }),
    },
    {
      id: "air-gap", title: "4.7 Air gap", ref: "4.7", draw: drawGap,
      challenges: [
        numeric("reluctance-split", "Gap versus core reluctance", gapPrompt(gapBase) + " How many times the core reluctance is the air-gap reluctance?",
          gapBase, "", gap(gapBase).gapR / gap(gapBase).coreR, [0.05, 1],
          (answer) => "The core’s equivalent air length is " + frac("100 mm", "2000") +
            " = 0.05 mm. The common area cancels. The gap is " + answer + " times that equivalent air length.", 1),
        numeric("al-factor", "Inductance factor", gapPrompt(gapBase) + " What is the inductance factor Aₗ?",
          gapBase, "H", gap(gapBase).AL, [1 / gap(gapBase).gapR, 1 / gap(gapBase).coreR],
          (answer) => "Take the reciprocal of the total series reluctance, " + fmt(gap(gapBase).R, "A/Wb") +
            ". That gives " + answer + " per turn squared, including the contribution from the core.", 2),
        targetTurns("target-turns", targetBase, 0),
        numeric("fixed-l-density", "Flux density at fixed L",
          "A core with a 94.2 mm material path and μr = 1000 is wound for 0.500 mH at 0.400 A. The core and gap share a 100 mm² cross section. The gap grows from 0.500 to 2.00 mm and the turn count is adjusted to keep L fixed. What is the new flux density? Neglect fringing and leakage.",
          { ...targetBase, compareGap: 0.5 }, "T", gap(targetBase).B, [gap({ ...targetBase, gap: 0.5 }).B, gap({ ...targetBase, gap: 0.5 }).B / 4],
          (answer) => "At the larger gap the ideal turn count rises to " + fmt(gap(targetBase).turns, "turns") +
            ". With <var>L</var>, <var>I</var> and <var>A</var> fixed, " +
            frac("<var>L</var><var>I</var>", "<var>N</var><var>A</var>") + " gives " + answer +
            ". More turns let the same linkage be achieved with less flux in the core.", 1),
      ],
      generate: () => targetTurns("gen-air-gap", { ...targetBase, length: pick([70, 90, 110]), gap: pick([0.25, 0.75, 1.5]),
        mu: pick([500, 1000, 2000]), target: pick([0.3, 0.5, 1]) }),
    },
  ];

  function mount(root, experiment) {
    const stage = root.querySelector(".stage"), canvas = stage.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const description = canvas.getAttribute("aria-label");
    const controls = root.querySelector(".controls"), message = controls.querySelector("[data-own-msg]");
    const inputs = Array.from(controls.querySelectorAll("[data-own]"));
    const mode = controls.querySelector("[data-control=mode]");
    const handle = experiment.radiusMax && stage.querySelector("[data-radius-handle]");
    const radiusInput = controls.querySelector("[data-own=rho]");
    let state, phase = 0, guess = "", framePending = false, sandboxOpen = false;
    let dragId, revision = 0;

    function redraw() {
      if (framePending) return;
      framePending = true;
      requestAnimationFrame(paint);
    }

    function paint() {
      framePending = false;
      const bounds = canvas.getBoundingClientRect();
      if (!state || !bounds.width || !bounds.height) return;
      const pixelRatio = window.devicePixelRatio || 1;
      const width = Math.round(bounds.width * pixelRatio);
      const height = Math.round(bounds.height * pixelRatio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = Math.min(width / W, height / H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.setTransform(scale, 0, 0, scale, (width - W * scale) / 2, (height - H * scale) / 2);
      const style = getComputedStyle(document.body);
      const token = (name) => style.getPropertyValue(name).trim();
      const d = drawing(ctx, {
        ink: token("--ink"), line: token("--line"), muted: token("--muted"), paper: token("--paper"),
        panel: token("--paper-2"), blue: token("--fau-mark"), course: token("--course"),
      }, token("--f-display"), token("--f-mono"));
      const result = experiment.draw(d, state, phase, guess);
      if (guess) d.label("Your prediction: " + guess, 180, 297, d.muted, 13);
      const label = [description, phase === 1 && result, guess && "Your prediction: " + guess].filter(Boolean).join(" ");
      if (canvas.getAttribute("aria-label") !== label) canvas.setAttribute("aria-label", label);
      if (handle && sandboxOpen) {
        handle.setAttribute("cx", RADIUS_X + RADIUS_WIDTH * state.rho / experiment.radiusMax);
        handle.setAttribute("cy", RADIUS_Y);
        handle.setAttribute("aria-valuenow", state.rho);
        handle.setAttribute("aria-valuetext", state.rho + " mm");
      }
    }

    function readSandbox() {
      if (!sandboxOpen) return;
      const next = {};
      if (mode) {
        next.mode = mode.value;
        controls.querySelector("[data-own=N]").disabled = next.mode === "target";
        controls.querySelector("[data-own=target]").disabled = next.mode !== "target";
      }
      for (const input of inputs) {
        if (input.disabled) continue;
        const value = input.valueAsNumber;
        if (!input.validity.valid || !Number.isFinite(value)) {
          message.textContent = "The stage shows your last valid setup. Enter " + (input.step === "1" ? "a whole number" : "a number") + " from " +
            input.min.replace("-", "−") + " to " + input.max + " for " + input.closest("label").textContent.trim().toLowerCase() + ".";
          return;
        }
        next[input.dataset.own] = value;
      }
      if (experiment.id === "toroid-inductance" && next.b <= next.a) {
        message.textContent = "The stage shows your last valid setup. Enter an outer radius larger than the inner radius.";
        return;
      }
      message.textContent = "";
      state = next;
      phase = 1;
      redraw();
    }

    function sandbox() {
      revision++;
      sandboxOpen = true;
      guess = "";
      readSandbox();
    }

    function wrap(question) {
      return {
        ...question, ref: experiment.ref,
        stage() {
          revision++;
          sandboxOpen = false;
          state = question.state;
          phase = 0;
          guess = "";
          if (mode) mode.value = state.mode;
          inputs.forEach((input) => { input.value = state[input.dataset.own]; });
          redraw();
        },
        preview(choice) {
          guess = choice;
          redraw();
        },
        reveal() {
          const started = revision;
          return Lab.tween(1500, (progress) => {
            if (started === revision && progress < 1) {
              phase = progress;
              redraw();
            }
          }).then(() => {
            // Paint the final state before the engine swaps in the verdict, including under reduced motion.
            if (started === revision) {
              phase = 1;
              paint();
            }
          });
        },
      };
    }

    controls.addEventListener("input", readSandbox);
    controls.addEventListener("change", readSandbox);
    controls.addEventListener("submit", (event) => event.preventDefault());
    new ResizeObserver(redraw).observe(canvas);
    if (typeof MutationObserver === "function") {
      new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    }
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    if (systemTheme.addEventListener) systemTheme.addEventListener("change", redraw);
    if (document.fonts) document.fonts.ready.then(redraw);

    if (handle) {
      handle.setAttribute("aria-valuemin", 0);
      handle.setAttribute("aria-valuemax", experiment.radiusMax);
      function setRadius(value) {
        const radius = Math.max(0, Math.min(experiment.radiusMax, Math.round(value * 100) / 100));
        radiusInput.value = radius;
        readSandbox();
      }
      function pointer(event) {
        const box = canvas.getBoundingClientRect();
        const scale = Math.min(box.width / W, box.height / H);
        return {
          x: (event.clientX - box.left - (box.width - W * scale) / 2) / scale,
          y: (event.clientY - box.top - (box.height - H * scale) / 2) / scale,
          reach: 30 / scale,
        };
      }
      const toRadius = (x) => (x - RADIUS_X) * experiment.radiusMax / RADIUS_WIDTH;
      stage.addEventListener("pointerdown", (event) => {
        if (!sandboxOpen || !state || dragId !== undefined || event.button !== 0) return;
        const { x, y, reach } = pointer(event);
        const handleX = RADIUS_X + state.rho / experiment.radiusMax * RADIUS_WIDTH;
        if (Math.hypot(x - handleX, y - RADIUS_Y) > reach) return;
        event.preventDefault();
        dragId = event.pointerId;
        handle.focus({ preventScroll: true });
        stage.setPointerCapture(dragId);
        stage.classList.add("dragging");
      });
      stage.addEventListener("pointermove", (event) => {
        if (sandboxOpen && dragId === event.pointerId) setRadius(toRadius(pointer(event).x));
      });
      stage.addEventListener("lostpointercapture", (event) => {
        if (dragId !== event.pointerId) return;
        dragId = undefined;
        stage.classList.remove("dragging");
      });
      handle.addEventListener("keydown", (event) => {
        if (!sandboxOpen) return;
        const step = event.shiftKey ? 1 : 0.25;
        const values = {
          ArrowRight: state.rho + step, ArrowUp: state.rho + step,
          ArrowLeft: state.rho - step, ArrowDown: state.rho - step, Home: 0, End: experiment.radiusMax,
        };
        if (!Object.hasOwn(values, event.key)) return;
        event.preventDefault();
        setRadius(values[event.key]);
      });
    }

    Lab.experiment({
      id: experiment.id, title: experiment.title, card: root.querySelector(".challenge"),
      lock(locked) {
        if (handle) {
          if (locked && dragId !== undefined && stage.hasPointerCapture(dragId)) stage.releasePointerCapture(dragId);
          handle.setAttribute("tabindex", locked ? "-1" : "0");
          handle.setAttribute("aria-hidden", String(locked));
          stage.classList.toggle("can-grab", !locked);
        }
      },
      setup(challenge) { challenge.stage(); },
      sandbox,
      challenges: experiment.challenges.map(wrap),
      generate: () => wrap(experiment.generate()),
    });
  }

  experiments.forEach((experiment) => {
    document.querySelectorAll("[data-experiment=" + experiment.id + "]").forEach((root) => mount(root, experiment));
  });
})();
