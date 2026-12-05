// com.miniclip.scrapattack.actors.CageActor
//
// createBodies runs during BaseActor's constructor; it calls reBuild, which reads _rectangle and blockWidth and
// sets the fixture fields. All of them are set in preSuper so nothing is undone afterwards (trap 20).
import { preSuper } from '../../../../../flash/as3';
import { Point } from '../../../../../flash/geom/Point';
import type { Rectangle } from '../../../../../flash/geom/Rectangle';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { BaseActor } from '../../box2dgame/actors/BaseActor';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import { Material } from '../../box2dgame/types/Material';
import { PolygonDefinition } from '../../box2dgame/types/PolygonDefinition';
import type { World } from '../../box2dgame/World';
import { TerrainActor } from '../../terraingame/actors/TerrainActor';
import { CategoryBits } from '../utils/CategoryBits';

const { b2BodyDef } = Box2D.Dynamics;

type b2Fixture = Box2D.Dynamics.b2Fixture;

export class CageActor extends BaseActor {
  private _leftWall!: b2Fixture | null;

  private _rightWall!: b2Fixture | null;

  private _ceiling!: b2Fixture | null;

  private _bottom!: b2Fixture | null;

  private _leftBlock!: b2Fixture | null;

  private _rightBlock!: b2Fixture | null;

  private _body!: Box2D.Dynamics.b2Body;

  private _rectangle!: Rectangle;

  blockWidth!: number;

  constructor(param1: World, param2: Rectangle) {
    preSuper(new.target, (self) => {
      self._leftWall = null;
      self._rightWall = null;
      self._ceiling = null;
      self._bottom = null;
      self._leftBlock = null;
      self._rightBlock = null;
      self.blockWidth = 4;
      self._rectangle = param2;
    });
    super(param1);
    this._health = -1;
  }

  protected override onCollision(param1: ContactNotification): void {
    if (param1.fixtureA == this._bottom) {
      if (!(param1.actorB instanceof TerrainActor)) {
        this._world.destroyActor(param1.actorB!);
      }
    }
  }

  protected override createBodies(_param1: Box2D.Dynamics.b2FilterData): void {
    const _loc2_ = new b2BodyDef();
    this._body = this._world.world!.CreateBody(_loc2_);
    this.addBody(this._body);
    this.reBuild();
  }

  reBuild(): void {
    this.clearFixtures(this._body);
    const _loc1_ = new Material(0, 0, 0);
    const _loc2_ = this.blockWidth;
    const _loc3_ = this._rectangle.clone();
    _loc3_.left -= this.blockWidth;
    _loc3_.right += this.blockWidth;
    const _loc4_ = new PolygonDefinition(
      [
        new Point(_loc3_.left - _loc2_, _loc3_.top - _loc2_),
        new Point(_loc3_.right + _loc2_, _loc3_.top - _loc2_),
        new Point(_loc3_.right + _loc2_, _loc3_.top),
        new Point(_loc3_.left - _loc2_, _loc3_.top),
      ],
      _loc1_,
    );
    _loc4_.filter.categoryBits = CategoryBits.CAGE;
    const _loc5_ = new PolygonDefinition(
      [
        new Point(_loc3_.left - _loc2_, _loc3_.top),
        new Point(_loc3_.left, _loc3_.top),
        new Point(_loc3_.left, _loc3_.bottom),
        new Point(_loc3_.left - _loc2_, _loc3_.bottom),
      ],
      _loc1_,
    );
    _loc5_.filter.categoryBits = CategoryBits.CAGE;
    const _loc6_ = new PolygonDefinition(
      [
        new Point(_loc3_.right, _loc3_.top),
        new Point(_loc3_.right + _loc2_, _loc3_.top),
        new Point(_loc3_.right + _loc2_, _loc3_.bottom),
        new Point(_loc3_.right, _loc3_.bottom),
      ],
      _loc1_,
    );
    _loc6_.filter.categoryBits = CategoryBits.CAGE;
    const _loc7_ = new PolygonDefinition(
      [
        new Point(_loc3_.left - _loc2_, _loc3_.bottom),
        new Point(_loc3_.right + _loc2_, _loc3_.bottom),
        new Point(_loc3_.right + _loc2_, _loc3_.bottom + _loc2_),
        new Point(_loc3_.left - _loc2_, _loc3_.bottom + _loc2_),
      ],
      _loc1_,
    );
    _loc7_.filter.categoryBits = CategoryBits.CAGE;
    const _loc8_ = new PolygonDefinition(
      [
        new Point(_loc3_.left, _loc3_.top),
        new Point(_loc3_.left + this.blockWidth, _loc3_.top),
        new Point(_loc3_.left + this.blockWidth, _loc3_.bottom),
        new Point(_loc3_.left, _loc3_.bottom),
      ],
      _loc1_,
    );
    _loc8_.filter.categoryBits = CategoryBits.CAGE;
    const _loc9_ = new PolygonDefinition(
      [
        new Point(_loc3_.right - this.blockWidth, _loc3_.top),
        new Point(_loc3_.right, _loc3_.top),
        new Point(_loc3_.right, _loc3_.bottom),
        new Point(_loc3_.right - this.blockWidth, _loc3_.bottom),
      ],
      _loc1_,
    );
    _loc9_.filter.categoryBits = CategoryBits.CAGE;
    _loc8_.filter.maskBits = CategoryBits.HERO + CategoryBits.HERO_AMMO;
    _loc9_.filter.maskBits = CategoryBits.HERO + CategoryBits.HERO_AMMO;
    const _loc10_ = new PolygonDefinition(
      [
        new Point(_loc3_.left, _loc3_.top),
        new Point(_loc3_.left + this.blockWidth / 2, _loc3_.top),
        new Point(_loc3_.left + this.blockWidth / 2, _loc3_.bottom),
        new Point(_loc3_.left, _loc3_.bottom),
      ],
      _loc1_,
    );
    _loc10_.filter.categoryBits = CategoryBits.CAGE;
    const _loc11_ = new PolygonDefinition(
      [
        new Point(_loc3_.right - this.blockWidth / 2, _loc3_.top),
        new Point(_loc3_.right, _loc3_.top),
        new Point(_loc3_.right, _loc3_.bottom),
        new Point(_loc3_.right - this.blockWidth / 2, _loc3_.bottom),
      ],
      _loc1_,
    );
    _loc11_.filter.categoryBits = CategoryBits.CAGE;
    _loc10_.filter.maskBits = CategoryBits.DEBRIS;
    _loc11_.filter.maskBits = CategoryBits.DEBRIS;
    this._leftWall = this._body.CreateFixture(_loc5_);
    this._rightWall = this._body.CreateFixture(_loc6_);
    this._ceiling = this._body.CreateFixture(_loc4_);
    this._bottom = this._body.CreateFixture(_loc7_);
    this._leftBlock = this._body.CreateFixture(_loc8_);
    this._rightBlock = this._body.CreateFixture(_loc9_);
    // Created and not kept, as in the original.
    this._body.CreateFixture(_loc10_);
    this._body.CreateFixture(_loc11_);
  }

  get rectangle(): Rectangle {
    return this._rectangle;
  }
}
