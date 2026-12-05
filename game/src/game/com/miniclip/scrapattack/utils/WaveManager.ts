// com.miniclip.scrapattack.utils.WaveManager
//
// addJunk reads the terrain's lowest elevation and drops the
// value, as the original does: the getter also finds the lowest point, which it reads next.
// The wave file's `details` objects are untyped: `x is Number` is a typeof test, `bonus is Object` is true for any
// value but null and undefined. `_requiredActors`, a Dictionary keyed by actor, is a Map.
// `param1.data is Actor`: BaseActor is the only class that implements Actor, so it is an instanceof test.
import { int, isA, uint } from '../../../../../flash/as3';
import { Event } from '../../../../../flash/events/Event';
import { EventDispatcher } from '../../../../../flash/events/EventDispatcher';
import { Point } from '../../../../../flash/geom/Point';
import type { Rectangle } from '../../../../../flash/geom/Rectangle';
import type { Actor } from '../../box2dgame/actors/Actor';
import { BaseActor } from '../../box2dgame/actors/BaseActor';
import { Projectile } from '../../box2dgame/actors/Projectile';
import { AssetMessage } from '../../box2dgame/events/AssetMessage';
import type { GameEvent } from '../../box2dgame/events/GameEvent';
import { SoundMessage } from '../../box2dgame/events/SoundMessage';
import { TextMessage } from '../../box2dgame/events/TextMessage';
import type { World } from '../../box2dgame/World';
import type { Wave } from '../../gameutils/waves/Wave';
import { WaveItem, type WaveDetails } from '../../gameutils/waves/WaveItem';
import type { WavePlayer } from '../../gameutils/waves/WavePlayer';
import { WavePlayerEvent } from '../../gameutils/waves/WavePlayerEvent';
import { WaveTypes } from '../../gameutils/waves/WaveTypes';
import type { TerrainActor } from '../../terraingame/actors/TerrainActor';
import { ActorIDs } from '../actors/ActorIDs';
import type { BonusActor } from '../actors/BonusActor';
import type { CageActor } from '../actors/CageActor';
import { Debris } from '../actors/Debris';
import { EnemyRobot } from '../actors/EnemyRobot';
import type { Blimp } from '../actors/blimps/Blimp';
import type { BossActor } from '../actors/bosses/BossActor';
import type { CrazyGun } from '../actors/crazygun/CrazyGun';
import type { DroneBopperActor } from '../actors/dronebopper/DroneBopperActor';
import type { InsaneSaw } from '../actors/insanesaw/InsaneSaw';
import type { JunkRobot } from '../actors/junk/JunkRobot';
import type { RoboMe } from '../actors/robome/RoboMe';
import { TazerRay } from '../gadgets/TazerRay';
import type { HUD } from '../hud/HUD';
import type { RobotFactory } from './RobotFactory';
import { NumberUtils } from './NumberUtils';
import type { WaveCreator } from './WaveCreator';
import { WaveFlags } from './WaveFlags';

type Details = Record<string, unknown>;

/** ActionScript `v is Object`: every value but null and undefined. */
const isObject = (v: unknown): boolean => v !== null && v !== undefined;

/** ActionScript coercion of an untyped value to String: null and undefined give null. */
// eslint-disable-next-line @typescript-eslint/no-base-to-string -- ActionScript String() of a JSON value
const str = (v: unknown): string | null => (v == null ? null : String(v));

export class WaveManager extends EventDispatcher {
  static readonly WAVE_START = 'wave_start';

  private _world: World | null;

  private _wavePlayer: WavePlayer | null;

  private _requiredWaveItems: WaveItem[] = [];

  private _requiredActors: Map<Actor, WaveItem> = new Map();

  private _enemyCount = 0;

  cage: CageActor | null = null;

  terrain: TerrainActor | null = null;

  heroRobot: RoboMe | null = null;

  actionZone: Rectangle | null = null;

  private _currentDifficultyLevel = 23;

  private _robotFactory: RobotFactory | null;

  private _waveCreator: WaveCreator | null;

  private _maxEnemyCount: number;

  private _gameHUD: HUD;

  constructor(
    param1: World,
    param2: HUD,
    param3: RobotFactory,
    param4: WavePlayer,
    param5: WaveCreator,
    param6: number,
  ) {
    super();
    this._world = param1;
    this._world.addEventListener(Event.REMOVED, this.handleWorldEvent, false, 0, true);
    this._waveCreator = param5;
    this._wavePlayer = param4;
    this._wavePlayer.addEventListener(WavePlayerEvent.SPAWN, this.handleSpawnEvent);
    this._robotFactory = param3;
    this._maxEnemyCount = int(param6);
    this._gameHUD = param2;
  }

  destroy(): void {
    this.pause();
    this._world!.removeEventListener(Event.REMOVED, this.handleWorldEvent);
    this._waveCreator = null;
    this._wavePlayer!.removeEventListener(WavePlayerEvent.SPAWN, this.handleSpawnEvent);
    this._wavePlayer!.removeEventListener(WavePlayerEvent.WAVE_FINISHED, this.handleWaveFinished);
    this._wavePlayer = null;
    this._world = null;
    this._robotFactory = null;
  }

  update(): void {
    if (this._enemyCount >= this._maxEnemyCount) {
      this.pause();
    } else {
      this.resume();
    }
  }

  start(): void {
    this._wavePlayer!.addEventListener(WavePlayerEvent.WAVE_FINISHED, this.handleWaveFinished);
    this._wavePlayer!.start();
    this.buildRequirementList();
    this.dispatchStartWaveEvent();
  }

  pause(): void {
    this._wavePlayer!.pause();
  }

  resume(): void {
    this._wavePlayer!.resume();
  }

  private nextWave(): void {
    if (this._wavePlayer!.currentWave == this._wavePlayer!.lastWave) {
      this.createRandomWaveSet();
    }
    this._world!.addEventListener(Event.REMOVED, this.handleWorldEvent, false, 0, true);
    this._wavePlayer!.nextWave();
    this.buildRequirementList();
    this.dispatchStartWaveEvent();
  }

  private createRandomWaveSet(): void {
    const _loc1_ = 5;
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      this._wavePlayer!.addWave(
        this._waveCreator!.createRandomWave(this._currentDifficultyLevel, new WaveFlags()),
      );
      this._currentDifficultyLevel += 1;
      _loc2_++;
    }
    this._wavePlayer!.addWave(
      this._waveCreator!.createBossWave(
        this._currentDifficultyLevel,
        '11111',
        WaveFlags.WEAPONS_BITS_ALL,
        false,
      ),
    );
    this._wavePlayer!.addWave(this._waveCreator!.createSuccessWave('Well Done!'));
  }

  private dispatchStartWaveEvent(): void {
    this.dispatchEvent(new Event(WaveManager.WAVE_START));
  }

  private buildRequirementList(): void {
    let _loc4_: WaveItem;
    this._requiredActors = new Map();
    this._enemyCount = 0;
    this._requiredWaveItems = [];
    const _loc1_ = this._wavePlayer!.currentWave!.items!;
    const _loc2_ = _loc1_.length;
    let _loc3_ = 0;
    while (_loc3_ < _loc2_) {
      _loc4_ = _loc1_[_loc3_];
      if (_loc4_.required) {
        this._requiredWaveItems.push(_loc4_);
      }
      _loc3_++;
    }
  }

  private removeRequiredActor(param1: Actor): void {
    const _loc2_ = this._requiredActors.get(param1);
    const _loc3_ = _loc2_ === undefined ? -1 : this._requiredWaveItems.indexOf(_loc2_);
    if (_loc3_ > -1) {
      this._requiredWaveItems.splice(_loc3_, 1);
      this._requiredActors.delete(param1);
      if (isA(param1, EnemyRobot)) {
        --this._enemyCount;
      }
    }
    if (this._wavePlayer) {
      if (this._requiredWaveItems.length < 1 && this._wavePlayer.currentWave!.type != WaveTypes.TIMED) {
        this.nextWave();
      }
    }
  }

  private spawnWaveItem(param1: WaveItem): void {
    let _loc2_ = 0;
    let _loc3_: Actor | null = null;
    let _loc4_ = 0;
    const details = param1.details as Details;
    switch (param1.type) {
      case WaveItem.TYPE_ACTOR:
        _loc3_ = this.createActor(param1);
        if (_loc3_) {
          if (param1.required) {
            this._requiredActors.set(_loc3_, param1);
            if (isA(_loc3_, EnemyRobot)) {
              ++this._enemyCount;
            }
          }
          this._world!.addActor(_loc3_);
        }
        break;
      case WaveItem.TYPE_TEXT:
        _loc2_ = details.duration != null ? int(Number(details.duration)) : 5;
        this._world!.requestMessage(new TextMessage(_loc2_, str(details.title), str(details.subtitle)));
        break;
      case WaveItem.TYPE_ASSET:
        _loc2_ = details.duration != null ? int(Number(details.duration)) : 5;
        this._world!.requestMessage(new AssetMessage(_loc2_, str(details.name)));
        break;
      case WaveItem.TYPE_SOUND:
        if (details.action == 'stop') {
          this._world!.requestMessage(new SoundMessage(SoundMessage.SOUND_STOP, 0, str(details.id), 0));
        } else {
          _loc4_ = details.delay ? int(Number(details.delay)) : -1;
          this._world!.requestMessage(new SoundMessage(SoundMessage.SOUND, 0, str(details.id), 0, _loc4_));
        }
    }
  }

  private createActor(param1: WaveItem): Actor | null {
    let _loc2_ = NaN;
    let _loc3_ = 0;
    let _loc4_: Actor | null = null;
    let _loc6_ = 0;
    let _loc7_: Actor | null = null;
    let _loc8_ = false;
    let _loc9_: string | null = null;
    let _loc10_: Actor | null = null;
    let _loc11_: string | null = null;
    let _loc12_ = false;
    const details = param1.details as Details;
    const _loc5_ = str(details.actor);
    if (param1.details) {
      if (isObject(details.bonus)) {
        const bonus = details.bonus as Details;
        _loc8_ = true;
        if (typeof bonus.probability === 'number') {
          if (Math.random() > bonus.probability) {
            _loc8_ = false;
          }
        }
        if (_loc8_) {
          _loc4_ = this.createActor(new WaveItem(0, str(bonus.actor), bonus.details as WaveDetails, false));
        }
      }
    }
    switch (_loc5_) {
      case ActorIDs.BOSS:
        _loc2_ = Math.random() > 0.5 ? 1 : 0;
        _loc9_ = '0001';
        _loc3_ = 1;
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (typeof details.weapons === 'string') {
            _loc9_ = details.weapons;
          }
          if (typeof details.level === 'number') {
            _loc3_ = int(details.level);
          }
        }
        _loc7_ = this.addBoss(_loc2_, _loc9_, _loc3_, _loc4_);
        break;
      case ActorIDs.INSANE_SAW:
        _loc2_ = Math.random() > 0.5 ? 1 : 0;
        _loc3_ = 1;
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (typeof details.level === 'number') {
            _loc3_ = int(details.level);
          }
        }
        _loc7_ = this.addInsaneSaw(_loc2_, _loc3_, _loc4_);
        break;
      case ActorIDs.CRAZY_GUN:
        _loc2_ = Math.random() > 0.5 ? 1 : 0;
        _loc3_ = 1;
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (typeof details.level === 'number') {
            _loc3_ = int(details.level);
          }
        }
        _loc7_ = this.addCrazyGun(_loc2_, _loc3_, _loc4_);
        break;
      case ActorIDs.BLIMP:
        _loc2_ = Math.random() > 0.5 ? 1 : 0;
        _loc3_ = 1;
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (typeof details.level === 'number') {
            _loc3_ = int(details.level);
          }
        }
        _loc7_ = this.addBlimp(_loc2_, _loc3_, _loc4_);
        break;
      case ActorIDs.DRONE_BOPPER:
        _loc2_ = Math.random() > 0.5 ? 1 : 0;
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (isObject(details.cargo)) {
            const cargo = details.cargo as Details;
            const cargoDetails = cargo.details as Details;
            _loc12_ = false;
            if (cargoDetails.required) {
              _loc12_ = Boolean(cargoDetails.required);
            }
            _loc10_ = this.createActor(new WaveItem(0, str(cargo.actor), cargoDetails, _loc12_));
          }
        }
        _loc7_ = this.addDroneBopper(_loc2_, _loc4_, _loc10_);
        break;
      case ActorIDs.JUNK:
        _loc2_ = Math.random();
        _loc11_ = str(details.type);
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
        }
        _loc7_ = this.addJunk(_loc2_, _loc11_);
        break;
      case ActorIDs.WEAPON_ENABLER:
        _loc2_ = Math.random();
        _loc6_ = int(Math.floor(Math.random() * 4));
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (typeof details.weaponID === 'number') {
            _loc6_ = int(details.weaponID);
          }
        }
        _loc7_ = this.addWeaponEnabler(_loc2_, _loc6_);
        break;
      case ActorIDs.WEAPON_UPGRADE:
        _loc2_ = Math.random();
        _loc6_ = int(Math.floor(Math.random() * 4));
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
          if (typeof details.weaponID === 'number') {
            _loc6_ = int(details.weaponID);
          }
        }
        _loc7_ = this.addWeaponUpgrade(_loc2_, _loc6_);
        break;
      case ActorIDs.HEALTH_PACK:
        _loc2_ = Math.random();
        if (param1.details) {
          if (typeof details.x === 'number') {
            _loc2_ = Number(details.x);
          }
        }
        _loc7_ = this.addHealthPack(_loc2_);
        break;
      default:
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- the original throws a String
        throw 'WaveManager::createActor - Unknown ActorID: ' + _loc5_;
    }
    return _loc7_;
  }

  private addInsaneSaw(param1: number, param2: number, param3: Actor | null = null): InsaneSaw | null {
    if (!this.terrain || !this.heroRobot) {
      return null;
    }
    const _loc4_ = new Point();
    const _loc5_ = new Point();
    this.changePositionAndVelocity(param1, _loc4_, _loc5_);
    const _loc6_ = param1 == 1 ? -1 : 1;
    const _loc7_ = this._robotFactory!.createInsaneSaw(this.terrain, _loc6_, param2, param3);
    _loc7_.target = this.heroRobot;
    _loc7_.setPosition(_loc4_);
    _loc7_.setLinearVelocity(_loc5_);
    return _loc7_;
  }

  private addCrazyGun(param1: number, param2: number, param3: Actor | null = null): CrazyGun | null {
    if (!this.terrain || !this.heroRobot) {
      return null;
    }
    const _loc4_ = new Point();
    const _loc5_ = new Point();
    this.changePositionAndVelocity(param1, _loc4_, _loc5_);
    const _loc6_ = this._robotFactory!.createCrazyGun(this.terrain, this.cage!, param2, param3);
    _loc6_.target = this.heroRobot;
    _loc6_.setPosition(_loc4_);
    _loc6_.setLinearVelocity(_loc5_);
    return _loc6_;
  }

  private changePositionAndVelocity(param1: number, param2: Point, param3: Point): void {
    const cage = this.cage!;
    const _loc4_ =
      cage.rectangle.left - cage.blockWidth + (cage.rectangle.width + cage.blockWidth * 2) * param1;
    const _loc5_ = this.terrain!.surface.getElevationAt(_loc4_);
    param2.x = _loc4_;
    param2.y = _loc5_ + this.terrain!.position.y - 2;
    if (param1 == 0 || param1 == 1) {
      param2.x = param1 == 0 ? _loc4_ + cage.blockWidth / 2 : _loc4_ - cage.blockWidth / 2;
      param2.y -= cage.blockWidth;
      param3.x = param1 == 0 ? cage.blockWidth * 0.4 : -cage.blockWidth * 0.4;
      param3.y = 0;
    }
  }

  private addBoss(
    param1: number,
    param2: string,
    param3: number,
    param4: Actor | null = null,
  ): BossActor | null {
    if (!this.terrain || !this.heroRobot) {
      return null;
    }
    const cage = this.cage!;
    const _loc5_ = int(param1 == 0 ? 1 : -1);
    param1 = cage.rectangle.left - cage.blockWidth + (cage.rectangle.width + cage.blockWidth * 2) * param1;
    const _loc6_ = uint(NumberUtils.bin2uint(param2));
    const _loc7_ = this._robotFactory!.createBoss(this.terrain, cage, _loc6_, param3, param4);
    const _loc8_ = this.terrain.position.y + this.terrain.surface.highestElevation - 20;
    _loc7_.setPosition(new Point(param1, _loc8_));
    _loc7_.target = this.heroRobot;
    _loc7_.orientation = _loc5_;
    return _loc7_;
  }

  private addBlimp(param1: number, param2: number, param3: Actor | null = null): Blimp | null {
    if (!this.terrain || !this.heroRobot) {
      return null;
    }
    const cage = this.cage!;
    const _loc4_ = param1 == 0 ? 1 : -1;
    param1 = cage.rectangle.left - cage.blockWidth + (cage.rectangle.width + cage.blockWidth * 2) * param1;
    const _loc5_ = this._robotFactory!.createBlimp(this.terrain, this.actionZone, param2, param3);
    const _loc6_ = Math.max(this.actionZone!.top + 3, cage.rectangle.top + 1);
    _loc5_.setPosition(new Point(param1, _loc6_));
    _loc5_.target = this.heroRobot;
    _loc5_.orientation = _loc4_;
    return _loc5_;
  }

  private addDroneBopper(
    param1: number,
    param2: Actor | null = null,
    param3: Actor | null = null,
  ): DroneBopperActor | null {
    if (!this.terrain || !this.heroRobot) {
      return null;
    }
    const cage = this.cage!;
    const _loc4_ = param1 == 0 ? 1 : -1;
    param1 = cage.rectangle.left - cage.blockWidth + (cage.rectangle.width + cage.blockWidth * 2) * param1;
    const _loc5_ = this._robotFactory!.createDroneBopper(this.terrain, param2, param3);
    const _loc6_ = Math.max(this.actionZone!.top + 3, cage.rectangle.top + 1);
    _loc5_.setPosition(new Point(param1, _loc6_));
    _loc5_.target = this.heroRobot;
    _loc5_.orientation = _loc4_;
    return _loc5_;
  }

  private addJunk(param1: number, param2: string | null): JunkRobot | null {
    let _loc7_ = NaN;
    if (!this.terrain) {
      return null;
    }
    const cage = this.cage!;
    const _loc3_ = Math.random();
    if (_loc3_ < 0.9) {
      void this.terrain.surface.lowestElevation;
      _loc7_ = this.terrain.surface.lowestElevationPoint!.x;
      param1 = Math.max(cage.rectangle.left, _loc7_);
      param1 = Math.min(cage.rectangle.right, param1);
    } else {
      param1 = this.heroRobot!.position.x + (Math.random() * 4 - 2);
    }
    this._gameHUD.showJunkArrow(param1);
    const _loc4_ = this._robotFactory!.createJunk(this.terrain, param2);
    const _loc5_ = cage.rectangle.top + 3;
    _loc4_.setPosition(new Point(param1, _loc5_));
    return _loc4_;
  }

  private addWeaponEnabler(param1: number, param2: number): BonusActor {
    const cage = this.cage!;
    param1 = Math.min(0.9, Math.max(0.1, param1));
    param1 = cage.rectangle.left + cage.rectangle.width * param1;
    const _loc3_ = cage.position.y + cage.rectangle.top + 2;
    return this._robotFactory!.createWeaponEnabler(this.heroRobot!, uint(param2), new Point(param1, _loc3_));
  }

  private addWeaponUpgrade(param1: number, param2: number): BonusActor {
    const cage = this.cage!;
    param1 = Math.min(0.9, Math.max(0.1, param1));
    param1 = cage.rectangle.left + cage.rectangle.width * param1;
    const _loc3_ = cage.position.y + cage.rectangle.top + 2;
    return this._robotFactory!.createWeaponUpgrade(this.heroRobot!, param2, new Point(param1, _loc3_));
  }

  private addHealthPack(param1: number): BonusActor {
    const cage = this.cage!;
    param1 = cage.rectangle.left + cage.rectangle.width * param1;
    const _loc2_ = cage.position.y + cage.rectangle.top + 2;
    return this._robotFactory!.createHealthPack(this.heroRobot!, new Point(param1, _loc2_));
  }

  private handleSpawnEvent = (param1: WavePlayerEvent): void => {
    if (!(param1.data instanceof WaveItem)) {
      return;
    }
    const _loc2_ = param1.data;
    this.spawnWaveItem(_loc2_);
  };

  private handleWorldEvent = (param1: GameEvent): void => {
    switch (param1.type) {
      case Event.REMOVED:
        if (
          param1.data instanceof BaseActor &&
          !(param1.data instanceof Projectile) &&
          !(param1.data instanceof TazerRay) &&
          !(param1.data instanceof Debris)
        ) {
          this.removeRequiredActor(param1.data);
        }
    }
  };

  private handleWaveFinished = (_param1: WavePlayerEvent): void => {
    this.nextWave();
  };

  get currentWave(): Wave | null {
    return this._wavePlayer!.currentWave;
  }
}
