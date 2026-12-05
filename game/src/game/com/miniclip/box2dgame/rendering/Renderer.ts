// com.miniclip.box2dgame.rendering.Renderer
//
// handleAddedActor and handleRemovedActor are overridden (ScrapAttackRenderer, NullRenderer), so they stay
// methods and the listeners are arrow fields that call them (docs/port-conventions.md, "Functions and casts").
import { uint } from '../../../../../flash/as3';
import { Sprite } from '../../../../../flash/display/Sprite';
import { Event } from '../../../../../flash/events/Event';
import type { Actor } from '../actors/Actor';
import type { GameEvent } from '../events/GameEvent';
import type { World } from '../World';
import { ActorSpriteCtrl } from './ActorSpriteCtrl';
import type { ParallaxPanelController } from './ParallaxPanelController';
import type { RendererCamera } from './RendererCamera';

export class Renderer extends Sprite {
  protected _world: World;

  /** Never set here: ScrapAttackRenderer sets it (no initialiser, so a value set before super(...) stays). */
  protected _camera!: RendererCamera;

  /** The original's Dictionary(true) keyed by actor; iterated in insertion order here (trap 5). */
  protected _controllers: Map<Actor, ActorSpriteCtrl>;

  protected _compo: Sprite;

  protected _background: Sprite;

  protected _overlay: Sprite;

  private _parallaxControllers: ParallaxPanelController[] = [];

  private onAddedActor = (param1: GameEvent): void => this.handleAddedActor(param1);

  private onRemovedActor = (param1: GameEvent): void => this.handleRemovedActor(param1);

  constructor(param1: World | null, param2: RendererCamera) {
    super();
    this._background = this.addLayer();
    this._compo = this.addLayer();
    this._overlay = this.addLayer();
    this._controllers = new Map();
    // As the original: param2 is not stored here.
    void param2;
    if (!param1) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
      throw '[Renderer] You must provide a non null World reference.';
    }
    this._world = param1;
    this._world.addEventListener(Event.ADDED, this.onAddedActor, false, 0, true);
    this._world.addEventListener(Event.REMOVED, this.onRemovedActor, false, 0, true);
  }

  destroy(): void {
    this.clearControllers();
  }

  init(): void {
    this.clearControllers();
    this.initControllers();
  }

  addLayer(): Sprite {
    const _loc1_ = new Sprite();
    _loc1_.mouseEnabled = false;
    _loc1_.mouseChildren = false;
    this.addChild(_loc1_);
    return _loc1_;
  }

  update(): void {
    let _loc2_ = 0;
    let _loc3_ = 0;
    let _loc4_: ParallaxPanelController;
    this._camera.update();
    for (const _loc1_ of [...this._controllers.values()]) {
      _loc1_.update();
    }
    _loc2_ = uint(this._parallaxControllers.length);
    _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = this._parallaxControllers[_loc3_];
      _loc4_.update();
      _loc3_++;
    }
    this.adjustToCamera();
  }

  addParallaxPanel(param1: ParallaxPanelController): void {
    param1.camera = this._camera;
    this._parallaxControllers.push(param1);
  }

  removeParallaxPanel(_param1: ParallaxPanelController): void {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
    throw 'not implemented!';
  }

  private clearControllers(): void {
    for (const _loc1_ of [...this._controllers.values()]) {
      if (_loc1_) {
        _loc1_.destroy();
      }
    }
    this._controllers = new Map();
    for (const _loc2_ of this._parallaxControllers) {
      if (_loc2_) {
        _loc2_.destroy();
      }
    }
    this._parallaxControllers = [];
  }

  protected adjustToCamera(): void {
    this.x = -this._camera.position.x;
    this.y = -this._camera.position.y;
    this.scaleX = this.scaleY = this._camera.zoom;
  }

  protected getSpriteController(param1: Actor): ActorSpriteCtrl | null {
    return new ActorSpriteCtrl(this, this.compo, this.scale, param1);
  }

  protected initControllers(): void {
    let _loc4_: Actor;
    const _loc1_ = this._world.actors!;
    const _loc2_ = uint(_loc1_.length);
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = _loc1_[_loc3_];
      this.addController(_loc4_);
      _loc3_++;
    }
  }

  protected addController(param1: Actor): void {
    const _loc2_ = this.getSpriteController(param1);
    if (_loc2_) {
      this._controllers.set(param1, _loc2_);
    }
  }

  protected removeController(param1: Actor): void {
    const _loc2_ = this._controllers.get(param1);
    if (_loc2_) {
      _loc2_.destroy();
      this._controllers.delete(param1);
    }
  }

  protected handleAddedActor(param1: GameEvent): void {
    this.addController(param1.data as Actor);
  }

  protected handleRemovedActor(param1: GameEvent): void {
    this.removeController(param1.data as Actor);
  }

  get scale(): number {
    return this._camera.renderScale;
  }

  get compo(): Sprite {
    return this._compo;
  }

  get background(): Sprite {
    return this._background;
  }

  get overlay(): Sprite {
    return this._overlay;
  }
}
