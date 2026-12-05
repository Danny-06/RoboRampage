// com.miniclip.scrapattack.actors.junk.JunkBuilder
//
// The two Dictionaries, keyed by name, are Maps. getType looks a name up as the Dictionary does, by its String
// value: a type the builder does not know gives null.
import { Point } from '../../../../../../flash/geom/Point';
import Box2D from '../../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../../box2dgame/actors/Actor';
import { PolygonDefinition } from '../../../box2dgame/types/PolygonDefinition';
import type { World } from '../../../box2dgame/World';
import { Materials } from '../../utils/Materials';
import { ActorBuilder } from '../ActorBuilder';
import { Debris } from '../Debris';
import type { JunkRobot } from './JunkRobot';
import { JunkType } from './JunkType';

const { b2Body, b2BodyDef } = Box2D.Dynamics;

type b2FixtureDef = Box2D.Dynamics.b2FixtureDef;

export class JunkBuilder extends ActorBuilder {
  private _types!: Map<string, JunkType>;

  private _shapes!: Map<string, Point[]>;

  constructor(param1: World, param2 = 1) {
    super(param1, param2);
    this.populateDictionary();
  }

  private populateDictionary(): void {
    let _loc1_: Point[];
    this._types = new Map();
    this._shapes = new Map();
    this._shapes.set('junkMonkey', []);
    this._shapes.get('junkMonkey')!.push(new Point(-0.37, -1.27));
    this._shapes.get('junkMonkey')!.push(new Point(1.67, 0.6));
    this._shapes.get('junkMonkey')!.push(new Point(-0.23, 1.17));
    this._shapes.get('junkMonkey')!.push(new Point(-2.53, 0.6));
    this._shapes.set('junkMonkeyLeft', []);
    this._shapes.get('junkMonkeyLeft')!.push(new Point(-0.37, -1.27));
    this._shapes.get('junkMonkeyLeft')!.push(new Point(0.2, 0.13));
    this._shapes.get('junkMonkeyLeft')!.push(new Point(-0.67, 1.03));
    this._shapes.get('junkMonkeyLeft')!.push(new Point(-2.53, 0.6));
    this._shapes.set('junkMonkeyRight', []);
    this._shapes.get('junkMonkeyRight')!.push(new Point(0.46, -1));
    this._shapes.get('junkMonkeyRight')!.push(new Point(1.73, 0.6));
    this._shapes.get('junkMonkeyRight')!.push(new Point(0.07, 1.17));
    this._shapes.get('junkMonkeyRight')!.push(new Point(-0.33, 0.43));
    _loc1_ = [];
    _loc1_.push(new Point(-0.3, -1.17));
    _loc1_.push(new Point(2.37, -0.33));
    _loc1_.push(new Point(2.5, 1.4));
    _loc1_.push(new Point(-2.07, 2));
    _loc1_.push(new Point(-3.43, -0.37));
    this._shapes.set('junkMonsterTruck', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-3.43, -0.43));
    _loc1_.push(new Point(-1.8, 0));
    _loc1_.push(new Point(-1.06, 1.93));
    _loc1_.push(new Point(-2.57, 2.47));
    this._shapes.set('junkMonsterTruckLeft1', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-1.07, -1.17));
    _loc1_.push(new Point(-0.03, 0.5));
    _loc1_.push(new Point(-2.33, -0.23));
    this._shapes.set('junkMonsterTruckLeft2', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.53, -1.03));
    _loc1_.push(new Point(1.57, -0.17));
    _loc1_.push(new Point(-0.23, 1.23));
    this._shapes.set('junkMonsterTruckRight1', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(1.33, -0.6));
    _loc1_.push(new Point(3.37, -0.33));
    _loc1_.push(new Point(1.93, 1.47));
    _loc1_.push(new Point(0.47, 0.97));
    this._shapes.set('junkMonsterTruckRight2', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(1.6, 0.47));
    _loc1_.push(new Point(3.23, 1.13));
    _loc1_.push(new Point(2.77, 2.4));
    _loc1_.push(new Point(1.2, 2.07));
    this._shapes.set('junkMonsterTruckWheel', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-1.73, -1.17));
    _loc1_.push(new Point(2.27, 0.2));
    _loc1_.push(new Point(1.67, 1.57));
    _loc1_.push(new Point(-2.6, 1.43));
    this._shapes.set('junkAgeOfSpeed', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-1.7, -1.23));
    _loc1_.push(new Point(-0.1, -0.8));
    _loc1_.push(new Point(0.17, 1.07));
    _loc1_.push(new Point(-2.63, 0.6));
    this._shapes.set('junkAgeOfSpeedLeft', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.07, -0.87));
    _loc1_.push(new Point(2.37, 0.63));
    _loc1_.push(new Point(1.37, 1.67));
    _loc1_.push(new Point(-0.87, 0.4));
    this._shapes.set('junkAgeOfSpeedRight', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.6, -1.53));
    _loc1_.push(new Point(1.17, 0.13));
    _loc1_.push(new Point(-2.47, -0.33));
    this._shapes.set('junkJetSki', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-1.6, -0.63));
    _loc1_.push(new Point(-0.07, -0.53));
    _loc1_.push(new Point(0.03, 0.4));
    _loc1_.push(new Point(-2.47, -0.03));
    this._shapes.set('junkJetSkiLeft', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.6, -0.53));
    _loc1_.push(new Point(1.17, 0.13));
    _loc1_.push(new Point(-0.03, 0.2));
    this._shapes.set('junkJetSkiRight', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.06, -0.1));
    _loc1_.push(new Point(1.8, -0.03));
    _loc1_.push(new Point(1.73, 0.97));
    _loc1_.push(new Point(-0.67, 1.13));
    this._shapes.set('junkMotocross', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(0.06, -0.17));
    _loc1_.push(new Point(-0.73, 1.53));
    _loc1_.push(new Point(-1.13, 0.97));
    this._shapes.set('junkMotocrossLeft', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(0.03, 0.03));
    _loc1_.push(new Point(1.8, -0.03));
    _loc1_.push(new Point(1.93, 1.23));
    _loc1_.push(new Point(0.33, 0.93));
    this._shapes.set('junkMotocrossRight', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-1.8, -2.7));
    _loc1_.push(new Point(4.63, -1.1));
    _loc1_.push(new Point(1.53, 1.97));
    _loc1_.push(new Point(-2.8, -0.43));
    this._shapes.set('airShow', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-2.97, -0.47));
    _loc1_.push(new Point(-1, -0.97));
    _loc1_.push(new Point(-0.87, 0.43));
    this._shapes.set('airShowBody1', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.07, -1.37));
    _loc1_.push(new Point(1.03, -0.07));
    _loc1_.push(new Point(-1.27, 0.23));
    this._shapes.set('airShowBody2', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(0.8, -1.2));
    _loc1_.push(new Point(3, -0.93));
    _loc1_.push(new Point(1.1, 0));
    this._shapes.set('airShowBody3', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(2.33, -0.83));
    _loc1_.push(new Point(4.53, -2.4));
    _loc1_.push(new Point(4.23, -0.17));
    this._shapes.set('airShowTail', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-0.13, 0));
    _loc1_.push(new Point(1.33, -0.3));
    _loc1_.push(new Point(1.87, 1.07));
    _loc1_.push(new Point(0.8, 1.27));
    this._shapes.set('airShowWingBottom1', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(0.73, 1.23));
    _loc1_.push(new Point(1.87, 1.03));
    _loc1_.push(new Point(2.23, 2.5));
    _loc1_.push(new Point(1.6, 2.6));
    this._shapes.set('airShowWingBottom2', _loc1_);
    _loc1_ = [];
    _loc1_.push(new Point(-2.7, -3.1));
    _loc1_.push(new Point(-1.8, -3.13));
    _loc1_.push(new Point(-0.06, -1.3));
    _loc1_.push(new Point(-0.63, -0.6));
    this._shapes.set('airShowWingTop', _loc1_);
    this.addJunkType(new JunkType('junkMonkey', ['junkMonkeyLeft', 'junkMonkeyRight']));
    this.addJunkType(
      new JunkType('junkMonsterTruck', [
        'junkMonsterTruckLeft1',
        'junkMonsterTruckLeft2',
        'junkMonsterTruckRight1',
        'junkMonsterTruckRight2',
        'junkMonsterTruckWheel',
      ]),
    );
    this.addJunkType(new JunkType('junkAgeOfSpeed', ['junkAgeOfSpeedLeft', 'junkAgeOfSpeedRight']));
    this.addJunkType(new JunkType('junkJetSki', ['junkJetSkiLeft', 'junkJetSkiRight']));
    this.addJunkType(new JunkType('junkMotocross', ['junkMotocrossLeft', 'junkMotocrossRight']));
    this.addJunkType(
      new JunkType('airShow', [
        'airShowBody1',
        'airShowBody2',
        'airShowBody3',
        'airShowTail',
        'airShowWingBottom1',
        'airShowWingBottom2',
        'airShowWingTop',
      ]),
    );
  }

  private addJunkType(param1: JunkType): void {
    this._types.set(param1.body, param1);
  }

  getDebris(param1: JunkRobot, param2: string[]): Actor[] {
    let _loc6_: string;
    let _loc7_: b2FixtureDef[];
    let _loc8_: Point;
    let _loc9_ = NaN;
    let _loc10_: Point;
    let _loc11_ = NaN;
    let _loc12_ = NaN;
    let _loc13_: Debris;
    const _loc3_: Actor[] = [];
    const _loc4_ = param2.length;
    let _loc5_ = 0;
    while (_loc5_ < _loc4_) {
      _loc6_ = param2[_loc5_];
      _loc7_ = [];
      _loc7_.push(this.getFixtureDef(this._shapes.get(_loc6_)!));
      _loc8_ = param1.position.clone();
      _loc9_ = Math.random() * 2 - 1;
      _loc10_ = new Point(_loc9_, -3);
      _loc11_ = param1.angularVelocity;
      _loc12_ = 10;
      _loc13_ = new Debris(_loc6_, this._world!, param1.terrain!, _loc7_, _loc8_, _loc10_, _loc11_, _loc12_);
      _loc13_.setAngle(param1.angle);
      _loc3_.push(_loc13_);
      _loc5_++;
    }
    return _loc3_;
  }

  getBody(param1: string): Box2D.Dynamics.b2Body {
    const _loc2_ = this._shapes.get(param1)!;
    const _loc3_ = new b2BodyDef();
    _loc3_.type = b2Body.b2_dynamicBody;
    _loc3_.fixedRotation = false;
    _loc3_.allowSleep = false;
    _loc3_.linearDamping = 0.5;
    _loc3_.angularVelocity = Math.random() * 4 - 2;
    const _loc4_ = this._world!.world!.CreateBody(_loc3_);
    _loc4_.CreateFixture(this.getFixtureDef(_loc2_));
    return _loc4_;
  }

  private getFixtureDef(param1: Point[]): b2FixtureDef {
    return new PolygonDefinition(param1, Materials.JUNK);
  }

  getType(param1: string | null): JunkType | null {
    return this._types.get(String(param1)) ?? null;
  }
}
