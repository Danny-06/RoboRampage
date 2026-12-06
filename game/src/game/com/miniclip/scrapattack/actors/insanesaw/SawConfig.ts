// com.miniclip.scrapattack.actors.insanesaw.SawConfig
import { int } from '../../../../../../flash/as3';

export class SawConfig {
  sawDamage = 1;

  followingThreshold = 8;

  chargingThreshold = 4;

  aggressiveness = 0;

  constructor(param1: number) {
    param1 = int(param1);
    this.aggressiveness = param1;
    this.followingThreshold *= 1 + Math.random() * 0.2 - 0.1;
    this.chargingThreshold *= 1 + Math.random() * 0.2 - 0.1;
    this.followingThreshold += param1;
    this.chargingThreshold += param1;
  }
}
