// com.miniclip.scrapattack.bonus.BonusCommand
import type { RoboMe } from '../actors/robome/RoboMe';

export class BonusCommand {
  protected _target: RoboMe;

  constructor(param1: RoboMe) {
    this._target = param1;
  }

  execute(): void {}
}
