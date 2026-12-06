// com.miniclip.scrapattack.actors.bosses.BossBuilder
//
// `_debrisVertices`, a Dictionary keyed by name, is a Map. getGunBulletPrototype tests `_rocketPrototype` where
// it means `_bulletPrototype`, as in the original: with a rocket made first and no bullet yet it would read the
// world of a null bullet and throw. The boss's states make their guns before their bazookas (BossStateMachine.init),
// and each boss has a builder of its own (RobotFactory.createBoss), so the game never gets there.
// addWeapon gives other weapons than the saw and the bazooka no fixture and returns null; the game asks only for
// those two. `_hatchBody` is declared and never used, as in the original. RobotFactory is imported for its type
// only: it imports this class.
import { int } from '../../../../../../flash/as3';
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { Projectile } from '../../../box2dgame/actors/Projectile';
import { CircleDefinition } from '../../../box2dgame/types/CircleDefinition';
import { PolygonDefinition } from '../../../box2dgame/types/PolygonDefinition';
import type { World } from '../../../box2dgame/World';
import { GlobalSettings } from '../../GlobalSettings';
import { FlamethrowerBullet } from '../../gadgets/FlamethrowerBullet';
import { Gun } from '../../gadgets/Gun';
import { Rocket } from '../../gadgets/Rocket';
import { CategoryBits } from '../../utils/CategoryBits';
import { Materials } from '../../utils/Materials';
import type { Oscillation } from '../../utils/Oscillation';
import { PointOscillator } from '../../utils/PointOscillator';
import { Pulse } from '../../utils/Pulse';
import type { RobotFactory } from '../../utils/RobotFactory';
import { ActorBuilder } from '../ActorBuilder';
import { Explosion } from '../Explosion';
import type { BossActor } from './BossActor';
import { BossBazooka } from './BossBazooka';
import { BossFlamethrower } from './BossFlamethrower';
import { BossShoulderSaw } from './BossShoulderSaw';
import { BossWeapons } from './BossWeapons';

const { b2Body, b2BodyDef, b2FilterData } = Box2D.Dynamics;

type b2Body = Box2D.Dynamics.b2Body;
type b2Fixture = Box2D.Dynamics.b2Fixture;
type b2FixtureDef = Box2D.Dynamics.b2FixtureDef;

export class BossBuilder extends ActorBuilder {
  private _factory: RobotFactory | null;

  private _rocketPrototype: Rocket | null = null;

  private _bulletPrototype: Projectile | null = null;

  private _flamethrowerBulletPrototype: FlamethrowerBullet | null = null;

  private _debrisVertices: Map<string, Point[]> | null = null;

  private _hatchBody: b2Body | null = null;

  constructor(param1: World, param2: RobotFactory) {
    super(param1, 1);
    this._factory = param2;
    this.populateVertexList();
  }

  override destroy(): void {
    this._factory = null;
    super.destroy();
  }

  getBody(param1: Box2D.Dynamics.b2FilterData): b2Body {
    let _loc3_: b2Body | null = null;
    let _loc6_: b2Fixture | null = null;
    let _loc8_: b2FixtureDef | null = null;
    const _loc2_ = new b2BodyDef();
    _loc2_.type = b2Body.b2_dynamicBody;
    _loc2_.fixedRotation = true;
    _loc2_.allowSleep = false;
    _loc3_ = this._world!.world!.CreateBody(_loc2_);
    const _loc4_: b2FixtureDef[] = [];
    _loc4_.push(this.getBodyFixtureDef());
    _loc4_.push(this.getCockpitFixtureDef());
    _loc4_.push(this.getHatchFixtureDef());
    const _loc5_ = _loc4_.length;
    let _loc7_ = 0;
    while (_loc7_ < _loc5_) {
      _loc8_ = _loc4_[_loc7_];
      _loc8_.filter.categoryBits = param1.categoryBits;
      _loc8_.filter.maskBits = param1.maskBits;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the original keeps the fixture and never reads it
      _loc6_ = _loc3_.CreateFixture(_loc8_);
      _loc7_++;
    }
    return _loc3_;
  }

  getShoulderSawLeft(param1: b2Body): BossShoulderSaw {
    return this.getShoulderSaw(param1, new Point(-2, 0), new Point(-2.8333, -0.6666));
  }

  getShoulderSawRight(param1: b2Body): BossShoulderSaw {
    return this.getShoulderSaw(param1, new Point(2, 0), new Point(2.8333, -0.6666));
  }

  private getDebrisVertices(param1: string): Point[] | null {
    return this._debrisVertices!.get(param1) ?? null;
  }

  getDebrisPiece(param1: BossActor, param2: string, param3: Point, param4: Point): Actor {
    const _loc5_ = param4.x > 0 ? 1 : -1;
    const _loc6_: b2FixtureDef[] = [];
    _loc6_.push(new PolygonDefinition(this.getDebrisVertices(param2), Materials.BOSS));
    return this._factory!.createDebris(
      param2,
      this._world!,
      param1.terrain!,
      _loc6_,
      param1.position.add(param3),
      param4,
      _loc5_,
    );
  }

  getDebris(param1: BossActor): Actor[] {
    const _loc2_: Actor[] = [];
    _loc2_.push(this.getDebrisPiece(param1, 'BossDebrisBodyLeft1', new Point(-1.8, 0.2), new Point(-3, -5)));
    _loc2_.push(this.getDebrisPiece(param1, 'BossDebrisBodyLeft2', new Point(-1.8, 0.2), new Point(-3, -5)));
    _loc2_.push(this.getDebrisPiece(param1, 'BossDebrisBodyRight1', new Point(1.9, 0.1), new Point(3, -5)));
    _loc2_.push(this.getDebrisPiece(param1, 'BossDebrisBodyRight2', new Point(1.9, 0.1), new Point(3, -5)));
    _loc2_.push(this.getDebrisPiece(param1, 'BossDebrisCockpit', new Point(0, -3.5), new Point(0, -5)));
    _loc2_.push(
      this.getDebrisPiece(param1, 'BossDebrisPropellerLeft', new Point(-3.73, 0.85), new Point(-1, -5)),
    );
    _loc2_.push(
      this.getDebrisPiece(param1, 'BossDebrisPropellerRight', new Point(4.7, 1.11), new Point(1, -5)),
    );
    return _loc2_;
  }

  getBazooka(param1: BossActor): Gun {
    const _loc2_ = new BossBazooka(param1);
    _loc2_.automaticRepetition = true;
    _loc2_.reloadTime = 1;
    _loc2_.ammunitionSpeed = GlobalSettings.bossBazookaRocketSpeed;
    _loc2_.position.x = 0;
    _loc2_.position.y = 4.8;
    _loc2_.length = 2.85;
    _loc2_.errorRate = 0.001;
    _loc2_.projectilePrototype = this.getRocketPrototype(param1.world);
    return _loc2_;
  }

  getFlamethrower(param1: BossActor): BossFlamethrower {
    const _loc2_ = new BossFlamethrower(param1);
    _loc2_.automaticRepetition = true;
    _loc2_.reloadTime = 15;
    _loc2_.ammunitionSpeed = 3;
    _loc2_.position.x = 0;
    _loc2_.position.y = 6.33;
    _loc2_.length = 1.8;
    _loc2_.errorRate = 0.01;
    _loc2_.projectilePrototype = this.getFlamethrowerBulletPrototype(param1.world);
    return _loc2_;
  }

  getGun(param1: BossActor, param2: number): Gun {
    param2 = int(param2);
    const _loc3_ = new Gun(param1);
    _loc3_.automaticRepetition = true;
    _loc3_.reloadTime = 10;
    _loc3_.ammunitionSpeed = 6;
    _loc3_.position.x = param2 * 1.6;
    _loc3_.position.y = 3.43;
    _loc3_.length = 4.3;
    _loc3_.errorRate = 0.01;
    _loc3_.projectilePrototype = this.getGunBulletPrototype(param1.world);
    return _loc3_;
  }

  private getGunBulletPrototype(param1: World): Projectile {
    let _loc3_: Box2D.Dynamics.b2FilterData | null = null;
    let _loc2_ = false;
    if (this._rocketPrototype) {
      _loc2_ = true;
      if (this._bulletPrototype!.world != param1) {
        _loc2_ = false;
      }
    }
    if (!_loc2_) {
      _loc3_ = new b2FilterData();
      _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
      _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
      this._bulletPrototype = new Projectile(param1, null, null, true, false, null, _loc3_);
      this._bulletPrototype.symbolID = 'BossBullet';
      this._bulletPrototype.lifeSpan = 10;
      this._bulletPrototype.damagePoints = 400;
    }
    return this._bulletPrototype!;
  }

  private getFlamethrowerBulletPrototype(param1: World): FlamethrowerBullet {
    let _loc3_: Box2D.Dynamics.b2FilterData | null = null;
    let _loc2_ = false;
    if (this._flamethrowerBulletPrototype) {
      _loc2_ = true;
      if (this._flamethrowerBulletPrototype.world != param1) {
        _loc2_ = false;
      }
    }
    if (!_loc2_) {
      _loc3_ = new b2FilterData();
      _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
      _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
      this._flamethrowerBulletPrototype = new FlamethrowerBullet(
        param1,
        null,
        null,
        true,
        false,
        null,
        _loc3_,
      );
      this._flamethrowerBulletPrototype.symbolID = 'BossFlameBullet';
      this._flamethrowerBulletPrototype.lifeSpan = 4;
      this._flamethrowerBulletPrototype.damagePoints = GlobalSettings.bossFlamethrowerBulletDamage;
    }
    return this._flamethrowerBulletPrototype!;
  }

  private getRocketPrototype(param1: World): Rocket {
    let _loc3_: Box2D.Dynamics.b2FilterData | null = null;
    let _loc4_: Explosion | null = null;
    let _loc2_ = false;
    if (this._rocketPrototype) {
      _loc2_ = true;
      if (this._rocketPrototype.world != param1) {
        _loc2_ = false;
      }
    }
    if (!_loc2_) {
      _loc3_ = new b2FilterData();
      _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
      _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
      _loc4_ = new Explosion(param1, null, 3, 100, null);
      this._rocketPrototype = new Rocket(param1, null, null, true, false, null, _loc3_, _loc4_);
      this._rocketPrototype.symbolID = 'BossRocket';
      this._rocketPrototype.lifeSpan = 10;
      this._rocketPrototype.damagePoints = GlobalSettings.bossBazookaRocketDamage;
    }
    return this._rocketPrototype!;
  }

  addWeapon(param1: b2Body, param2: number): b2Fixture | null {
    param2 = int(param2);
    let _loc3_: Point[] | null = null;
    let _loc4_: b2FixtureDef | null = null;
    let _loc5_: b2Fixture | null = null;
    let _loc6_ = NaN;
    switch (param2) {
      case BossWeapons.SAW:
        _loc6_ = 2.2;
        _loc4_ = new CircleDefinition(new Point(0, 65 / 30), _loc6_, Materials.INSANESAW_BLADE);
        break;
      case BossWeapons.BAZOOKA:
        _loc3_ = [];
        _loc3_.push(new Point(-0.2, 0));
        _loc3_.push(new Point(0.2, 0));
        _loc3_.push(new Point(0.2, 1));
        _loc3_.push(new Point(-0.2, 1));
        _loc4_ = new PolygonDefinition(_loc3_, Materials.BOSS);
    }
    if (_loc4_) {
      _loc4_.userData = param2;
      _loc5_ = param1.CreateFixture(_loc4_);
    }
    return _loc5_;
  }

  removeWeapon(param1: b2Body, param2: b2Fixture): void {
    param1.DestroyFixture(param2);
  }

  private getShoulderSaw(param1: b2Body, param2: Point, param3: Point): BossShoulderSaw {
    const _loc4_: Oscillation = new Pulse(0, 1, 60, 70, 130, 140);
    const _loc5_ = new PointOscillator(param2, param3, _loc4_);
    const _loc6_: b2FixtureDef = new CircleDefinition(param2, 1.35, Materials.INSANESAW_BLADE);
    const _loc7_ = param1.CreateFixture(_loc6_);
    return new BossShoulderSaw(_loc7_, GlobalSettings.bossSawDamageDamage, _loc5_);
  }

  private getBodyFixtureDef(): b2FixtureDef {
    const _loc1_: Point[] = [];
    _loc1_.push(new Point(-5.2, 1));
    _loc1_.push(new Point(-2.6666, -1.6666));
    _loc1_.push(new Point(2.6666, -1.6666));
    _loc1_.push(new Point(5.2, 1));
    _loc1_.push(new Point(5, 2.1));
    _loc1_.push(new Point(-5, 2.1));
    const _loc2_ = new PolygonDefinition(_loc1_, Materials.BOSS);
    _loc2_.userData = 'body';
    return _loc2_;
  }

  private getCockpitFixtureDef(): b2FixtureDef {
    const _loc1_: Point[] = [];
    _loc1_.push(new Point(1, -3.3333));
    _loc1_.push(new Point(1, -1.6666));
    _loc1_.push(new Point(-1, -1.6666));
    _loc1_.push(new Point(-1, -3.3333));
    _loc1_.push(new Point(0, -5));
    const _loc2_ = new PolygonDefinition(_loc1_, Materials.BOSS);
    _loc2_.userData = 'cockpit';
    return _loc2_;
  }

  private getHatchFixtureDef(): b2FixtureDef {
    const _loc1_ = new CircleDefinition(new Point(0, 1), 3, Materials.BOSS);
    _loc1_.userData = 'hatch';
    return _loc1_;
  }

  private populateVertexList(): void {
    const _loc1_ = new Map<string, Point[]>();
    _loc1_.set('BossDebrisBodyLeft1', []);
    _loc1_.get('BossDebrisBodyLeft1')!.push(new Point(-2.9, -1.67));
    _loc1_.get('BossDebrisBodyLeft1')!.push(new Point(-1.03, 2.2));
    _loc1_.get('BossDebrisBodyLeft1')!.push(new Point(-4.8, 1.3));
    _loc1_.set('BossDebrisBodyLeft2', []);
    _loc1_.get('BossDebrisBodyLeft2')!.push(new Point(-2.7, -1.5));
    _loc1_.get('BossDebrisBodyLeft2')!.push(new Point(-0.3, -1.57));
    _loc1_.get('BossDebrisBodyLeft2')!.push(new Point(-0.63, 2.03));
    _loc1_.set('BossDebrisBodyRight1', []);
    _loc1_.get('BossDebrisBodyRight1')!.push(new Point(-0.63, -1.8));
    _loc1_.get('BossDebrisBodyRight1')!.push(new Point(2.53, -0.8));
    _loc1_.get('BossDebrisBodyRight1')!.push(new Point(-0.13, 2.37));
    _loc1_.set('BossDebrisBodyRight2', []);
    _loc1_.get('BossDebrisBodyRight2')!.push(new Point(2.37, -1.47));
    _loc1_.get('BossDebrisBodyRight2')!.push(new Point(4.77, 1.17));
    _loc1_.get('BossDebrisBodyRight2')!.push(new Point(0.63, 2.13));
    _loc1_.set('BossDebrisCockpit', []);
    _loc1_.get('BossDebrisCockpit')!.push(new Point(1.08, -0.85));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(1.18, 0.75));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(0.12, 1.25));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(-0.92, 1.15));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(-1.15, 0.68));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(-1.18, -0.55));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(-0.78, -1.45));
    _loc1_.get('BossDebrisCockpit')!.push(new Point(0.18, -1.58));
    _loc1_.set('BossDebrisPropellerLeft', []);
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(0.98, -0.62));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(1.95, -0.08));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(2.08, 0.65));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(1.18, 1.61));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(-0.68, 1.32));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(-1.52, 0.52));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(-1.35, -0.35));
    _loc1_.get('BossDebrisPropellerLeft')!.push(new Point(0.38, -0.98));
    _loc1_.set('BossDebrisPropellerRight', []);
    _loc1_.get('BossDebrisPropellerRight')!.push(new Point(-2.02, 0.62));
    _loc1_.get('BossDebrisPropellerRight')!.push(new Point(-0.28, -0.95));
    _loc1_.get('BossDebrisPropellerRight')!.push(new Point(1.28, -0.52));
    _loc1_.get('BossDebrisPropellerRight')!.push(new Point(1.65, 0.35));
    _loc1_.get('BossDebrisPropellerRight')!.push(new Point(0.98, 1.25));
    _loc1_.get('BossDebrisPropellerRight')!.push(new Point(-1.02, 1.65));
    this._debrisVertices = _loc1_;
  }

  getHatchFixture(param1: b2Body): b2Fixture {
    return param1.GetFixtureList();
  }
}
