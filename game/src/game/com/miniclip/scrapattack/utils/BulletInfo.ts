// com.miniclip.scrapattack.utils.BulletInfo
import type { Point } from '../../../../../flash/geom/Point';

export class BulletInfo {
  position: Point | null;

  velocity: Point | null;

  pivot: Point | null;

  constructor(param1: Point | null = null, param2: Point | null = null, param3: Point | null = null) {
    this.position = param1;
    this.velocity = param2;
    this.pivot = param3;
  }
}
