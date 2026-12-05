// com.miniclip.scrapattack.rendering.spritecontrollers.bossweapon.BossFlameCtrl
import { as } from '../../../../../../../flash/as3';
import { Sprite } from '../../../../../../../flash/display/Sprite';
import type { BossState } from '../../../actors/bosses/states/BossState';
import { FlameAttackState } from '../../../actors/bosses/states/FlameAttackState';
import { BossWeaponCtrl } from './BossWeaponCtrl';

export class BossFlameCtrl extends BossWeaponCtrl {
  private _flameState: FlameAttackState | null;

  private _nozzleLeft: Sprite | null;

  private _nozzleRight: Sprite | null;

  constructor(param1: Sprite, param2: BossState) {
    super(param1, param2);
    this._flameState = as(param2, FlameAttackState);
    this._nozzleLeft = as(param1.getChildByName('nozzleLeft'), Sprite);
    this._nozzleRight = as(param1.getChildByName('nozzleRight'), Sprite);
  }

  override update(): void {
    this._nozzleLeft!.rotation = (this._flameState!.gunLeft.angle * 180) / Math.PI;
    this._nozzleRight!.rotation = (this._flameState!.gunRight.angle * 180) / Math.PI;
    super.update();
  }
}
