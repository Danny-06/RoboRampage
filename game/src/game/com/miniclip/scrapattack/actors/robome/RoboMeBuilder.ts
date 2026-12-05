// com.miniclip.scrapattack.actors.robome.RoboMeBuilder
import { asClass } from '../../../../../../flash/as3';
import type { MovieClip } from '../../../../../../flash/display/MovieClip';
import { Point } from '../../../../../../flash/geom/Point';
import { Rectangle } from '../../../../../../flash/geom/Rectangle';
import { getDefinitionByName } from '../../../../../../flash/utils/getDefinitionByName';
import type Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import { BoxDefinition } from '../../../box2dgame/types/BoxDefinition';
import { CircleDefinition } from '../../../box2dgame/types/CircleDefinition';
import type { World } from '../../../box2dgame/World';
import { Bazooka } from '../../gadgets/Bazooka';
import { BazookaAimCursor } from '../../gadgets/BazookaAimCursor';
import { Flamethrower } from '../../gadgets/Flamethrower';
import type { JetPack } from '../../gadgets/JetPack';
import { MachineGun } from '../../gadgets/MachineGun';
import { Tazer } from '../../gadgets/Tazer';
import type { UpgradeableGun } from '../../gadgets/UpgradeableGun';
import { Materials } from '../../utils/Materials';
import type { RobotFactory } from '../../utils/RobotFactory';
import { ActorBuilder } from '../ActorBuilder';
import { ActorIDs } from '../ActorIDs';
import type { RoboMe } from './RoboMe';

type b2Body = Box2D.Dynamics.b2Body;

export class RoboMeBuilder extends ActorBuilder {
  private _factory: RobotFactory | null;

  private _aimCursor: BazookaAimCursor | null = null;

  constructor(param1: World | null, param2: RobotFactory) {
    super(param1, 1.32);
    this._factory = param2;
  }

  override destroy(): void {
    this._factory = null;
    super.destroy();
  }

  getTrunk(param1: Box2D.Dynamics.b2FilterData): b2Body {
    const _loc2_ = this.scale;
    const _loc3_: Box2D.Dynamics.b2FixtureDef[] = [];
    const _loc4_ = new CircleDefinition(new Point(0, -1.23 * _loc2_), 0.6 * _loc2_, Materials.ROBOT_BODY);
    const _loc5_ = new CircleDefinition(new Point(0, -2 * _loc2_), 0.6 * _loc2_, Materials.ROBOT_BODY);
    const _loc6_ = 1.6;
    const _loc7_ = new BoxDefinition(new Rectangle(-_loc6_ / 2, -1.6, _loc6_, 0.6), Materials.ROBOT_BODY);
    _loc4_.filter = param1;
    _loc5_.filter = param1;
    _loc7_.filter = param1;
    _loc3_.push(_loc5_);
    _loc3_.push(_loc4_);
    _loc3_.push(_loc7_);
    // createTrunk already adds these fixtures; the original adds them a second time (the trunk has six).
    const _loc8_ = this._factory!.partFactory!.createTrunk(this._world!.world!, _loc3_);
    const _loc9_ = _loc3_.length;
    let _loc10_ = 0;
    while (_loc10_ < _loc9_) {
      _loc8_.CreateFixture(_loc3_[_loc10_]);
      _loc10_++;
    }
    return _loc8_;
  }

  getLegs(param1: Box2D.Dynamics.b2FilterData): b2Body {
    return this._factory!.partFactory!.createWheel(this._world!.world!, 1.2 * this.scale, 0, param1);
  }

  getMotor(param1: b2Body, param2: b2Body): Box2D.Dynamics.Joints.b2RevoluteJoint | null {
    return this._factory!.partFactory!.createMotor(
      this._world!.world!,
      param1,
      param2,
      new Point(0, -0.6 * this.scale),
      new Point(0, -0.6 * this.scale),
    );
  }

  getJetPack(): JetPack {
    return this._factory!.createJetPack();
  }

  getHeadFromBody(param1: b2Body): Box2D.Dynamics.b2Fixture {
    return param1.GetFixtureList();
  }

  getInventory(param1: RoboMe): UpgradeableGun[] {
    this._aimCursor = new BazookaAimCursor(this._world!);
    const _loc2_ = asClass<MovieClip>(getDefinitionByName('assets.MachineGun_1_AFireNozzle'))!;
    const _loc3_ = asClass<MovieClip>(getDefinitionByName('assets.Bazooka_1_AFireNozzle'))!;
    const _loc4_: UpgradeableGun[] = [];
    _loc4_[ActorIDs.WEAPON_MINIGUN] = new MachineGun(param1, new _loc2_());
    _loc4_[ActorIDs.WEAPON_BAZOOKA] = new Bazooka(param1, new _loc3_(), this._aimCursor);
    _loc4_[ActorIDs.WEAPON_FLAMETHROWER] = new Flamethrower(param1);
    _loc4_[ActorIDs.WEAPON_TAZER] = new Tazer(param1);
    _loc4_[0].upgradeToLevel(1);
    return _loc4_;
  }

  getAimCursor(_param1: RoboMe): BazookaAimCursor | null {
    return this._aimCursor;
  }
}
