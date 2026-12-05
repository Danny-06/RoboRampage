// com.miniclip.terraingame.actors.TerrainActor
//
// BaseActor's constructor calls createBodies, which this class overrides and which reads _terrainSurface,
// _material, offsetH and _body: every field is set in preSuper (trap 20).
import { isA, preSuper, uint } from '../../../../../flash/as3';
import { Event } from '../../../../../flash/events/Event';
import { Point } from '../../../../../flash/geom/Point';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import type { Actor } from '../../box2dgame/actors/Actor';
import { BaseActor } from '../../box2dgame/actors/BaseActor';
import { GameEvent } from '../../box2dgame/events/GameEvent';
import type { ContactNotification } from '../../box2dgame/types/ContactNotification';
import { Material } from '../../box2dgame/types/Material';
import { PolygonDefinition } from '../../box2dgame/types/PolygonDefinition';
import type { World } from '../../box2dgame/World';
import { Bullet } from '../../scrapattack/gadgets/Bullet';
import { ScrapAttackAudio } from '../../scrapattack/sound/ScrapAttackAudio';
import { CategoryBits } from '../../scrapattack/utils/CategoryBits';
import { TerrainSurface } from '../types/TerrainSurface';
import { Box2DTerrainBlender } from '../utils/terrainblender/Box2DTerrainBlender';
import { TerrainAwareActor } from './TerrainAwareActor';

const { b2BodyDef, b2FilterData } = Box2D.Dynamics;

export class TerrainActor extends BaseActor {
  static readonly ELEVATION_ROBOCITY = 2000;

  static readonly ELEVATION_STRATOSPHERE = 5000;

  static readonly ELEVATION_SPACE = 8000;

  private _terrainSurface!: TerrainSurface;

  private _protectedActor!: Actor | null;

  private _material!: Material;

  private _body!: Box2D.Dynamics.b2Body | null;

  offsetH!: number;

  private _filterData!: Box2D.Dynamics.b2FilterData | null;

  private _cachedHighestElevation!: number;

  constructor(param1: World | null, param2 = 10, param3 = 0.5, param4: Material | null = null) {
    const surface = new TerrainSurface(param2, param3, 0.2);
    surface.addNode(0, 0);
    surface.addNode(param2, 0);
    if (!param4) {
      param4 = new Material();
    }
    const material = param4;
    preSuper(new.target, (self) => {
      self._protectedActor = null;
      self._body = null;
      self.offsetH = 0;
      self._filterData = null;
      self._cachedHighestElevation = NaN;
      self._terrainSurface = surface;
      self._material = material;
    });
    const _loc5_ = new b2FilterData();
    _loc5_.categoryBits = CategoryBits.TERRAIN;
    super(param1, _loc5_);
    this._health = 0;
    this._cachedHighestElevation = 0;
  }

  protectActor(param1: Actor | null): void {
    this._protectedActor = param1;
  }

  protected override createBodies(param1: Box2D.Dynamics.b2FilterData): void {
    this._filterData = param1;
    let _loc2_ = new Point(0, 0);
    if (this._body) {
      _loc2_ = this.b2Vect2Point(this._body.GetPosition());
    }
    this.clearBodies();
    const _loc3_ = new b2BodyDef();
    _loc3_.position.Set(_loc2_.x, _loc2_.y);
    this._body = this._world.world!.CreateBody(_loc3_);
    this.addBody(this._body);
    this.createFixtures();
  }

  private createFixtures(): void {
    if (!this._body) {
      return;
    }
    const _loc1_ = this.getConvexPolygons();
    const _loc2_ = uint(_loc1_.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      this._body.CreateFixture(_loc1_[_loc3_]);
      _loc3_++;
    }
  }

  getConvexPolygons(): PolygonDefinition[] {
    let _loc4_ = NaN;
    let _loc5_ = NaN;
    let _loc6_ = NaN;
    let _loc7_ = NaN;
    let _loc8_: Point[] | null = null;
    let _loc9_: PolygonDefinition | null = null;
    let _loc10_ = 0;
    let _loc11_ = 0;
    const _loc1_: PolygonDefinition[] = [];
    if (this._terrainSurface) {
      // As the original: worked out (it updates the lowest point) and not used.
      void (this._terrainSurface.lowestElevation + 1);
      const nodes = this._terrainSurface.surfaceNodes;
      _loc10_ = uint(nodes.length);
      _loc11_ = 0;
      while (_loc11_ < _loc10_ - 1) {
        _loc4_ = (_loc11_ + 0) * this._terrainSurface.gridH;
        _loc5_ = (_loc11_ + 1) * this._terrainSurface.gridH;
        _loc6_ = nodes[_loc11_];
        _loc7_ = nodes[_loc11_ + 1];
        _loc8_ = [
          new Point(_loc4_ + this.offsetH, _loc6_),
          new Point(_loc5_ + this.offsetH, _loc7_),
          new Point(_loc5_ + this.offsetH, _loc7_ + 5),
          new Point(_loc4_ + this.offsetH, _loc6_ + 5),
        ];
        _loc9_ = new PolygonDefinition(_loc8_, this._material);
        _loc9_.filter = this._filterData!;
        _loc1_.push(_loc9_);
        _loc11_++;
      }
      if (nodes.length > 0) {
        _loc4_ = -10 * this._terrainSurface.gridH;
        _loc5_ = 0;
        _loc6_ = _loc7_ = nodes[_loc5_];
        _loc8_ = [
          new Point(_loc4_ + this.offsetH, _loc6_),
          new Point(_loc5_ + this.offsetH, _loc7_),
          new Point(_loc5_ + this.offsetH, _loc7_ + 5),
          new Point(_loc4_ + this.offsetH, _loc6_ + 5),
        ];
        _loc9_ = new PolygonDefinition(_loc8_, this._material);
        _loc9_.filter = this._filterData!;
        _loc1_.push(_loc9_);
        _loc4_ = (nodes.length - 1) * this._terrainSurface.gridH;
        _loc5_ = _loc4_ + 10 * this._terrainSurface.gridH;
        _loc6_ = _loc7_ = nodes[nodes.length - 1];
        _loc8_ = [
          new Point(_loc4_ + this.offsetH, _loc6_),
          new Point(_loc5_ + this.offsetH, _loc7_),
          new Point(_loc5_ + this.offsetH, _loc7_ + 5),
          new Point(_loc4_ + this.offsetH, _loc6_ + 5),
        ];
        _loc9_ = new PolygonDefinition(_loc8_, this._material);
        _loc9_.filter = this._filterData!;
        _loc1_.push(_loc9_);
      }
    }
    return _loc1_;
  }

  protected override onCollision(param1: ContactNotification): void {
    super.onCollision(param1);
    if (isA(param1.actorB, TerrainAwareActor)) {
      this.detectTunneling(param1.actorB as unknown as TerrainAwareActor);
    } else if (param1.actorB instanceof Bullet) {
      this._world.requestSoundEffect(ScrapAttackAudio.BULLET_RICOCHET);
    }
  }

  private detectTunneling(param1: TerrainAwareActor): void {
    const _loc2_ = this._terrainSurface.getElevationAt(param1.position.x) + this.position.y;
    if (_loc2_ < param1.position.y - 0.5) {
      param1.preventTerrainTunneling(_loc2_ - param1.position.y);
    }
  }

  mergeFixtures(param1: Box2D.Dynamics.b2Fixture[]): boolean {
    const _loc2_ = new Box2DTerrainBlender(this.surface, this.position.add(new Point(this.offsetH, 0)));
    _loc2_.protect(this._protectedActor);
    const _loc3_ = _loc2_.blend(param1);
    if (_loc3_) {
      this.updateShapes();
    }
    return _loc3_;
  }

  updateShapes(): void {
    if (this._bodies.length == 0) {
      return;
    }
    this.clearFixtures(this._body!);
    this.createFixtures();
    const _loc1_ = this._terrainSurface.highestElevation;
    this._cachedHighestElevation = _loc1_;
    this.dispatchEvent(new GameEvent(Event.CHANGE));
  }

  get highestElevation(): number {
    return this._cachedHighestElevation;
  }

  get surface(): TerrainSurface {
    return this._terrainSurface;
  }
}
