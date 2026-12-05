// com.miniclip.box2dgame.types.Material
export class Material {
  friction: number = NaN;

  density: number = NaN;

  restitution: number = NaN;

  constructor(param1 = 0.5, param2 = 0.5, param3 = 1) {
    this.friction = param1;
    this.restitution = param2;
    this.density = param3;
  }

  static fromString(param1: string): Material {
    const _loc2_ = param1.split(',');
    // The strings are coerced to Number by the parameter types.
    return new Material(Number(_loc2_[0]), Number(_loc2_[1]), Number(_loc2_[2]));
  }

  clone(): Material {
    return new Material(this.friction, this.restitution, this.density);
  }

  toString(): string {
    return '[ Material f:' + this.friction + ', r:' + this.restitution + ', d:' + this.density + ' ]';
  }
}
