// com.miniclip.scrapattack.actors.junk.JunkRobot
//
// Trap 20: createBodies runs during BaseActor's constructor and reads _builder and _type, which the original sets
// before super(...): they are set in preSuper. The original declares only a setter for `health`: the getter is
// written out (trap 22). TerrainAwareActor is already implemented by BaseRobot, so `is` finds it through the
// prototype chain.
import { preSuper } from '../../../../../../flash/as3';
import type Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { SoundMessage } from '../../../box2dgame/events/SoundMessage';
import type { ContactNotification } from '../../../box2dgame/types/ContactNotification';
import type { TerrainActor } from '../../../terraingame/actors/TerrainActor';
import type { TerrainAwareActor } from '../../../terraingame/actors/TerrainAwareActor';
import { ScrapAttackAudio } from '../../sound/ScrapAttackAudio';
import { BaseRobot } from '../BaseRobot';
import { Explosion } from '../Explosion';
import { RoboMe } from '../robome/RoboMe';
import type { JunkBuilder } from './JunkBuilder';
import type { JunkType } from './JunkType';

export class JunkRobot extends BaseRobot implements TerrainAwareActor {
  private _builder!: JunkBuilder;

  private _type!: JunkType | null;

  private _dead = false;

  constructor(param1: TerrainActor, param2: JunkBuilder, param3: string | null) {
    preSuper(new.target, (self) => {
      self._builder = param2;
      self._type = self._builder.getType(param3);
    });
    super(param1.world, null, param3);
    this.terrain = param1;
  }

  protected override createBodies(_param1: Box2D.Dynamics.b2FilterData): void {
    this.addBody(this._builder.getBody(this._type!.body));
  }

  private spawnDebris(): void {
    const _loc1_ = this._builder.getDebris(this, this._type!.debris);
    const _loc2_ = _loc1_.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      this._world.addActor(_loc1_[_loc3_]);
      _loc3_++;
    }
  }

  protected override onAddedToWorld(): void {
    this._world.requestMessage(
      new SoundMessage(SoundMessage.SOUND, 2, ScrapAttackAudio.VOICE_JUNK_DROP, -1, 900),
    );
  }

  protected override onExplosion(): void {
    this._dead = true;
    const _loc1_ = new Explosion(this._world, this.position.clone(), 2, 1, null);
    _loc1_.setLinearVelocity(this.linearVelocity.clone());
    this._world.addActor(_loc1_);
    this.spawnDebris();
    super.onExplosion();
  }

  protected override onCollision(param1: ContactNotification): void {
    if (!this._dead && param1.actorB == this.terrain) {
      this.onExplosion();
    } else if (!this._dead && param1.actorB instanceof RoboMe) {
      param1.actorB.takeDamage(100);
      this.onExplosion();
    } else {
      super.onCollision(param1);
    }
  }

  override get health(): number {
    return super.health;
  }

  override set health(param1: number) {
    this._health = param1;
  }
}
