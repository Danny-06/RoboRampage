// com.miniclip.box2dgame.World
import { uint } from '../../../../flash/as3';
import { Event } from '../../../../flash/events/Event';
import { EventDispatcher } from '../../../../flash/events/EventDispatcher';
import Box2D from '../../../../vendor/box2dweb/box2d.js';
import type { Actor } from './actors/Actor';
import { BaseActor } from './actors/BaseActor';
import { GameEvent } from './events/GameEvent';
import type { GameMessage } from './events/GameMessage';
import { SoundMessage } from './events/SoundMessage';
import { WorldContactListener } from './WorldContactListener';
import { WorldStepDetails } from './WorldStepDetails';

const { b2Vec2 } = Box2D.Common.Math;
const { b2World } = Box2D.Dynamics;

export class World extends EventDispatcher {
  private _world: Box2D.Dynamics.b2World | null = null;

  private _actors: Actor[] | null = null;

  private _addQueue: Actor[] | null = null;

  private _removeQueue: Actor[] | null = null;

  private _destroyQueue: Actor[] | null = null;

  private _damageQueue: { actor: Actor; damage: number }[] | null = null;

  private _contactListener: WorldContactListener | null = null;

  private _terminalSpeed: number = NaN;

  private _stepDetails: WorldStepDetails | null = null;

  constructor(
    param1: Box2D.Dynamics.b2World | null = null,
    param2: WorldContactListener | null = null,
    param3: WorldStepDetails | null = null,
  ) {
    super();
    if (!param1) {
      param1 = new b2World(new b2Vec2(0, 10), true);
    }
    if (!param3) {
      param3 = new WorldStepDetails();
    }
    if (!param2) {
      param2 = new WorldContactListener();
    }
    this._stepDetails = param3;
    this._actors = [];
    this._addQueue = [];
    this._removeQueue = [];
    this._destroyQueue = [];
    this._damageQueue = [];
    this._world = param1;
    this._contactListener = param2;
    this._world.SetContactListener(this._contactListener);
  }

  destroy(): void {
    let _loc3_: Actor;
    const _loc1_ = uint(this._actors!.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._actors![_loc2_];
      this._destroyActor(_loc3_);
      _loc2_++;
    }
    this._actors = null;
    this._world = null;
  }

  step(): void {
    this.stepActors();
    if (this._world) {
      this.processQueues();
    }
    if (this._world) {
      this._world.Step(
        this._stepDetails!.dt,
        this._stepDetails!.velocityIterations,
        this._stepDetails!.positionIterations,
      );
      this._world.ClearForces();
      this._contactListener!.step();
      this.processDamageQueue();
    }
  }

  addActor(param1: Actor): Actor {
    if (this._addQueue!.indexOf(param1) == -1) {
      this._addQueue!.push(param1);
    }
    return param1;
  }

  removeActor(param1: Actor): Actor {
    param1.active = false;
    if (this._removeQueue!.indexOf(param1) == -1) {
      this._removeQueue!.push(param1);
    }
    return param1;
  }

  destroyActor(param1: Actor): void {
    this.removeActor(param1);
    if (this._destroyQueue!.indexOf(param1) == -1) {
      this._destroyQueue!.push(param1);
    }
  }

  damageActor(param1: Actor, param2: number): void {
    this._damageQueue!.push({
      actor: param1,
      damage: param2,
    });
  }

  giveAward(param1: number): void {
    this.dispatchEvent(new GameEvent(GameEvent.AWARD_REQUEST, uint(param1)));
  }

  private traceQueues(): void {
    // The original's trace statements were compiled out; only the loops remain.
    let _loc1_ = 0;
    while (_loc1_ < this._actors!.length) {
      _loc1_++;
    }
    _loc1_ = 0;
    while (_loc1_ < this._addQueue!.length) {
      _loc1_++;
    }
    _loc1_ = 0;
    while (_loc1_ < this._removeQueue!.length) {
      _loc1_++;
    }
    _loc1_ = 0;
    while (_loc1_ < this._destroyQueue!.length) {
      _loc1_++;
    }
  }

  requestSoundEffect(param1: string): void {
    this.requestMessage(new SoundMessage(SoundMessage.SOUND, 0, param1));
  }

  requestSoundEffectStop(param1: string): void {
    this.requestMessage(new SoundMessage(SoundMessage.SOUND_STOP, 0, param1));
  }

  requestMessage(param1: GameMessage): void {
    this.dispatchEvent(param1);
  }

  private stepActors(): void {
    let _loc3_: Actor | undefined;
    const _loc1_ = uint(this._actors!.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      // As the original: a destroy() during a step leaves _actors null, and this read throws TypeError.
      _loc3_ = this._actors![_loc2_];
      if (_loc3_) {
        if (_loc3_.active) {
          _loc3_.step(this._stepDetails!.dt);
        }
      }
      _loc2_++;
    }
  }

  private processQueues(): void {
    this.processRemoveQueue();
    this.processDestroyQueue();
    this.processAddQueue();
  }

  private processDamageQueue(): void {
    let _loc3_: Actor;
    let _loc4_ = NaN;
    const _loc1_ = uint(this._damageQueue!.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._damageQueue![_loc2_].actor;
      _loc4_ = Number(this._damageQueue![_loc2_].damage);
      _loc3_.takeDamage(_loc4_);
      _loc2_++;
    }
    this._damageQueue = [];
  }

  private processDestroyQueue(): void {
    let _loc3_: Actor;
    const _loc1_ = uint(this._destroyQueue!.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._destroyQueue![_loc2_];
      this._destroyActor(_loc3_);
      _loc2_++;
    }
    this._destroyQueue = [];
  }

  private processRemoveQueue(): void {
    let _loc3_: Actor;
    const _loc1_ = uint(this._removeQueue!.length);
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      _loc3_ = this._removeQueue![_loc2_];
      this._removeActor(_loc3_);
      this.dispatchEvent(new GameEvent(Event.REMOVED, _loc3_));
      _loc2_++;
    }
    this._removeQueue = [];
  }

  private processAddQueue(): void {
    const _loc1_ = this._addQueue!.shift();
    if (_loc1_) {
      this._addActor(_loc1_);
      this.dispatchEvent(new GameEvent(Event.ADDED, _loc1_));
    }
  }

  private _destroyActor(param1: Actor): Actor {
    if (param1 instanceof BaseActor) {
      param1.boxgame_destroy();
    }
    return param1;
  }

  private _removeActor(param1: Actor): Actor | null {
    let _loc2_ = -1;
    if (this._actors) {
      _loc2_ = this._actors.indexOf(param1);
    }
    if (param1 instanceof BaseActor) {
      param1.boxgame_removeFromWorld();
    }
    if (_loc2_ == -1) {
      _loc2_ = this._addQueue!.indexOf(param1);
      if (_loc2_ == -1) {
        return null;
      }
      this._addQueue!.splice(_loc2_, 1);
      return param1;
    }
    this._actors!.splice(_loc2_, 1);
    return param1;
  }

  private _addActor(param1: Actor): Actor {
    if (this._actors == null) {
      return param1;
    }
    this._actors.push(param1);
    if (param1 instanceof BaseActor) {
      param1.boxgame_addToWorld();
    }
    return param1;
  }

  get world(): Box2D.Dynamics.b2World | null {
    return this._world;
  }

  get actors(): Actor[] | null {
    return this._actors;
  }
}
