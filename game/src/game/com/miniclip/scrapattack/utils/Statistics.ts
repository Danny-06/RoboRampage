// com.miniclip.scrapattack.utils.Statistics
//
// The Object becomes a plain record with the original's keys. Dates are taken from the runtime clock (dateNow).
// `int(Date.getTime())` wraps as in ActionScript; only the difference of two such values is used.
// `substr(0, n)` is `slice(0, n)`.
import { int, isA, uint } from '../../../../../flash/as3';
import { TimerEvent } from '../../../../../flash/events/TimerEvent';
import { dateNow } from '../../../../../flash/utils/timing';
import { Timer } from '../../../../../flash/utils/Timer';
import type { GameWrapper } from '../GameWrapper';
import { EnemyRobot } from '../actors/EnemyRobot';
import { BossActor } from '../actors/bosses/BossActor';

export class Statistics {
  private _game: GameWrapper;

  private _obj: Record<string, unknown>;

  private _tmr: Timer;

  private _weaponUsage: number[];

  private _startTime: Date | null = null;

  private _sessionCount: number;

  constructor(param1: GameWrapper, param2 = 0) {
    this._game = param1;
    this._sessionCount = uint(param2);
    this._obj = {};
    this._weaponUsage = [0, 0, 0, 0];
    this._tmr = new Timer(1000, 0);
    this._tmr.addEventListener(TimerEvent.TIMER, this.handleTimer, false, 0, true);
  }

  start(): void {
    this._startTime = new Date(dateNow());
    this._tmr.start();
    this._obj = {};
    this._weaponUsage = [0, 0, 0, 0];
  }

  finish(): void {
    this._tmr.removeEventListener(TimerEvent.TIMER, this.handleTimer);
  }

  serialize(): Record<string, unknown> {
    const game = this._game;
    const robome = game.robome!;
    this._obj.sessionCount = this._sessionCount;
    this._obj.playerScore = uint(Math.max(0, game.playerScore));
    this._obj.waveCount = game.waveCount;
    const _loc1_ = int(this._startTime!.getTime());
    const _loc2_ = int(new Date(dateNow()).getTime());
    this._obj.sessionLength = uint(Math.max(0, Math.round((_loc2_ - _loc1_) / 1000)));
    this._obj.weaponUse0 = uint(this._weaponUsage[0]);
    this._obj.weaponUse1 = uint(this._weaponUsage[1]);
    this._obj.weaponUse2 = uint(this._weaponUsage[2]);
    this._obj.weaponUse3 = uint(this._weaponUsage[3]);
    this._obj.deadRoboMeX = this.normalizeX(robome.position.x);
    this._obj.deadRoboMeY = this.normalizeY(robome.position.y);
    this._obj.endHeight = this.normalizeY(game.terrain!.surface.highestElevation);
    this._obj.terrainData = this.getTerrainData();
    this._obj.weaponLevel0 = robome.inventory[0].upgradeLevel;
    this._obj.weaponLevel1 = robome.inventory[1].upgradeLevel;
    this._obj.weaponLevel2 = robome.inventory[2].upgradeLevel;
    this._obj.weaponLevel3 = robome.inventory[3].upgradeLevel;
    const _loc3_ = this.getEnemyInfo();
    this._obj.enemyCount = uint(_loc3_.enemyCount);
    this._obj.bossLevel = uint(_loc3_.bossLevel);
    this._obj.bossType = uint(_loc3_.bossType);
    return this._obj;
  }

  private normalizeX(param1: number): number {
    return int(param1 * 100);
  }

  private normalizeY(param1: number): number {
    return int((20 - param1) * 100);
  }

  private getTerrainData(): string {
    let _loc5_ = NaN;
    let _loc6_ = NaN;
    const _loc1_: number[] = [];
    const _loc2_ = this._game.terrain!.surface;
    const _loc3_ = uint(_loc2_.surfaceNodes.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      _loc5_ = _loc2_.surfaceNodes[_loc4_];
      _loc6_ = (this._obj.endHeight as number) - this.normalizeY(_loc5_);
      _loc1_.push(_loc6_);
      _loc4_++;
    }
    return _loc1_.join(',');
  }

  private getEnemyInfo(): { enemyCount: number; bossLevel: number; bossType: number } {
    let _loc2_: BossActor | null = null;
    let _loc6_: string | null = null;
    const _loc1_ = { enemyCount: uint(0), bossLevel: 0, bossType: 0 };
    const actors = this._game.world!.actors!;
    const _loc3_ = uint(actors.length);
    let _loc4_ = 0;
    while (_loc4_ < _loc3_) {
      const _loc5_ = actors[_loc4_];
      if (isA(_loc5_, EnemyRobot)) {
        ++_loc1_.enemyCount;
      }
      if (_loc5_ instanceof BossActor) {
        _loc2_ = _loc5_;
      }
      _loc4_++;
    }
    if (_loc2_) {
      _loc1_.bossLevel = _loc2_.bossConfig.aggressiveness;
      _loc6_ = _loc2_.getPose();
      if (_loc6_.slice(0, 3) == 'Saw') {
        _loc1_.bossType = 1;
      }
      if (_loc6_.slice(0, 7) == 'Bazooka') {
        _loc1_.bossType = 2;
      }
      if (_loc6_.slice(0, 3) == 'Gun') {
        _loc1_.bossType = 3;
      }
      if (_loc6_.slice(0, 5) == 'Flame') {
        _loc1_.bossType = 4;
      }
      if (_loc6_.slice(0, 4) == 'Poop') {
        _loc1_.bossType = 5;
      }
      if (_loc6_.slice(0, 6) == 'Normal') {
        _loc1_.bossType = 5;
      }
    }
    return _loc1_;
  }

  private step(): void {
    let _loc1_ = 0;
    const robome = this._game.robome!;
    if (robome.activeInventory.length >= 4) {
      _loc1_ = robome.inventory.indexOf(robome.weapon!);
      if (_loc1_ >= 0) {
        this._weaponUsage[_loc1_] += 1;
      }
    }
  }

  private handleTimer = (_param1: TimerEvent): void => {
    this.step();
  };
}
