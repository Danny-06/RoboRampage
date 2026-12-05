// com.miniclip.scrapattack.rendering.ScrapAttackRenderer
//
// getSpriteController keeps the original's order of tests; an actor of an unknown kind falls through to the last
// branch (a plain ActorSpriteCtrl), as in the original.
// drawWindow and `_windowSprite` are never used, as in the original.
import { asClass, cast } from '../../../../../flash/as3';
import type { BitmapData } from '../../../../../flash/display/BitmapData';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Point } from '../../../../../flash/geom/Point';
import type { Rectangle } from '../../../../../flash/geom/Rectangle';
import { getDefinitionByName } from '../../../../../flash/utils/getDefinitionByName';
import type { Actor } from '../../box2dgame/actors/Actor';
import { Projectile } from '../../box2dgame/actors/Projectile';
import type { GameEvent } from '../../box2dgame/events/GameEvent';
import { ActorSpriteCtrl } from '../../box2dgame/rendering/ActorSpriteCtrl';
import { Renderer } from '../../box2dgame/rendering/Renderer';
import type { RendererCamera } from '../../box2dgame/rendering/RendererCamera';
import type { World } from '../../box2dgame/World';
import { TerrainActor } from '../../terraingame/actors/TerrainActor';
import { BonusActor } from '../actors/BonusActor';
import { BossActor } from '../actors/bosses/BossActor';
import { Debris } from '../actors/Debris';
import { Blimp } from '../actors/blimps/Blimp';
import { CrazyGun } from '../actors/crazygun/CrazyGun';
import { DroneBopperActor } from '../actors/dronebopper/DroneBopperActor';
import { Explosion } from '../actors/Explosion';
import { InsaneSaw } from '../actors/insanesaw/InsaneSaw';
import { RoboMe } from '../actors/robome/RoboMe';
import { RoboMeDefeated } from '../actors/robomedefeated/RoboMeDefeated';
import { BazookaAimCursor } from '../gadgets/BazookaAimCursor';
import { Bullet } from '../gadgets/Bullet';
import { FlamethrowerBullet } from '../gadgets/FlamethrowerBullet';
import { Rocket } from '../gadgets/Rocket';
import { TazerRay } from '../gadgets/TazerRay';
import { EffectsManager } from './EffectsManager';
import { BazookaAimCursorSprCtrl } from './spritecontrollers/BazookaAimCursorSprCtrl';
import { BlimpSpCtrl } from './spritecontrollers/BlimpSpCtrl';
import { BossSpCtrl } from './spritecontrollers/BossSpCtrl';
import { BulletSpCtrl } from './spritecontrollers/BulletSpCtrl';
import { CrazyGunSpriteCtrl } from './spritecontrollers/CrazyGunSpriteCtrl';
import { DebrisSpriteCtrl } from './spritecontrollers/DebrisSpriteCtrl';
import { DroneBopperSpCtrl } from './spritecontrollers/DroneBopperSpCtrl';
import { ExplosionSpCtrl } from './spritecontrollers/ExplosionSpCtrl';
import { FlamethrowerBulletSpCtrl } from './spritecontrollers/FlamethrowerBulletSpCtrl';
import { InsaneSawSpriteCtrl } from './spritecontrollers/InsaneSawSpriteCtrl';
import { ProjectileSpCtrl } from './spritecontrollers/ProjectileSpCtrl';
import { RoboMeDefeatedSpCtrl } from './spritecontrollers/RoboMeDefeatedSpCtrl';
import { RoboMeSpCtrl } from './spritecontrollers/RoboMeSpCtrl';
import { RocketSpCtrl } from './spritecontrollers/RocketSpCtrl';
import { TazerRaySpCtrl } from './spritecontrollers/TazerRaySpCtrl';
import { TerrainSpriteCtrl } from './spritecontrollers/TerrainSpriteCtrl';

export class ScrapAttackRenderer extends Renderer {
  private _windowSprite: Sprite | null = null;

  private _terrain: TerrainSpriteCtrl | null = null;

  private _layerFX: Sprite | null = null;

  private _layerHeroLegs: Sprite | null = null;

  private _layerTerrain: Sprite | null = null;

  private _layerEnemies: Sprite | null = null;

  private _layerBullets: Sprite | null = null;

  private _layerHeroWeapon: Sprite | null = null;

  private _playerAvatar: BitmapData | null;

  private _effectsManager: EffectsManager;

  private _bazookaAimCursor: Sprite | null = null;

  constructor(param1: World, param2: RendererCamera, param3: BitmapData | null = null) {
    super(param1, param2);
    this._camera = param2;
    this._playerAvatar = param3;
    this._effectsManager = new EffectsManager();
  }

  override destroy(): void {
    this._playerAvatar = null;
    super.destroy();
  }

  override init(): void {
    this._layerHeroLegs = cast(this._compo.addChild(new Sprite()), Sprite);
    this._layerTerrain = cast(this._compo.addChild(new Sprite()), Sprite);
    this._layerEnemies = cast(this._compo.addChild(new Sprite()), Sprite);
    this._layerBullets = cast(this._compo.addChild(new Sprite()), Sprite);
    this._layerHeroWeapon = cast(this._compo.addChild(new Sprite()), Sprite);
    this._layerFX = cast(this._compo.addChild(new Sprite()), Sprite);
    super.init();
  }

  override update(): void {
    super.update();
    this._effectsManager.update();
  }

  protected override adjustToCamera(): void {
    this.x = -this._camera.position.x;
    this.y = -this._camera.position.y;
    this.scaleX = this.scaleY = this._camera.zoom;
    if (this._bazookaAimCursor != null) {
      this._bazookaAimCursor.scaleX = this._bazookaAimCursor.scaleY = 1 / this._camera.zoom;
    }
  }

  protected override getSpriteController(param1: Actor): ActorSpriteCtrl | null {
    let _loc2_: ActorSpriteCtrl | null = null;
    if (param1 instanceof RoboMe) {
      _loc2_ = new RoboMeSpCtrl(
        this,
        this._layerHeroWeapon,
        this._layerHeroLegs,
        this.scale,
        param1,
        null,
        this._playerAvatar,
      );
    } else if (param1 instanceof RoboMeDefeated) {
      _loc2_ = new RoboMeDefeatedSpCtrl(this, this._layerHeroWeapon, this.scale, param1, null);
    } else if (param1 instanceof TerrainActor) {
      this._terrain = new TerrainSpriteCtrl(this, this._layerTerrain, this.scale, param1);
      _loc2_ = this._terrain;
    } else if (param1 instanceof Debris) {
      _loc2_ = new DebrisSpriteCtrl(this, this._layerTerrain, this.scale, param1);
    } else if (param1 instanceof InsaneSaw) {
      _loc2_ = new InsaneSawSpriteCtrl(this, this._layerEnemies, this._layerFX, this.scale, param1);
    } else if (param1 instanceof CrazyGun) {
      _loc2_ = new CrazyGunSpriteCtrl(this, this._layerEnemies, this.scale, param1);
    } else if (param1 instanceof Blimp) {
      _loc2_ = new BlimpSpCtrl(this, this._layerEnemies, this.scale, param1);
    } else if (param1 instanceof FlamethrowerBullet) {
      _loc2_ = new FlamethrowerBulletSpCtrl(this, this._layerFX, this.scale, param1);
    } else if (param1 instanceof Bullet) {
      _loc2_ = new BulletSpCtrl(this, this._layerBullets, this.scale, param1);
    } else if (param1 instanceof TazerRay) {
      _loc2_ = new TazerRaySpCtrl(this, this._layerFX, this.scale, param1);
    } else if (param1 instanceof Rocket) {
      _loc2_ = new RocketSpCtrl(this, this._layerBullets, this.scale, param1);
    } else if (param1 instanceof Projectile) {
      _loc2_ = new ProjectileSpCtrl(this, this._layerBullets, this.scale, param1);
    } else if (param1 instanceof Explosion) {
      _loc2_ = new ExplosionSpCtrl(this, this._layerFX, this.scale, param1);
    } else if (param1 instanceof BonusActor) {
      _loc2_ = new ActorSpriteCtrl(this, this._layerTerrain, this.scale, param1);
    } else if (param1 instanceof BossActor) {
      _loc2_ = new BossSpCtrl(this, this._layerEnemies, this._layerTerrain, this.scale, param1);
    } else if (param1 instanceof DroneBopperActor) {
      _loc2_ = new DroneBopperSpCtrl(this, this._layerEnemies, this.scale, param1);
    } else if (param1 instanceof BazookaAimCursor) {
      if (this._bazookaAimCursor == null) {
        const _loc3_ = asClass(getDefinitionByName('assets.BazookaAim'))!;
        this._bazookaAimCursor = cast(new _loc3_(), Sprite);
      }
      param1.target = new Point(-100, -100);
      _loc2_ = new BazookaAimCursorSprCtrl(this, this._layerFX, this.scale, param1, this._bazookaAimCursor);
    } else {
      _loc2_ = new ActorSpriteCtrl(this, this._layerFX, this.scale, param1);
    }
    return _loc2_;
  }

  protected override addController(param1: Actor): void {
    super.addController(param1);
    const _loc2_ = this._controllers.get(param1) ?? null;
    if (!_loc2_) {
      return;
    }
  }

  protected override removeController(param1: Actor): void {
    let _loc2_: DebrisSpriteCtrl | null = null;
    if (param1 instanceof Debris) {
      const c = this._controllers.get(param1);
      _loc2_ = c instanceof DebrisSpriteCtrl ? c : null;
      if (_loc2_) {
        this._terrain!.addDebris(_loc2_.getBitmap());
      }
    }
    super.removeController(param1);
  }

  protected override handleRemovedActor(param1: GameEvent): void {
    super.handleRemovedActor(param1);
  }

  private drawWindow(): void {
    const _loc1_ = this._camera.targetWindow!.clone();
    _loc1_.x *= this.scale;
    _loc1_.y *= this.scale;
    _loc1_.width *= this.scale;
    _loc1_.height *= this.scale;
    if (!this._windowSprite) {
      this._windowSprite = cast(this.addChild(new Sprite()), Sprite);
    }
    this._windowSprite!.graphics.clear();
    this._windowSprite!.graphics.lineStyle(2, 16777215, 1, true);
    this._windowSprite!.graphics.beginFill(16777215, 0.2);
    this._windowSprite!.graphics.drawRect(_loc1_.left, _loc1_.top, _loc1_.width, _loc1_.height);
    this._windowSprite!.graphics.lineStyle(1, 16777215, 0.5, true);
    this._windowSprite!.graphics.moveTo(_loc1_.left, _loc1_.top);
    this._windowSprite!.graphics.lineTo(_loc1_.right, _loc1_.bottom);
    this._windowSprite!.graphics.moveTo(_loc1_.left, _loc1_.bottom);
    this._windowSprite!.graphics.lineTo(_loc1_.right, _loc1_.top);
    this._windowSprite!.graphics.endFill();
  }

  get targetWindow(): Rectangle | null {
    return this._camera.targetWindow;
  }

  get camera(): RendererCamera {
    return this._camera;
  }

  get effectsManager(): EffectsManager {
    return this._effectsManager;
  }
}
