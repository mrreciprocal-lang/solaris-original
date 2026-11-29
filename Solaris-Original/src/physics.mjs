// Exact damped oscillator over one interval with a constant target.
// Retargeting preserves both position and velocity, including during a reversal.
export function spring(state, target, dt, {frequency = 9, damping = .79} = {}) {
  if (dt <= 0) return state.x;
  const omega = 2 * Math.PI * frequency;
  const decay = damping * omega;
  const x = state.x - target;
  const velocity = state.v;
  const scale = Math.exp(-decay * dt);
  const discriminant = 1 - damping * damping;
  let cosine = 1;
  let sineOverRate = dt;

  if (Math.abs(discriminant) > 1e-7) {
    const rate = omega * Math.sqrt(Math.abs(discriminant));
    cosine = discriminant > 0 ? Math.cos(rate * dt) : Math.cosh(rate * dt);
    sineOverRate = (discriminant > 0 ? Math.sin(rate * dt) : Math.sinh(rate * dt)) / rate;
  }

  state.x = target + scale * (x * cosine + (velocity + decay * x) * sineOverRate);
  state.v = scale * (velocity * cosine - (decay * velocity + omega * omega * x) * sineOverRate);
  return state.x;
}

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
