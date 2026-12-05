// com.miniclip.scrapattack.actors.crazygun.CrazyGunConfig
import { int } from '../../../../../../flash/as3';

export class CrazyGunConfig {
  criticalDistance = 4;

  retreatDistance = 6;

  shootingDistance = 8;

  granadeDistance = 9;

  aggressiveness = 0;

  constructor(param1: number) {
    const _loc2_ = 0.1;
    this.criticalDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
    this.retreatDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
    this.shootingDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
    this.granadeDistance *= 1 + Math.random() * _loc2_ - _loc2_ / 2;
    this.aggressiveness = int(param1);
  }
}
