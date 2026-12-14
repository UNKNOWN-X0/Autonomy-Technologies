/* EEI Chapter 4 magnetostatics in SI units. Angles are in degrees. */
(function (root) {
  const MU0 = 4 * Math.PI * 1e-7;
  const RAD = Math.PI / 180;

  // Current is signed along +x. The field makes a signed angle from +x towards +y.
  function wireForce(I, length, B, angle) {
    const perpendicular = angle % 180 === 0 ? 0 : B * Math.sin(angle * RAD);
    return { perpendicular, Fz: perpendicular === 0 ? 0 : I * length * perpendicular };
  }

  // A positive axial current gives a positive azimuthal field around the wire.
  function wireField(I, a, rho) {
    const enclosed = I * Math.min(1, (rho / a) ** 2);
    return { enclosed, H: rho === 0 ? 0 : enclosed / (2 * Math.PI * rho) };
  }

  // In the ideal toroid a contour within the winding encloses one crossing per turn.
  function toroidField(N, I, a, b, rho) {
    const enclosed = rho >= a && rho < b ? N * I : 0;
    return { enclosed, H: rho === 0 ? 0 : enclosed / (2 * Math.PI * rho) };
  }

  // Linear isotropic media with no sheet of free current at the boundary.
  function interfaceFields(mu1, mu2, Hn1, Ht) {
    const Bn = MU0 * mu1 * Hn1;
    const Hn2 = Hn1 * mu1 / mu2;
    return {
      Hn2, Ht, Bn, Bt1: MU0 * mu1 * Ht, Bt2: MU0 * mu2 * Ht,
      alpha1: Math.atan2(Ht, Hn1) / RAD,
      alpha2: Math.atan2(Ht, Hn2) / RAD,
    };
  }

  // Integrate the ideal field over a rectangular core and count the flux through every turn.
  function toroidInductance(N, I, mu, a, b, h) {
    const factor = MU0 * mu * N ** 2 * h;
    const L = factor * Math.log(b / a) / (2 * Math.PI);
    const mean = factor * (b - a) / (Math.PI * (a + b));
    const linkage = L * I;
    return { L, mean, linkage, flux: linkage / N, energy: 0.5 * L * I ** 2 };
  }

  // Series reluctances with a common area, no leakage or fringing. A target uses ideal fractional turns.
  function airGap(length, area, mu, gap, N, I, target) {
    const coreR = length / (MU0 * mu * area);
    const gapR = gap / (MU0 * area);
    const R = coreR + gapR;
    const AL = 1 / R;
    const turns = target === undefined ? N : Math.sqrt(target * R);
    const flux = turns * I / R;
    return { coreR, gapR, R, AL, turns, L: turns ** 2 * AL, flux, B: flux / area };
  }

  const physics = { MU0, wireForce, wireField, toroidField, interfaceFields, toroidInductance, airGap };
  if (typeof module !== "undefined" && module.exports) module.exports = physics;
  else root.EEI4 = physics;
})(typeof window !== "undefined" ? window : globalThis);
