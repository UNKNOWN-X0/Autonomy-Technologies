/* EEI Chapter 5 formulas in SI units. The lab converts its control units at the boundary. */
(function (root) {
  // Inward B, rightward speed and clockwise load current are positive.
  function movingBar(B, length, speed, R) {
    const voltage = B * length * speed;
    const current = voltage / R;
    const force = -B * length * current;
    return { voltage, current, force, mechanical: -force * speed, electrical: voltage * current };
  }

  function inducedVoltage(fluxRate, turns = 1) {
    return -turns * fluxRate;
  }

  // Position is the left edge in loop widths. The strip spans [0, 2] in the same units.
  // Use the forward limit at an ideal step boundary, for a loop travelling right.
  function stripLoop(B, width, height, speed, position) {
    const overlap = Math.max(0, Math.min(2, position + 1) - Math.max(0, position));
    const entering = position >= -1 && position < 0;
    const leaving = position >= 1 && position < 2;
    const flux = B * width * height * overlap;
    const emf = inducedVoltage(B * height * speed * (Number(entering) - Number(leaving)));
    return { overlap, flux, emf };
  }

  // Passive terminal voltage of a linear lossless inductor.
  function inductor(L, current, slope) {
    return { voltage: L * slope, linkage: L * current, energy: 0.5 * L * current ** 2 };
  }

  // Smooth reversal between opposite currents, with zero slope at both ends.
  function currentReversal(final, duration, fraction) {
    const angle = Math.PI * fraction;
    return {
      current: -final * Math.cos(angle),
      slope: fraction === 0 || fraction === 1 ? 0 : final * Math.PI * Math.sin(angle) / duration,
    };
  }

  // The dot factor is +1 if the references both enter or both leave dots, otherwise −1.
  function coupledCoils(L1, L2, coupling, dotFactor, slope1, slope2) {
    const mutual = dotFactor * coupling * Math.sqrt(L1 * L2);
    const mutual1 = mutual * slope2;
    const mutual2 = mutual * slope1;
    return { mutual, mutual1, mutual2, voltage1: L1 * slope1 + mutual1, voltage2: L2 * slope2 + mutual2 };
  }

  // Primary load and secondary generator convention, driving a resistive load.
  function transformer(N1, N2, voltage1, load, polarity) {
    const ratio = N1 / N2;
    const reflected = ratio ** 2 * load;
    const fluxRate = voltage1 / N1;
    const voltage2 = polarity * N2 * fluxRate;
    const current2 = voltage2 / load;
    const current1 = polarity * current2 / ratio;
    return { ratio, reflected, fluxRate, voltage2, current2, current1, power: voltage1 * current1 };
  }

  // Phase is in turns, measured from alignment with the field.
  function alternator(N, B, area, frequency, phase) {
    const angle = 2 * Math.PI * phase;
    const peakFlux = B * area;
    const period = 1 / frequency;
    const peak = inducedVoltage(-2 * Math.PI * frequency * peakFlux, N);
    const clean = (value) => Math.abs(value) < 1e-14 ? 0 : value;
    return { period, quarterPeriod: period / 4, peakFlux, peak,
      flux: peakFlux * clean(Math.cos(angle)), voltage: peak * clean(Math.sin(angle)) };
  }

  const physics = { movingBar, inducedVoltage, stripLoop, inductor, currentReversal, coupledCoils, transformer, alternator };
  if (typeof module === "object" && module.exports) module.exports = physics;
  else root.EEI5 = physics;
})(typeof window === "object" ? window : globalThis);
