// fl.transitions.easing.Regular, ported from the class compiled into the SWF. Arguments: time, begin, change,
// duration.
export class Regular {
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
