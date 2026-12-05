// com.miniclip.scrapattack.actors.BaseRobot
//
// BaseActor's constructor calls createBodies, which subclasses override; the field initialisers run in preSuper so
// nothing a subclass sets there is undone afterwards (trap 20). Implements TerrainAwareActor and Robot, both
// tested with `is`.
import { cast, implement, int, preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { CharacterActor } from '../../box2dgame/actors/CharacterActor';
import { Projectile } from '../../box2dgame/actors/Projectile';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import type { World } from '../../box2dgame/World';
import type { TerrainActor } from '../../terraingame/actors/TerrainActor';
import { TerrainAwareActor } from '../../terraingame/actors/TerrainAwareActor';
import { ScrapAttackAudio } from '../sound/ScrapAttackAudio';
import { Robot } from './Robot';

export class BaseRobot extends CharacterActor implements TerrainAwareActor, Robot {
  private _terrain!: TerrainActor | null;

  private _orientation!: number;

  private _exploded!: boolean;

  private _markForExplosion!: boolean;

  protected _hit!: boolean;

  constructor(
    param1: World | null,
    param2: Box2D.Dynamics.b2FilterData | null = null,
    param3: string | null = null,
  ) {
    preSuper(new.target, (self) => {
      self._terrain = null;
      self._orientation = 0;
      self._exploded = false;
      self._markForExplosion = false;
      self._hit = false;
    });
    super(param1, param2, param3);
    this.centerOffset = new Point(0, -1.3);
  }

  override step(param1: number): void {
    super.step(param1);
    if (this._markForExplosion) {
      this.onExplosion();
      this._markForExplosion = false;
    }
    this._hit = false;
  }

  getPose(): string {
    return '';
  }

  protected override onCollision(param1: ContactNotification): void {
    let _loc2_: Projectile | null = null;
    if (param1.actorB instanceof Projectile) {
      _loc2_ = cast(param1.actorB, Projectile)!;
      _loc2_.giveDamage(this);
      this._world.requestSoundEffect(ScrapAttackAudio.ENEMY_HURT);
    }
    super.onCollision(param1);
  }

  protected override checkHealth(): void {
    if (this.health <= 0) {
      this.explode();
    }
  }

  private explode(): boolean {
    if (this._exploded) {
      return false;
    }
    this._exploded = true;
    this._markForExplosion = true;
    return true;
  }

  protected onExplosion(): void {
    this._world.destroyActor(this);
  }

  preventTerrainTunneling(_param1: number): void {
    const _loc2_ = this._terrain!.position.y + this._terrain!.surface.getElevationAt(this.position.x);
    this.setPosition(new Point(this.position.x, _loc2_));
  }

  get terrain(): TerrainActor | null {
    return this._terrain;
  }

  set terrain(param1: TerrainActor | null) {
    this._terrain = param1;
  }

  get orientation(): number {
    return this._orientation;
  }

  set orientation(param1: number) {
    this._orientation = int(param1);
  }

  isHit(): boolean {
    return this._hit;
  }
}

implement(BaseRobot, TerrainAwareActor, Robot);
