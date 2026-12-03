// fl.motion.easing.Quadratic, ported from the class compiled into the SWF (the same formulas as
// fl.transitions.easing.Regular). Arguments: time, begin, change, duration.
export class Quadratic {
  static easeIn(this: void, t: number, b: number, c: number, d: number): number {
    t = t / d;
    return c * t * t + b;
  }
  static easeOut(this: void, t: number, b: number, c: number, d: number): number {
    t = t / d;
    return -c * t * (t - 2) + b;
  }
  static easeInOut(this: void, t: number, b: number, c: number, d: number): number {
    t = t / (d / 2);
    if (t < 1) return (c / 2) * t * t + b;
    t--;
    return (-c / 2) * (t * (t - 2) - 1) + b;
  }
}
