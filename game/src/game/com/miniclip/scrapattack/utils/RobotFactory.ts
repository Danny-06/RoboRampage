// com.miniclip.scrapattack.utils.RobotFactory
//
// `_instance` is declared and never used, as in the original.
import type Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Point } from '../../../../../flash/geom/Point';
import type { Rectangle } from '../../../../../flash/geom/Rectangle';
import { int, uint } from '../../../../../flash/as3';
import type { Actor } from '../../box2dgame/actors/Actor';
import { PointUtils } from '../../box2dgame/utils/PointUtils';
import type { World } from '../../box2dgame/World';
import type { TerrainActor } from '../../terraingame/actors/TerrainActor';
import { GlobalSettings } from '../GlobalSettings';
import { BonusActor } from '../actors/BonusActor';
import type { CageActor } from '../actors/CageActor';
import { Debris } from '../actors/Debris';
import { Blimp } from '../actors/blimps/Blimp';
import { BlimpBuilder } from '../actors/blimps/BlimpBuilder';
import { BlimpConfig } from '../actors/blimps/BlimpConfig';
import { BlimpStateMachine } from '../actors/blimps/BlimpStateMachine';
import { BossActor } from '../actors/bosses/BossActor';
import { BossBuilder } from '../actors/bosses/BossBuilder';
import { BossConfig } from '../actors/bosses/BossConfig';
import { BossStateMachine } from '../actors/bosses/BossStateMachine';
import { CrazyGun } from '../actors/crazygun/CrazyGun';
import { CrazyGunBuilder } from '../actors/crazygun/CrazyGunBuilder';
import { CrazyGunConfig } from '../actors/crazygun/CrazyGunConfig';
import { CrazyGunStateMachine } from '../actors/crazygun/CrazyGunStateMachine';
import { DroneBopperActor } from '../actors/dronebopper/DroneBopperActor';
import { DroneBopperBuilder } from '../actors/dronebopper/DroneBopperBuilder';
import { DroneBopperStateMachine } from '../actors/dronebopper/DroneBopperStateMachine';
import { InsaneSaw } from '../actors/insanesaw/InsaneSaw';
import { InsaneSawBuilder } from '../actors/insanesaw/InsaneSawBuilder';
import { InsaneSawStateMachine } from '../actors/insanesaw/InsaneSawStateMachine';
import { SawConfig } from '../actors/insanesaw/SawConfig';
import { JunkBuilder } from '../actors/junk/JunkBuilder';
import { JunkRobot } from '../actors/junk/JunkRobot';
import { RoboMe } from '../actors/robome/RoboMe';
import { RoboMeBuilder } from '../actors/robome/RoboMeBuilder';
import { RoboMeStateMachine } from '../actors/robome/RoboMeStateMachine';
import type { BonusCommand } from '../bonus/BonusCommand';
import { HealthBonusCommand } from '../bonus/HealthBonusCommand';
import { WeaponEnablerBonusCommand } from '../bonus/WeaponEnablerBonusCommand';
import { WeaponUpgradeBonusCommand } from '../bonus/WeaponUpgradeBonusCommand';
import { FlyingConfig } from '../configs/FlyingConfig';
import { JumpConfig } from '../configs/JumpConfig';
import { MotionConfig } from '../configs/MotionConfig';
import { HeroController } from '../controllers/HeroController';
import { JetPack } from '../gadgets/JetPack';
import type { RobotPartFactory } from './RobotPartFactory';

export class RobotFactory {
  private static _instance: RobotFactory | null = null;

  private _partFactory: RobotPartFactory | null;

  private _blimpBuilder: BlimpBuilder | null = null;

  private _crazyGunBuilder: CrazyGunBuilder | null = null;

  private _insaneSawBuilder: InsaneSawBuilder | null = null;

  constructor(param1: RobotPartFactory) {
    this._partFactory = param1;
  }

  destroy(): void {
    if (this._blimpBuilder) {
      this._blimpBuilder.destroy();
    }
    this._blimpBuilder = null;
    if (this._crazyGunBuilder) {
      this._crazyGunBuilder.destroy();
    }
    this._crazyGunBuilder = null;
    if (this._insaneSawBuilder) {
      this._insaneSawBuilder.destroy();
    }
    this._insaneSawBuilder = null;
    this._partFactory = null;
  }

  createRoboMe(param1: TerrainActor): RoboMe {
    const _loc2_ = new RoboMeBuilder(param1.world, this);
    const _loc3_ = new MotionConfig();
    _loc3_.walkSpeed = GlobalSettings.roboMeWalkSpeed * _loc2_.scale;
    _loc3_.runSpeed = GlobalSettings.roboMeWalkSpeed * _loc2_.scale;
    const _loc4_ = new JumpConfig();
    _loc4_.speed = GlobalSettings.roboMeJumpSpeed * _loc2_.scale;
    _loc4_.airwalkRatio = GlobalSettings.roboMeAirwalkRatio;
    const _loc5_ = new HeroController();
    const _loc6_ = new RoboMeStateMachine();
    const _loc7_ = new RoboMe(_loc2_, _loc5_, _loc3_, _loc4_, _loc6_);
    _loc7_.health = GlobalSettings.roboMeDefaultHealth;
    _loc7_.terrain = param1;
    return _loc7_;
  }

  createInsaneSaw(param1: TerrainActor, _param2: number, param3: number, param4: Actor | null): InsaneSaw {
    param3 = int(param3);
    const _loc6_ = this.getInsaneSawBuilder(param1.world);
    const _loc7_ = new MotionConfig();
    _loc7_.walkSpeed += (0.1 * param3) / 5;
    _loc7_.runSpeed += (0.1 * param3) / 5;
    const _loc8_ = new SawConfig(param3);
    _loc8_.chargingThreshold = GlobalSettings.insaneSawChargingThreshold;
    _loc8_.followingThreshold = GlobalSettings.insaneSawFollowingThreshold;
    _loc8_.sawDamage = GlobalSettings.insaneSawDamage;
    const _loc5_ = new InsaneSaw(param1, _loc6_, _loc7_, _loc8_, new InsaneSawStateMachine(), param4);
    _loc5_.health = GlobalSettings.insaneSawDefaultHealth;
    return _loc5_;
  }

  createCrazyGun(param1: TerrainActor, param2: CageActor, param3: number, param4: Actor | null): CrazyGun {
    param3 = int(param3);
    let _loc5_: CrazyGun | null = null;
    const _loc6_ = this.getCrazyGunBuilder(param1.world);
    const _loc7_ = new MotionConfig();
    _loc7_.walkSpeed *= 1.5;
    _loc7_.runSpeed *= 1.5;
    const _loc8_ = new CrazyGunConfig(param3);
    _loc5_ = new CrazyGun(param1, param2, _loc6_, _loc7_, _loc8_, new CrazyGunStateMachine(), param4);
    _loc5_.health = GlobalSettings.crazyGunDefaultHealth;
    return _loc5_;
  }

  createBlimp(param1: TerrainActor, param2: Rectangle | null, param3: number, param4: Actor | null): Blimp {
    param3 = int(param3);
    let _loc5_: Blimp | null = null;
    const _loc6_ = this.getBlimpBuilder(param1.world);
    const _loc7_ = new FlyingConfig();
    _loc7_.stabilizationTorque = GlobalSettings.flyingRobotStabilizationTorque;
    const _loc8_ = new BlimpConfig(param3);
    _loc5_ = new Blimp(param1, param2, _loc6_, _loc8_, _loc7_, new BlimpStateMachine(), param4);
    _loc5_.health = GlobalSettings.blimpDefaultHealth;
    return _loc5_;
  }

  createBoss(
    param1: TerrainActor,
    param2: CageActor,
    param3: number,
    param4: number,
    param5: Actor | null,
  ): BossActor {
    param3 = uint(param3);
    param4 = int(param4);
    let _loc6_: BossActor | null = null;
    const _loc7_ = new BossBuilder(param1.world, this);
    let _loc8_ = int(Math.floor(param4 / 10));
    _loc8_ = int(Math.max(_loc8_, 1));
    _loc8_ = int(Math.min(_loc8_, 5));
    const _loc9_ = new BossConfig(_loc8_);
    _loc6_ = new BossActor(param1, param2, _loc7_, _loc9_, new BossStateMachine(param3), param5, this);
    _loc6_.health = GlobalSettings.bossDefaultHealth;
    return _loc6_;
  }

  createDroneBopper(param1: TerrainActor, param2: Actor | null, param3: Actor | null): DroneBopperActor {
    let _loc4_: DroneBopperActor | null = null;
    const _loc5_ = new DroneBopperBuilder(param1.world, this);
    const _loc6_ = new FlyingConfig();
    _loc6_.stabilizationTorque = GlobalSettings.flyingRobotStabilizationTorque;
    _loc4_ = new DroneBopperActor(param1, _loc5_, _loc6_, new DroneBopperStateMachine(), param2, param3);
    _loc4_.health = GlobalSettings.droneDefaultHealth;
    return _loc4_;
  }

  createJunk(param1: TerrainActor, param2: string | null): JunkRobot {
    let _loc3_: JunkRobot | null = null;
    const _loc4_ = new JunkBuilder(param1.world);
    _loc3_ = new JunkRobot(param1, _loc4_, param2);
    _loc3_.health = GlobalSettings.junkDefaultHealth;
    _loc3_.setAngle(Math.random() * 360);
    return _loc3_;
  }

  createDebris(
    param1: string,
    param2: World,
    param3: TerrainActor,
    param4: Box2D.Dynamics.b2FixtureDef[],
    param5: Point,
    param6: Point,
    param7: number,
    param8 = 0,
  ): Debris {
    const _loc9_ = GlobalSettings.debrisMinimumLifeSpan;
    const _loc10_ = GlobalSettings.debrisMinimumThreshold;
    if (!PointUtils.isValid(param5)) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw 'Error. Attempt to create a Debris object with an invalid position.';
    }
    if (!PointUtils.isValid(param6)) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw 'Error. Attempt to create a Debris object with an invalid velocity.';
    }
    return new Debris(param1, param2, param3, param4, param5, param6, param7, param8, _loc9_, _loc10_);
  }

  createJetPack(): JetPack {
    return new JetPack(
      GlobalSettings.jetpackImpulse,
      GlobalSettings.jetpackFuelMax,
      GlobalSettings.jetpackFuelMax,
      GlobalSettings.jetpackFuelConsumption,
      GlobalSettings.jetpackFuelRegeneration,
    );
  }

  createWeaponEnabler(param1: RoboMe, param2: number, param3: Point): BonusActor {
    param2 = int(param2);
    const _loc4_ = ['BonusMiniGun', 'BonusBazooka', 'BonusFlamethrower', 'BonusTazer'];
    const _loc5_: BonusCommand = new WeaponEnablerBonusCommand(param1, param2);
    return new BonusActor(param1.terrain!, _loc5_, param3, 1, -1, _loc4_[param2]);
  }

  createWeaponUpgrade(param1: RoboMe, param2: number, param3: Point): BonusActor {
    param2 = int(param2);
    let _loc4_ = 'BonusWeaponUpgrade';
    const _loc5_ = ['BonusMiniGun', 'BonusBazooka', 'BonusFlamethrower', 'BonusTazer'];
    if (param2 >= 0) {
      _loc4_ = _loc5_[param2];
    }
    const _loc6_: BonusCommand = new WeaponUpgradeBonusCommand(param1, param2);
    return new BonusActor(param1.terrain!, _loc6_, param3, 1, -1, _loc4_);
  }

  createHealthPack(param1: RoboMe, param2: Point): BonusActor {
    const _loc3_: BonusCommand = new HealthBonusCommand(param1, GlobalSettings.roboMeDefaultHealth);
    return new BonusActor(param1.terrain!, _loc3_, param2, 1, -1, 'BonusHealth');
  }

  private getCrazyGunBuilder(param1: World): CrazyGunBuilder {
    if (this._crazyGunBuilder) {
      if (this._crazyGunBuilder.world == param1) {
        return this._crazyGunBuilder;
      }
    }
    this._crazyGunBuilder = new CrazyGunBuilder(param1, this);
    return this._crazyGunBuilder;
  }

  private getBlimpBuilder(param1: World): BlimpBuilder {
    if (this._blimpBuilder) {
      if (this._blimpBuilder.world == param1) {
        return this._blimpBuilder;
      }
    }
    this._blimpBuilder = new BlimpBuilder(param1, this);
    return this._blimpBuilder;
  }

  private getInsaneSawBuilder(param1: World): InsaneSawBuilder {
    if (this._insaneSawBuilder) {
      if (this._insaneSawBuilder.world == param1) {
        return this._insaneSawBuilder;
      }
    }
    this._insaneSawBuilder = new InsaneSawBuilder(param1, this);
    return this._insaneSawBuilder;
  }

  get partFactory(): RobotPartFactory | null {
    return this._partFactory;
  }
}
