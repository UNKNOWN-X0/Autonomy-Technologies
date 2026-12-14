/* EEI Chapter 5 experiments. The chapter physics also keys the challenge answers. */
(function () {
  const P = window.EEI5;
  const W = 360, H = 320;
  const SCRUB_START = 48, SCRUB_END = 312, SCRUB_Y = 299;
  const pick = (items) => items[Math.floor(Math.random() * items.length)];
  const an = (text) => (/^(8|11|18)/.test(text) ? "an " : "a ") + text;
  const frac = (top, bottom) => '<span class="frac"><span>' + top + '</span><span>' + bottom + '</span></span>';
  const bar = (s) => P.movingBar(s.B, s.length, s.speed, s.R);
  const loop = (s, x = s.x) => P.stripLoop(s.B, s.width, s.height, s.speed, x);
  const self = (s, current = s.I, slope = s.slope) => P.inductor(s.L * 1e-3, current, slope);
  const coupled = (s) => P.coupledCoils(s.L1 * 1e-3, s.L2 * 1e-3, s.k, s.dots, s.slope1, s.slope2);
  const ideal = (s, voltage = s.U1) => P.transformer(s.N1, s.N2, voltage, s.R, s.polarity);
  const rotor = (s, phase = s.phase) => P.alternator(s.N, s.B, s.area * 1e-4, s.f, phase);

  function fmt(value, unit, digits = 3) {
    const magnitude = Math.abs(value);
    const prefixes = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]];
    const [scale, prefix] = magnitude && unit
      ? prefixes.find(([scale]) => magnitude >= 0.9995 * scale) || prefixes.at(-1)
      : [1, ""];
    const number = Number((magnitude / scale).toPrecision(digits));
    return (value < 0 ? "−" : "") + number + (unit ? " " + prefix + unit : "");
  }

  function signed(value, unit) {
    return (value > 0 ? "+" : "") + fmt(value, unit);
  }

  function question(id, short, ref, prompt, state, answer, wrong, explain, position) {
    const choices = [...new Set(wrong)].filter((label) => label !== answer);
    choices.splice(position ?? Math.floor(Math.random() * (choices.length + 1)), 0, answer);
    return { id, short, ref, prompt, state, answer, options: choices.map((label) => [label, label]), why: explain(answer) };
  }

  function numeric(id, short, ref, prompt, state, unit, value, wrong, explain, position) {
    return question(id, short, ref, prompt, state, signed(value, unit),
      wrong.map((number) => signed(number, unit)), explain, position);
  }

  const barBase = { B: 0.45, length: 0.25, speed: 1.6, R: 6 };
  const reverseBar = { ...barBase, speed: -1.6 };
  const powerBar = { B: 0.35, length: 0.4, speed: 1.5, R: 7 };
  const loopBase = { B: 0.5, width: 0.2, height: 0.3, speed: 0.4, x: -0.5 };
  const inside = { ...loopBase, x: 0.5 };
  const leaving = { ...loopBase, x: 1.5 };
  const selfBase = { L: 80, I: 0.3, slope: 7.5 };
  const steady = { ...selfBase, slope: 0 };
  const falling = { L: 150, I: 0.6, slope: -8 };
  const energy = { L: 75, I: -2.4, slope: 0, reverse: true };
  const coupleBase = { L1: 9, L2: 16, k: 0.5, dots: 1, slope1: 20, slope2: 0 };
  const opposite = { ...coupleBase, dots: -1 };
  const openCoil = { L1: 4, L2: 25, k: 0.6, dots: 1, slope1: -15, slope2: 0 };
  const drivenCoils = { ...opposite, slope2: -10 };
  const transformerBase = { N1: 150, N2: 50, U1: 36, R: 20, polarity: 1 };
  const reverseTransformer = { N1: 200, N2: 50, U1: 48, R: 15, polarity: -1 };
  const stepUp = { N1: 50, N2: 100, U1: 12, R: 10, polarity: 1 };
  const alternatorBase = { N: 40, B: 0.3, area: 40, f: 25, phase: 0.25 };
  const aligned = { ...alternatorBase, phase: 0 };
  const faster = { ...alternatorBase, B: 0.15, f: 50, reference: alternatorBase };

  function barPrompt(s) {
    return "A " + fmt(s.length, "m") + " bar slides " + (s.speed < 0 ? "left" : "right") + " at " + fmt(Math.abs(s.speed), "m/s")
      + " in a steady " + fmt(Math.abs(s.B), "T") + " field " + (s.B < 0 ? "out of" : "into") + " the page."
      + " " + an(fmt(s.R, "Ω")).replace(/^a/, "A") + " load closes the ideal rails to its right.";
  }

  function barVoltage(id, s, position) {
    const { voltage } = bar(s);
    return numeric(id, "Top relative to bottom", "5.1.1", barPrompt(s) + " What is the top terminal voltage relative to the bottom?",
      s, "V", voltage, [-voltage, 0],
      (answer) => "Multiply " + signed(s.B, "T") + " by " + fmt(s.length, "m") + " and " + signed(s.speed, "m/s")
        + " to get " + answer + ". The magnetic force pushes electrons towards the "
        + (voltage > 0 ? "bottom, leaving the top positive." : "top, making it negative."), position);
  }

  function loopPrompt(s) {
    return "A " + fmt(s.width, "m") + " wide, " + fmt(s.height, "m")
      + " tall resistive loop moves right at " + fmt(s.speed, "m/s") + " through a uniform "
      + fmt(Math.abs(s.B), "T") + " field " + (s.B < 0 ? "out of" : "into") + " the page. Clockwise is positive.";
  }

  function loopVoltage(id, s, position) {
    const { emf } = loop(s);
    const phase = s.x < 0 ? "entering" : "leaving";
    return numeric(id, "Signed emf at the edge", "5.1.3", loopPrompt(s) + " What is the signed emf while " + phase + " the strip?",
      s, "V", emf, [-emf, 0],
      (answer) => "The overlap area is " + (s.x < 0 ? "growing" : "shrinking") + " at "
        + fmt(s.height * s.speed, "") + " m<sup>2</sup>/s, so the signed flux changes at "
        + signed(-emf, "Wb/s") + ". Faraday’s law gives the negative of that rate, or " + answer + ".", position);
  }

  function selfPrompt(s) {
    return "A lossless " + s.L + " mH coil has current " + signed(s.I, "A") + " and current slope " + signed(s.slope, "A/s") + ".";
  }

  function selfVoltage(id, s, position) {
    const { voltage } = self(s);
    const wrong = voltage ? [-voltage, 0] : [s.L * 1e-3 * s.I, -s.L * 1e-3 * s.I];
    return numeric(id, "Coil voltage from the current slope", "5.2.1", selfPrompt(s) + " What is the voltage at the upper terminal relative to the lower one?",
      s, "V", voltage, wrong,
      (answer) => "With the positive current reference entering the upper terminal, multiply the inductance "
        + fmt(s.L * 1e-3, "H") + " by the current slope " + signed(s.slope, "A/s") + " to get " + answer
        + (s.slope ? ". The voltage follows the sign of the slope." : ". The steady current creates a field, but the field stays constant."), position);
  }

  function coilPrompt(s) {
    return "Two coils have inductances " + s.L1 + " mH and " + s.L2 + " mH and a coupling factor of " + s.k
      + ". The dots are " + (s.dots > 0 ? "both at the top" : "at the top of coil 1 and the bottom of coil 2")
      + ". The current slope in coil 1 is " + signed(s.slope1, "A/s") + ".";
  }

  function mutualVoltage(id, s, position) {
    const result = coupled(s);
    return numeric(id, "Voltage in the open coil", "5.4.1–5.4.2", coilPrompt(s) + " With coil 2 open, what is its top voltage relative to the bottom?",
      s, "V", result.voltage2, [-result.voltage2, 0],
      (answer) => "Multiply the square root of the inductance product by " + s.k + " and use a "
        + (s.dots > 0 ? "positive sign when both dots are at the top" : "negative sign when only one dot is at the top")
        + " to get " + signed(result.mutual, "H") + ". Coil 2 carries no current, but the changing current in coil 1 still induces "
        + answer + " in it.", position);
  }

  function transformerPrompt(s) {
    return "An ideal transformer has " + s.N1 + " input turns, " + s.N2 + " output turns and "
      + an(fmt(s.R, "Ω")) + " load. With the chosen references the voltage and current ratios are "
      + (s.polarity > 0 ? "positive." : "negative.");
  }

  function reflectedLoad(id, s, position) {
    const result = ideal(s);
    return numeric(id, "Reflected resistance", "5.4.4", transformerPrompt(s) + " What resistance does the source see at the primary?",
      s, "Ω", result.reflected, [result.ratio * s.R, s.R / result.ratio ** 2],
      (answer) => "The primary-to-secondary turns ratio is " + fmt(result.ratio) + ". To find the input resistance, divide the input voltage by the input current."
        + " Voltage scales by the turns ratio and current by its inverse, so multiply " + fmt(s.R, "Ω") + " by the ratio squared to get " + answer + "."
        + (s.polarity < 0 ? " With negative port ratios the two minus signs cancel, so the resistance stays positive." : ""), position);
  }

  function rotorPrompt(s) {
    return an(s.N + "-turn").replace(/^a/, "A") + " coil of area " + s.area + " cm² per turn rotates at " + fmt(s.f, "Hz")
      + " in a uniform " + fmt(s.B, "T") + " field, starting with the normal aligned.";
  }

  function rotorPeak(id, s, position) {
    const result = rotor(s);
    return numeric(id, "First positive voltage peak", "5.5.1", rotorPrompt(s) + " What is its positive voltage peak?",
      s, "V", result.peak, [result.peak / (2 * Math.PI), result.peak / s.N],
      (answer) => "The peak flux per turn is " + fmt(result.peakFlux, "Wb") + ". Multiply by the turn count and angular speed "
        + fmt(2 * Math.PI * s.f, "rad/s") + " to get " + answer + ". At the peak, flux is crossing zero.", position);
  }

  const forceSense = (value) => value < 0 ? "Left" : value > 0 ? "Right" : "Zero force";
  const circulation = (value) => value < 0 ? "Anticlockwise" : value > 0 ? "Clockwise" : "No current";
  const pulse = (value) => value < 0 ? "Negative" : value > 0 ? "Positive" : "Zero";
  const pulsePair = (s) => pulse(loop(s, -0.5).emf) + " then " + pulse(loop(s, 1.5).emf).toLowerCase();

  const experiments = [
    {
      id: "moving-bar", title: "5.1.1 Sliding bar", draw: drawBar,
      challenges: [
        barVoltage("top-voltage", barBase, 1),
        question("reverse-drag", "Magnetic drag after reversal", "5.1.1", barPrompt(reverseBar)
          + " Which way does the magnetic force on the bar point?", reverseBar, forceSense(bar(reverseBar).force),
          ["Left", "Zero force"], (answer) => "Reversing the velocity reverses the voltage, so the current in the clockwise reference is "
            + signed(bar(reverseBar).current, "A") + " and the loop current runs anticlockwise. With the same field and reversed current, the force points "
            + answer.toLowerCase() + ", against the bar’s leftward motion.", 2),
        question("loaded-force", "Magnetic force magnitude", "5.1.1", barPrompt(barBase) + " What is the magnitude of the magnetic force on the bar?",
          barBase, fmt(Math.abs(bar(barBase).force), "N"), [fmt(Math.abs(bar(barBase).force) * 2, "N"), fmt(0, "N")],
          (answer) => "Multiply " + fmt(bar(barBase).current, "A") + " by " + fmt(barBase.B, "T") + " and " + fmt(barBase.length, "m")
            + " to get " + answer + ". The applied force balances the drag, so the net force is zero.", 0),
        numeric("mechanical-power", "Power at constant speed", "5.1.1", barPrompt(powerBar) + " What mechanical power keeps the speed constant?",
          powerBar, "W", bar(powerBar).mechanical, [0, bar(powerBar).mechanical * 2],
          (answer) => "The applied force balances the magnetic drag, but the bar still moves. Multiply "
            + fmt(Math.abs(bar(powerBar).force), "N") + " by " + fmt(powerBar.speed, "m/s") + " to get "
            + answer + ", the same power the resistor receives.", 1),
      ],
      generate: () => barVoltage("gen-bar-voltage", { B: pick([-0.6, -0.25, 0.2, 0.5]), length: pick([0.15, 0.3, 0.4]),
        speed: pick([-2, -1, 0.8, 1.5]), R: pick([4, 8, 12]) }),
    },
    {
      id: "loop-crossing", title: "5.1.3–5.1.4 Loop crossing", draw: drawLoop,
      challenges: [
        numeric("fully-inside", "Entire loop in the field", "5.1.3", loopPrompt(inside) + " What is the emf while fully inside the strip?",
          inside, "V", loop(inside).emf, [loop(leaving).emf, loop(loopBase).emf],
          (answer) => "The flux stays at " + fmt(loop(inside).flux, "Wb") + " because the entire loop remains in the same uniform field."
            + " Faraday’s law uses the rate of change of flux, so the steady flux gives " + answer + ".", 2),
        loopVoltage("entry-emf", loopBase, 0),
        question("exit-current", "Current when leaving", "5.1.4", loopPrompt(leaving) + " Which way does current flow while leaving the strip?",
          leaving, circulation(loop(leaving).emf), ["Anticlockwise", "No current"],
          (answer) => "The inward flux decreases, so the loop produces an inward field to oppose the decrease. "
            + answer + " current does this, in agreement with the signed emf " + signed(loop(leaving).emf, "V") + ".", 1),
        question("reversed-field", "Pulse order after field reversal", "5.1.4", loopPrompt({ ...leaving, B: -0.5 })
          + " What signs do the entry and exit pulses have?", { ...leaving, B: -0.5, x: 2.5 },
          pulsePair({ ...leaving, B: -0.5 }), ["Negative then positive", "Positive then positive"],
          (answer) => "On entry the outward flux grows, so the signed inward flux decreases and the emf is positive."
            + " On exit the signed inward flux rises back to zero, giving a negative emf. The pulses are " + answer.toLowerCase() + ".", 2),
      ],
      generate: () => loopVoltage("gen-loop-emf", { B: pick([-0.8, -0.3, 0.4, 0.6]), width: pick([0.15, 0.25, 0.4]),
        height: pick([0.2, 0.35, 0.5]), speed: pick([0.3, 0.7, 1.2]), x: pick([-0.5, 1.5]) }),
    },
    {
      id: "self-induction", title: "5.2–5.3 Self-induction", draw: drawSelf,
      challenges: [
        selfVoltage("steady-current", steady, 1),
        selfVoltage("falling-current", falling, 2),
        selfVoltage("rising-current", selfBase, 0),
        numeric("negative-current-energy", "Energy at negative current", "5.3",
          "The current in a 75 mH lossless coil changes from +2.4 A to a steady −2.4 A. How much energy is stored at the end?",
          energy, "J", self(energy).energy, [-self(energy).energy, 0],
          (answer) => "Stored energy is " + frac("1", "2") + "<var>L</var><var>i</var><sup>2</sup>. At −2.4 A the field points the other way, but squaring the current gives "
            + answer.replace(/^\+/, "") + " at either end of the reversal.", 1),
      ],
      generate: () => selfVoltage("gen-self-voltage", { L: pick([25, 50, 90, 120]), I: pick([-0.5, 0.25, 0.8]),
        slope: pick([-12, -5, 4, 8]) }),
    },
    {
      id: "coupled-coils", title: "5.4.1–5.4.2 Coupled coils", draw: drawCoupled,
      challenges: [
        mutualVoltage("both-into-dots", coupleBase, 2),
        mutualVoltage("one-into-dot", opposite, 0),
        mutualVoltage("open-falling", openCoil, 1),
        numeric("both-driven", "Self plus mutual voltage", "5.4.1–5.4.2", coilPrompt(drivenCoils)
          + " The slope in coil 2 is −10 A/s. What is coil 2’s top voltage relative to its bottom?",
          drivenCoils, "V", coupled(drivenCoils).voltage2, [coupled(drivenCoils).mutual2, drivenCoils.L2 * 1e-3 * drivenCoils.slope2],
          (answer) => "Coil 2’s own current slope gives " + signed(drivenCoils.L2 * 1e-3 * drivenCoils.slope2, "V")
            + " and coil 1’s slope times signed <var>M</var> gives " + signed(coupled(drivenCoils).mutual2, "V")
            + ". Add the two contributions to get " + answer + ".", 2),
      ],
      generate: () => mutualVoltage("gen-mutual-voltage", { L1: pick([4, 9, 25]), L2: pick([16, 36, 49]),
        k: pick([0.25, 0.5, 0.75]), dots: pick([-1, 1]), slope1: pick([-20, -8, 12, 24]), slope2: 0 }),
    },
    {
      id: "ideal-transformer", title: "5.4.3–5.4.4 Ideal transformer", draw: drawTransformer,
      challenges: [
        numeric("step-down-voltage", "Secondary voltage", "5.4.3", transformerPrompt(transformerBase)
          + " If the primary voltage is +36 V, what is the secondary voltage?", transformerBase, "V",
          ideal(transformerBase).voltage2, [108, 36],
          (answer) => "Both windings link the same core flux. The secondary has one third as many turns, so its voltage is one third of +36 V, or " + answer + ".", 1),
        numeric("primary-current", "Primary current", "5.4.3", transformerPrompt(transformerBase)
          + " If the load current is +600 mA, what primary current supplies it?", transformerBase, "A",
          ideal(transformerBase).current1, [1.8, 0.6],
          (answer) => "The primary current is the secondary current divided by the turns ratio, "
            + frac("600 mA", "3") + " = " + answer + ". The two ports transfer equal power.", 0),
        numeric("negative-voltage-ratio", "Reversed winding references", "5.4.3", transformerPrompt(reverseTransformer)
          + " If the primary voltage is +48 V, what is the signed secondary voltage?", reverseTransformer, "V",
          ideal(reverseTransformer).voltage2, [12, -192],
          (answer) => "The positive turns ratio is 4. With the negative port ratio the secondary voltage is minus one quarter of +48 V, or " + answer + ".", 2),
        reflectedLoad("reflected-load", stepUp, 1),
      ],
      generate: () => {
        const N2 = pick([40, 60, 100]);
        return reflectedLoad("gen-reflected-load", { N2, N1: N2 * pick([0.25, 0.5, 1.5, 2, 3]),
          R: pick([4, 8, 15, 24]), U1: pick([12, 24, 30]), polarity: pick([-1, 1]) });
      },
    },
    {
      id: "alternator", title: "5.5.1 Alternator", draw: drawAlternator,
      challenges: [
        numeric("at-alignment", "Voltage at maximum flux", "5.5.1", rotorPrompt(aligned)
          + " What is the voltage at the aligned starting instant?", aligned, "V", rotor(aligned).voltage,
          [rotor(aligned).peak, -rotor(aligned).peak],
          (answer) => "Alignment gives maximum flux per turn, " + fmt(rotor(aligned).flux, "Wb")
            + ". The slope of the flux is zero there, so the voltage is " + answer + ".", 2),
        numeric("time-of-peak", "Time of the first positive peak", "5.5.1", rotorPrompt(alternatorBase)
          + " When does the first positive voltage peak occur?", alternatorBase, "s", rotor(alternatorBase).quarterPeriod,
          [rotor(alternatorBase).period, rotor(alternatorBase).period / 2],
          (answer) => "The signed flux is falling fastest after a quarter turn. The period is "
            + fmt(rotor(alternatorBase).period, "s") + ", so that first positive peak is at " + answer.replace(/^\+/, "") + ".", 0),
        rotorPeak("peak-voltage", alternatorBase, 1),
        numeric("faster-weaker-field", "Peak after changing speed and field", "5.5.1", rotorPrompt(alternatorBase)
          + " Double its frequency and halve the field. What is the new positive peak voltage?",
          faster, "V", rotor(faster).peak, [rotor(alternatorBase).peak * 2, rotor(alternatorBase).peak / 2],
          (answer) => "The field and angular speed multiply in the peak formula, so the two changes cancel."
            + " The peak remains " + answer + " and the period falls to " + fmt(rotor(faster).period, "s") + ".", 2),
      ],
      generate: () => rotorPeak("gen-alternator-peak", { ...alternatorBase, N: pick([8, 20, 30, 60]), B: pick([0.15, 0.25, 0.5]),
        area: pick([30, 50, 80]), f: pick([10, 20, 40]) }),
    },
  ];

  function drawing(ctx, style) {
    const token = (name) => style.getPropertyValue(name).trim();
    const ink = token("--ink"), paper = token("--paper"), muted = token("--muted"), line = token("--line");
    const blue = token("--fau-mark"), course = token("--course");
    function path(points, color = ink, width = 2, dash = []) {
      if (!points.length) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function segment(x, y, x1, y1, color, width, dash) {
      path([[x, y], [x1, y1]], color, width, dash);
    }
    function arrow(x, y, x1, y1, color = ink) {
      const length = Math.hypot(x1 - x, y1 - y);
      if (length < 1) return;
      const angle = Math.atan2(y1 - y, x1 - x);
      const head = Math.min(7, length * 0.6);
      segment(x, y, x1, y1, color, 2.5);
      path([[x1 - head * Math.cos(angle - 0.5), y1 - head * Math.sin(angle - 0.5)], [x1, y1],
        [x1 - head * Math.cos(angle + 0.5), y1 - head * Math.sin(angle + 0.5)]], color, 2.5);
    }
    function label(text, x, y, color = ink, size = 14, maxWidth = 316, mono = false) {
      ctx.fillStyle = color;
      ctx.font = "600 " + size + "px " + token(mono ? "--f-mono" : "--f-display");
      ctx.textAlign = "center";
      ctx.fillText(text, x, y, maxWidth);
    }
    function rect(x, y, width, height, fill, alpha = 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, width, height);
      ctx.restore();
    }
    function box(x, y, width, height, color, stroke = 2, dash) {
      path([[x, y], [x + width, y], [x + width, y + height], [x, y + height], [x, y]], color, stroke, dash);
    }
    function dot(x, y, radius, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
    }
    function field(x0, x1, y0, y1, B) {
      if (!B) return;
      for (let x = x0; x <= x1; x += 22) {
        for (let y = y0; y <= y1; y += 22) {
          if (B > 0) {
            segment(x - 3, y - 3, x + 3, y + 3, blue, 1.3);
            segment(x - 3, y + 3, x + 3, y - 3, blue, 1.3);
          } else dot(x, y, 2, blue);
        }
      }
    }
    function read(...lines) {
      lines.forEach((value, i) => label(value, 180, 238 + i * 18, ink, 12.5, 328, true));
      return lines.join(". ");
    }
    function trace(points, x, y, limit, color, dash = []) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, x(limit) + 2, H);
      ctx.clip();
      path(points.map(([a, b]) => [x(a), y(b)]), color, 2.5, dash);
      ctx.restore();
    }
    return { ink, paper, muted, line, blue, course, path, segment, arrow, label, rect, box, dot, field, read, trace };
  }

  function flow(d, x, y, width, height, direction, color) {
    d.arrow(x + width * (direction > 0 ? 0.28 : 0.72), y, x + width * (direction > 0 ? 0.72 : 0.28), y, color);
    d.arrow(x + width * (direction > 0 ? 0.72 : 0.28), y + height,
      x + width * (direction > 0 ? 0.28 : 0.72), y + height, color);
  }

  // The moving bar changes the loaded area while the drag and applied force balance.
  function drawBar(d, s, t) {
    const result = bar(s);
    const x = 138 + 70 * Math.tanh(s.speed / 1.5) * t;
    d.label("Uniform field " + signed(s.B, "T") + " (inward +)", 180, 25);
    d.rect(x, 76, 294 - x, 82, d.course, 0.21);
    d.field(52, 275, 91, 147, s.B);
    d.path([[39, 76], [294, 76], [294, 99]], d.ink, 3);
    d.path([[39, 158], [294, 158], [294, 135]], d.ink, 3);
    d.rect(286, 99, 16, 36, d.paper);
    d.box(286, 99, 16, 36, d.ink);
    d.label("Load", 317, 122, d.ink, 13);
    d.segment(x, 71, x, 163, d.ink, 6);
    if (s.speed) {
      d.arrow(x - Math.sign(s.speed) * 28, 54, x + Math.sign(s.speed) * 28, 54, d.muted);
      d.label("Motion", x, 45, d.muted, 12);
    }
    if (t <= 0) return;
    if (result.voltage) {
      d.label(result.voltage > 0 ? "+" : "−", x - 13, 70);
      d.label(result.voltage > 0 ? "−" : "+", x - 13, 174);
      flow(d, x + 20, 76, 254 - x, 82, Math.sign(result.current), d.blue);
    }
    if (result.force) {
      const direction = Math.sign(result.force);
      d.arrow(x, 185, x + direction * 56 * t, 185, d.blue);
      d.arrow(x, 185, x - direction * 56 * t, 185, d.ink);
      d.label("Drag " + (direction > 0 ? "→" : "←") + "   ·   Applied " + (direction > 0 ? "←" : "→"), 180, 212);
    }
    return d.read("U₁₂ " + signed(result.voltage, "V") + "   ·   I " + signed(result.current, "A") + " (CW +)",
      "Magnetic force " + signed(result.force, "N") + " (right +)",
      "Mechanical " + fmt(result.mechanical, "W") + " = load " + fmt(result.electrical, "W"));
  }

  // Flux and emf use separate axes with one position cursor. Paths preserve the step edges.
  function drawLoop(d, s, t, sandbox) {
    const x = -1.5 + (s.x + 1.5) * t;
    const r = loop(s, x), px = (value) => 26 + 56 * (value + 1.5);
    const fieldLeft = px(0), fieldRight = px(2);
    const edge = px(x);
    d.rect(fieldLeft, 39, fieldRight - fieldLeft, 67, d.blue, 0.12);
    d.field(fieldLeft + 12, fieldRight - 10, 52, 96, s.B);
    d.label("Field strip · " + signed(s.B, "T") + " (inward +)", 180, 24);
    d.rect(Math.max(edge, fieldLeft), 50, 56 * r.overlap, 42, d.course, 0.5);
    d.box(edge, 50, 56, 42, d.ink);
    d.arrow(265, 43, 302, 43, d.muted);
    if (t > 0 && r.emf) {
      flow(d, edge, 50, 56, 42, Math.sign(r.emf), d.ink);
      // The loop's own field opposes the change of external flux.
      d.dot(edge + 28, 71, 8, d.paper);
      d.field(edge + 28, edge + 28, 71, 71, r.emf);
    }

    const plotX = (value) => 46 + 68 * (value + 1.5);
    const entry = loop(s, -0.5).emf, exit = loop(s, 1.5).emf;
    const fluxScale = Math.abs(loop(s, 0.5).flux) || 1;
    const emfScale = Math.abs(entry) || 1;
    const yFlux = (value) => 137 - 15 * value / fluxScale;
    const yEmf = (value) => 188 - 15 * value / emfScale;
    d.label("Φ", 26, 142, d.blue);
    d.label("emf", 27, 193);
    d.segment(46, 137, 321, 137, d.line);
    d.segment(46, 188, 321, 188, d.line);
    [-1, 0, 1, 2].forEach((value) => d.segment(plotX(value), 116, plotX(value), 208, d.line, 1, [3, 3]));
    d.label("Entry", plotX(-0.5), 219, d.muted);
    d.label("Fully inside", plotX(0.5), 219, d.muted);
    d.label("Exit", plotX(1.5), 219, d.muted);
    if (t <= 0) return;
    // In a challenge the trace follows the loop. The sandbox shows the whole pass while scrubbing.
    const end = sandbox ? 2.5 : x;
    d.trace([-1.5, -1, 0, 1, 2, 2.5].map((position) => [position, loop(s, position).flux]),
      plotX, yFlux, end, d.blue);
    d.trace([[-1.5, 0], [-1, 0], [-1, entry], [0, entry], [0, 0], [1, 0],
      [1, exit], [2, exit], [2, 0], [2.5, 0]], plotX, yEmf, end, d.ink);
    d.segment(plotX(x), 116, plotX(x), 208, d.muted, 1.5, [3, 4]);
    d.dot(plotX(x), yFlux(r.flux), 4, d.blue);
    d.dot(plotX(x), yEmf(r.emf), 4, d.ink);
    return d.read("Inward flux " + signed(r.flux, "Wb") + "   ·   emf " + signed(r.emf, "V"),
      circulation(r.emf) + (r.emf ? " · induced field " + (r.emf > 0 ? "inward" : "outward") : ""),
      sandbox || s.x === 2.5 ? "Entry " + signed(entry, "V") + "   ·   exit " + signed(exit, "V")
        : "Time since start " + fmt((x + 1.5) * s.width / s.speed, "s"));
  }

  function winding(d, x, y, height, turns, direction = 1) {
    const points = Array.from({ length: 10 * turns + 1 }, (_, step) => {
      const offset = step / (10 * turns);
      return [x + direction * 10 * Math.sin(2 * Math.PI * turns * offset), y + height * offset];
    });
    d.path(points, d.ink, 2.5);
  }

  function drawSelf(d, s, t) {
    const duration = 0.2;
    const start = s.reverse ? -s.I : s.I - duration * s.slope;
    const sample = s.reverse
      ? (fraction) => P.currentReversal(s.I, duration, fraction)
      : (fraction) => ({ current: start + (s.I - start) * fraction, slope: s.slope });
    const { current, slope } = sample(t);
    const r = self(s, current, slope);
    d.label(s.L + " mH lossless coil", 180, 28);
    winding(d, 175, 51, 53, 5);
    d.segment(175, 51, 118, 51);
    d.segment(175, 104, 118, 104);
    d.arrow(113, 51, 153, 51, d.muted);
    d.label("i reference", 102, 41, d.muted, 12);
    d.label("+", 118, 73);
    d.label("−", 118, 96);
    const timeX = (fraction) => 52 + fraction * 263;
    const iScale = Math.max(Math.abs(start), Math.abs(s.I)) || 1;
    const maxVoltage = Math.abs(self(s, 0, sample(0.5).slope).voltage) || 1;
    const currentY = (value) => 149 - 22 * value / iScale;
    const voltageY = (value) => 191 - 15 * value / maxVoltage;
    d.label("Stored energy", 263, 57, d.ink, 13);
    d.box(222, 65, 82, 11, d.muted, 1);
    d.label("Field", 210, 108, d.blue, 12);
    d.label("i", 32, 155, d.blue);
    d.label("u", 32, 195);
    d.segment(52, 149, 315, 149, d.line);
    d.segment(52, 191, 315, 191, d.line);
    d.label("0", 52, 219, d.muted, 12);
    d.label("200 ms", 312, 219, d.muted, 12);
    if (t <= 0) return;
    const field = 18 * current / iScale;
    d.arrow(210, 80 + field, 210, 80 - field, d.blue);
    d.rect(223, 66, 80 * (current / iScale) ** 2, 9, d.blue);
    const samples = Array.from({ length: s.reverse ? 25 : 2 }, (_, index) => {
      const fraction = s.reverse ? t * index / 24 : t * index;
      return [fraction, sample(fraction)];
    });
    d.path(samples.map(([fraction, value]) => [timeX(fraction), currentY(value.current)]), d.blue, 2.5);
    d.path(samples.map(([fraction, value]) => [timeX(fraction), voltageY(self(s, value.current, value.slope).voltage)]), d.ink, 2.5);
    d.dot(timeX(t), currentY(current), 4, d.blue);
    d.dot(timeX(t), voltageY(r.voltage), 4, d.ink);
    return d.read("Current " + signed(current, "A") + "   ·   slope " + signed(slope, "A/s"),
      "Top relative to bottom " + signed(r.voltage, "V"),
      "Field energy " + fmt(r.energy, "J") + "   ·   linkage " + signed(r.linkage, "Wb"));
  }

  function drawCoupled(d, s, t) {
    const r = coupled(s);
    const scale = Math.max(Math.abs(s.slope1), Math.abs(s.slope2)) || 1;
    for (const [x, number, direction, slope] of [[92, 1, 1, s.slope1], [267, 2, s.dots, s.slope2]]) {
      d.label("Coil " + number, x, 26);
      d.label("Slope " + signed(slope, "A/s"), x, 48, d.muted, 13);
      winding(d, x, 81, 52, 5, direction);
      d.segment(x - 28, 81, x, 81);
      d.segment(x - 28, 133, x, 133);
      d.arrow(x - 50, 81, x - 30, 81, d.muted);
      d.label("+", x - 30, 102);
      d.label("−", x - 30, 123);
      d.dot(x - 8, direction > 0 ? 71 : 143, 4.5, d.ink);
      d.segment(x - 47, 177, x + 47, 177, d.line);
      d.label("Coil " + number + " current", x, 215, d.muted, 13);
      if (t > 0) {
        const endX = x - 47 + 94 * t;
        const endY = 177 - 21 * t * slope / scale;
        d.segment(x - 47, 177, endX, endY, d.blue, 2.5);
        d.dot(endX, endY, 3.5, d.blue);
      }
    }
    if (t <= 0) return;
    if (r.mutual2) d.arrow(111, 101, 111 + 104 * t, 101, d.blue);
    if (r.mutual1) d.arrow(238, 124, 238 - 104 * t, 124, d.blue);
    d.label(r.mutual1 || r.mutual2 ? "Flux changing" : "Flux steady", 174, 85, d.ink, 13, 80);
    d.label("0 to 100 ms", 180, 181, d.muted, 12);
    const elapsed = 0.1 * t;
    return d.read("Current 1  " + signed(s.slope1 * elapsed, "A") + "   ·   current 2  " + signed(s.slope2 * elapsed, "A"),
      "Coil 1  " + signed(r.voltage1, "V") + " · from coil 2  " + signed(r.mutual1, "V"),
      "Coil 2  " + signed(r.voltage2, "V") + " · from coil 1  " + signed(r.mutual2, "V"));
  }

  function drawTransformer(d, s, t) {
    const applied = s.U1 * t;
    const r = ideal(s, applied);
    const maxTurns = Math.max(s.N1, s.N2);
    d.label("Primary · " + s.N1 + " turns", 87, 32);
    d.label("Secondary · " + s.N2 + " turns", 263, 32);
    d.box(101, 57, 145, 114, d.line, 14);
    winding(d, 101, 78, 70, Math.ceil(7 * s.N1 / maxTurns));
    winding(d, 246, 78, 70, Math.ceil(7 * s.N2 / maxTurns), -s.polarity);
    d.segment(46, 78, 101, 78);
    d.segment(46, 148, 101, 148);
    d.label("+", 46, 101);
    d.label("−", 46, 135);
    d.path([[246, 78], [313, 78], [313, 100]], d.ink);
    d.path([[246, 148], [313, 148], [313, 126]], d.ink);
    d.box(306, 100, 14, 26, d.ink);
    d.label("+", 287, 107);
    d.label("−", 287, 129);
    d.label("Load " + fmt(s.R, "Ω"), 291, 166, d.ink, 13, 101);
    d.label("Shared core flux", 174, 104, d.ink, 13);
    if (t <= 0) return;
    const sign = Math.sign(s.U1);
    if (sign) {
      d.arrow(174 - sign * 63 * t, 57, 174 + sign * 63 * t, 57, d.blue);
      d.arrow(174 + sign * 63 * t, 171, 174 - sign * 63 * t, 171, d.blue);
      d.arrow(73 - sign * 19, 78, 73 + sign * 19, 78, d.blue);
      const secondarySign = Math.sign(r.current2);
      d.arrow(281 - secondarySign * 20, 78, 281 + secondarySign * 20, 78, d.blue);
    }
    // The voltage ramps from zero over 100 ms. Its integral per turn is the flux change.
    d.label(signed(r.fluxRate * 0.1 * t / 2, "Wb") + " change", 174, 127, d.ink, 12, 118);
    for (const [label, y, input, output] of [["Voltage", 195, applied, r.voltage2], ["Current", 217, r.current1, r.current2]]) {
      const max = Math.max(Math.abs(input), Math.abs(output)) || 1;
      const inWidth = 75 * t * Math.abs(input) / max;
      const outWidth = 75 * t * Math.abs(output) / max;
      d.rect(141 - inWidth, y - 10, inWidth, 8, d.blue);
      d.rect(219, y - 10, outWidth, 8, d.ink);
      d.label(label, 180, y - 1, d.ink, 12);
    }
    return d.read("Primary " + signed(applied, "V") + "   ·   " + signed(r.current1, "A"),
      "Secondary " + signed(r.voltage2, "V") + "   ·   " + signed(r.current2, "A"),
      "Reflected " + fmt(r.reflected, "Ω") + "   ·   power " + fmt(r.power, "W"));
  }

  function drawAlternator(d, s, t) {
    const turnsShown = s.reference ? s.f / s.reference.f : 1;
    const travel = (turnsShown + (s.phase === turnsShown ? 0 : s.phase)) * t;
    const phase = t === 1 ? s.phase : travel > turnsShown ? travel - turnsShown : travel;
    const r = rotor(s, phase);
    const angle = 2 * Math.PI * phase;
    const x = 168, y = 64;
    const dx = Math.sin(angle), dy = Math.cos(angle);
    const color = d.blue;
    if (s.B) {
      for (const offset of [-23, 0, 23]) d.arrow(80, y + offset, 253, y + offset, d.muted);
    }
    d.label("Field " + fmt(s.B, "T"), 299, 68, d.ink, 13, 84);
    d.segment(x - 33 * dx, y - 33 * dy, x + 33 * dx, y + 33 * dy, d.ink, 3);
    d.dot(x - 33 * dx, y - 33 * dy, 4, d.ink);
    d.dot(x + 33 * dx, y + 33 * dy, 4, d.ink);
    d.arrow(x, y, x + 46 * dy, y - 46 * dx, color);
    d.label("Blue arrow points out of the coil’s face", 180, 125, d.muted, 13);

    const plotX = (fraction) => 52 + fraction * 261;
    const fluxY = (value) => 149 - 16 * value / (r.peakFlux || 1);
    const emfY = (value) => 190 - 16 * value / (r.peak || 1);
    d.label("Φ", 28, 153, color);
    d.label("emf", 28, 194);
    d.segment(52, 149, 313, 149, d.line);
    d.segment(52, 190, 313, 190, d.line);
    [0, 0.25, 0.5, 0.75, 1].forEach((turn) => d.segment(plotX(turn), 130, plotX(turn), 209, d.line, 1, [3, 3]));
    d.label("0", 52, 220, d.muted, 12);
    d.label(fmt(turnsShown * r.period, "s"), 313, 220, d.muted, 12);
    if (t <= 0) return;
    const samples = Array.from({ length: 65 }, (_, i) => [i / 64, rotor(s, i / 64 * turnsShown)]);
    if (s.reference) {
      d.trace(samples.map(([fraction]) => [fraction, rotor(s.reference, fraction).voltage]), plotX, emfY, 1, d.muted, [4, 4]);
      d.label("Dashed voltage trace shows 25 Hz", 183, 220, d.muted, 12);
    }
    const limit = Math.min(1, travel / turnsShown);
    d.trace(samples.map(([fraction, value]) => [fraction, value.flux]), plotX, fluxY, limit, color);
    d.trace(samples.map(([fraction, value]) => [fraction, value.voltage]), plotX, emfY, limit, d.ink);
    const cursor = plotX(phase / turnsShown);
    d.segment(cursor, 130, cursor, 209, d.muted, 1.5, [3, 4]);
    d.dot(cursor, fluxY(r.flux), 4, color);
    d.dot(cursor, emfY(r.voltage), 4, d.ink);
    return d.read("Flux per turn " + signed(r.flux, "Wb") + "   ·   emf " + signed(r.voltage, "V"),
      "t = " + fmt(phase * r.period, "s") + "   ·   period " + fmt(r.period, "s"),
      "Peak voltage " + fmt(r.peak, "V") + (s.reference ? " (unchanged)" : "") + "   ·   frequency " + fmt(s.f, "Hz"));
  }

  function mount(root, experiment) {
    const stage = root.querySelector(".stage");
    const canvas = stage.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const description = canvas.getAttribute("aria-label");
    const controls = root.querySelector(".controls");
    const fields = Array.from(controls.querySelectorAll("[data-own], [data-control]"));
    const message = controls.querySelector("[data-own-msg]");
    const handle = stage.querySelector("[data-scrub]");
    const scrubField = handle && fields.find((field) => field.dataset.own === handle.dataset.scrub);
    const min = scrubField && Number(scrubField.min), max = scrubField && Number(scrubField.max);
    let state, phase = 0, guess = "", frame = null, sandboxOpen = false, revision = 0;
    let dragId, invalidField;
    message.id = experiment.id + "-input-message";

    function scrubX() {
      return SCRUB_START + (state[scrubField.dataset.own] - min) / (max - min) * (SCRUB_END - SCRUB_START);
    }

    function redraw() {
      if (frame === null) frame = requestAnimationFrame(paint);
    }

    function paint() {
      frame = null;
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
      const d = drawing(ctx, getComputedStyle(document.body));
      const result = experiment.draw(d, state, phase, sandboxOpen);
      if (guess) {
        d.box(25, 286, 310, 23, d.muted, 1, [4, 3]);
        d.label("Your prediction: " + guess, 180, 302, d.muted, 13, 297);
      }
      const label = [description, phase === 1 && result, guess && "Your prediction: " + guess].filter(Boolean).join(". ");
      if (canvas.getAttribute("aria-label") !== label) canvas.setAttribute("aria-label", label);
      if (scrubField && sandboxOpen) {
        d.label(scrubField.dataset.own === "x" ? "Drag to move the loop" : "Drag to turn the coil", 180, 291, d.muted, 12);
        d.segment(SCRUB_START, SCRUB_Y, SCRUB_END, SCRUB_Y, d.muted, 1.5);
        handle.setAttribute("cx", scrubX());
        handle.setAttribute("cy", SCRUB_Y);
        handle.setAttribute("aria-valuenow", state[scrubField.dataset.own]);
        handle.setAttribute("aria-valuetext", state[scrubField.dataset.own] + " "
          + (scrubField.dataset.own === "x" ? "loop widths" : "turns") + ". " + result);
      }
    }

    function clearInvalidField() {
      if (!invalidField) return;
      invalidField.removeAttribute("aria-invalid");
      invalidField.removeAttribute("aria-describedby");
      invalidField = null;
    }

    function readSandbox() {
      if (!sandboxOpen) return;
      clearInvalidField();
      const next = {};
      for (const field of fields) {
        const name = field.dataset.own;
        if (!name) {
          next[field.dataset.control] = Number(field.value);
          continue;
        }
        const value = field.valueAsNumber;
        if (!field.validity.valid || !Number.isFinite(value)) {
          invalidField = field;
          field.setAttribute("aria-invalid", "true");
          field.setAttribute("aria-describedby", message.id);
          message.textContent = "The stage shows your last valid setup. For " + field.closest("label").textContent.trim().toLowerCase()
            + ", enter " + (field.step === "1" ? "a whole number" : "a number")
            + " from " + field.min.replace("-", "−") + " to " + field.max + ".";
          return;
        }
        next[name] = value;
      }
      message.textContent = "";
      state = next;
      phase = 1;
      redraw();
    }

    function wrap(question) {
      return {
        ...question,
        stage() {
          revision++;
          sandboxOpen = false;
          state = question.state;
          phase = 0;
          guess = "";
          clearInvalidField();
          message.textContent = "";
          for (const field of fields) field.value = state[field.dataset.own || field.dataset.control];
          redraw();
        },
        preview(choice) {
          guess = choice;
          redraw();
        },
        reveal() {
          const started = revision;
          return Lab.tween(1700, (progress) => {
            if (started === revision && progress < 1) {
              phase = progress;
              redraw();
            }
          }).then(() => {
            // Complete the stage before the engine displays the verdict, even in reduced motion.
            if (started === revision) {
              if (frame !== null) cancelAnimationFrame(frame);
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
    const theme = window.matchMedia("(prefers-color-scheme: dark)");
    if (theme.addEventListener) theme.addEventListener("change", redraw);
    if (document.fonts) document.fonts.ready.then(redraw);

    if (scrubField) {
      handle.setAttribute("aria-valuemin", min);
      handle.setAttribute("aria-valuemax", max);
      function setPosition(value) {
        scrubField.value = Math.max(min, Math.min(max, Math.round(value * 100) / 100));
        readSandbox();
      }
      function pointer(event) {
        const bounds = canvas.getBoundingClientRect();
        const scale = Math.min(bounds.width / W, bounds.height / H);
        return {
          x: (event.clientX - bounds.left - (bounds.width - W * scale) / 2) / scale,
          y: (event.clientY - bounds.top - (bounds.height - H * scale) / 2) / scale,
          reach: 30 / scale,
        };
      }
      stage.addEventListener("pointerdown", (event) => {
        if (!sandboxOpen || !state || dragId !== undefined || event.button !== 0) return;
        const { x, y, reach } = pointer(event);
        if (Math.hypot(x - scrubX(), y - SCRUB_Y) > reach) return;
        event.preventDefault();
        dragId = event.pointerId;
        handle.focus({ preventScroll: true });
        stage.setPointerCapture(dragId);
        stage.classList.add("dragging");
      });
      stage.addEventListener("pointermove", (event) => {
        if (sandboxOpen && event.pointerId === dragId) {
          const fraction = (pointer(event).x - SCRUB_START) / (SCRUB_END - SCRUB_START);
          setPosition(min + fraction * (max - min));
        }
      });
      stage.addEventListener("lostpointercapture", (event) => {
        if (event.pointerId === dragId) {
          dragId = undefined;
          stage.classList.remove("dragging");
        }
      });
      handle.addEventListener("keydown", (event) => {
        if (!sandboxOpen) return;
        const value = state[scrubField.dataset.own], step = event.shiftKey ? 0.25 : 0.05;
        const values = {
          ArrowLeft: value - step, ArrowDown: value - step, ArrowRight: value + step, ArrowUp: value + step,
          Home: min, End: max,
        };
        if (!Object.hasOwn(values, event.key)) return;
        event.preventDefault();
        setPosition(values[event.key]);
      });
    }

    Lab.experiment({
      id: experiment.id,
      title: experiment.title,
      card: root.querySelector(".challenge"),
      lock(locked) {
        for (const field of fields) field.disabled = locked;
        if (scrubField) {
          if (locked && dragId !== undefined && stage.hasPointerCapture(dragId)) stage.releasePointerCapture(dragId);
          handle.setAttribute("tabindex", locked ? "-1" : "0");
          handle.setAttribute("aria-hidden", String(locked));
          stage.classList.toggle("can-grab", !locked);
        }
      },
      setup(challenge) { challenge.stage(); },
      sandbox() {
        revision++;
        sandboxOpen = true;
        guess = "";
        readSandbox();
      },
      challenges: experiment.challenges.map(wrap),
      generate: () => wrap(experiment.generate()),
    });
  }

  for (const experiment of experiments) {
    document.querySelectorAll("[data-experiment=" + experiment.id + "]").forEach((root) => mount(root, experiment));
  }
})();
