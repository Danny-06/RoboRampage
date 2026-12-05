// com.miniclip.scrapattack.GameWrapper
//
// Every handler is registered once and nothing overrides it, so they are arrow fields (registered after super(),
// when the fields exist). initDebugDraw is a stub: box2dweb's b2DebugDraw draws on a canvas, not a
// Sprite, and the original never calls it (`_renderPhysics` is always false). `_testingStep`, `fakeDeath` and the
// NullRenderer branch of initComposition are never reached, as in the original.
import Box2D from '../../../../vendor/box2dweb/box2d.js';
import { int, isA, uint } from '../../../../flash/as3';
import { Bitmap } from '../../../../flash/display/Bitmap';
import { BitmapData } from '../../../../flash/display/BitmapData';
import { Sprite } from '../../../../flash/display/Sprite';
import { Event } from '../../../../flash/events/Event';
import { KeyboardEvent } from '../../../../flash/events/KeyboardEvent';
import { MouseEvent } from '../../../../flash/events/MouseEvent';
import { Point } from '../../../../flash/geom/Point';
import { Rectangle } from '../../../../flash/geom/Rectangle';
import { SharedObject } from '../../../../flash/net/SharedObject';
import { Keyboard } from '../../../../flash/ui/Keyboard';
import { getTimer } from '../../../../flash/utils/timing';
import { stub } from '../../../../runtime/stub';
import { InputManager } from '../../../InputManager';
import { World } from '../box2dgame/World';
import { WorldContactListener } from '../box2dgame/WorldContactListener';
import { WorldStepDetails } from '../box2dgame/WorldStepDetails';
import { AssetMessage } from '../box2dgame/events/AssetMessage';
import { GameEvent } from '../box2dgame/events/GameEvent';
import { SoundMessage } from '../box2dgame/events/SoundMessage';
import { TextMessage } from '../box2dgame/events/TextMessage';
import { RendererCamera } from '../box2dgame/rendering/RendererCamera';
import { ScrollingBackground } from '../box2dgame/rendering/ScrollingBackground';
import type { Wave } from '../gameutils/waves/Wave';
import { WavePlayer } from '../gameutils/waves/WavePlayer';
import { TerrainActor } from '../terraingame/actors/TerrainActor';
import { GameOverSequence } from './GameOverSequence';
import { GlobalSettings } from './GlobalSettings';
import { ActorIDs } from './actors/ActorIDs';
import { CageActor } from './actors/CageActor';
import { EnemyRobot } from './actors/EnemyRobot';
import { BossActor } from './actors/bosses/BossActor';
import { RoboMe } from './actors/robome/RoboMe';
import { RoboMeDefeated } from './actors/robomedefeated/RoboMeDefeated';
import { AwardsManager } from './awards/AwardsManager';
import { ButtonEvent } from './hud/ButtonEvent';
import { HUD } from './hud/HUD';
import { NullRenderer } from './rendering/NullRenderer';
import { ScrapAttackRenderer } from './rendering/ScrapAttackRenderer';
import { ScrapAttackAudio } from './sound/ScrapAttackAudio';
import { Materials } from './utils/Materials';
import { RobotFactory } from './utils/RobotFactory';
import { RobotPartFactory } from './utils/RobotPartFactory';
import { Shaker } from './utils/Shaker';
import { WaveCreator } from './utils/WaveCreator';
import { WaveManager } from './utils/WaveManager';
import type { YoMeLoader } from './utils/YoMeLoader';
import { scoresOffReason } from '../../../../extras/settings';

export class GameWrapper extends Sprite {
  private _robotFactory: RobotFactory | null;

  private _world: World | null = null;

  private _scrollingBG: ScrollingBackground | null = null;

  private _renderer: ScrapAttackRenderer | null = null;

  private _newHUD: HUD | null = null;

  private _terrain: TerrainActor | null = null;

  private _cage: CageActor | null = null;

  protected _robome: RoboMe | null = null;

  private _awardsManager: AwardsManager | null = null;

  private _waveManager: WaveManager | null = null;

  private _stp: WorldStepDetails | null = null;

  private _running = true;

  private _renderPhysics = false;

  private _compo: Sprite | null = null;

  private _yomeLoader: YoMeLoader | null;

  private _shaker: Shaker | null = null;

  private _zeroGround = NaN;

  private _lastRemoveActorTimestamp = 0;

  private _simultaneousDeathsCount = 0;

  private _soundManager: ScrapAttackAudio | null;

  private _playerScore = 0;

  private _playerHighscore = 0;

  private _initialWaves: Wave[];

  private _sharedObject: SharedObject | null = null;

  private _newHeightRecordPlayed = false;

  private _gameOverSeq: GameOverSequence | null = null;

  private _deathFaked = false;

  private _waveCount = 0;

  private _stpCnt = 0;

  constructor(param1: Wave[], param2: YoMeLoader | null, param3: ScrapAttackAudio) {
    super();
    this._initialWaves = param1;
    this._yomeLoader = param2;
    this._soundManager = param3;
    this._waveCount = 0;
    this._robotFactory = this.createFactory();
    this.addEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
  }

  destroy(): void {
    this._running = false;
    this.unHookWorldEvents();
    if (this._renderer) {
      this._renderer.destroy();
    }
    if (this._world) {
      this._world.destroy();
    }
    if (this._awardsManager) {
      this._awardsManager.destroy();
    }
    if (this._waveManager) {
      this._waveManager.destroy();
    }
    if (this._newHUD) {
      this._newHUD.destroy();
    }
    this._compo!.removeChild(this._scrollingBG!);
    this._compo!.removeChild(this._renderer!);
    this._scrollingBG = null;
    this.removeChild(this._compo!);
    this._compo = null;
    this._robome!.destroy();
    this._robome = null;
    this._newHUD = null;
    this._waveManager = null;
    this._renderer = null;
    this._world = null;
    this._awardsManager = null;
    this._robome = null;
    this._terrain = null;
    this._cage = null;
    this._robotFactory!.destroy();
    this._robotFactory = null;
    this._soundManager = null;
    this._yomeLoader = null;
    this._shaker = null;
    this._gameOverSeq = null;
    this.removeAllChildren();
  }

  private start(): void {
    this._lastRemoveActorTimestamp = int(getTimer());
    this._simultaneousDeathsCount = 0;
    this._world = this.createWorld();
    this._awardsManager = new AwardsManager(this._world);
    this._terrain = this.createTerrain(this._world);
    this.hookWorldEvents();
    this._robome = this.createRoboMe(this._terrain, this._robotFactory!);
    this._cage = this.createCage(this._terrain);
    this._world.addActor(this._terrain);
    this._world.addActor(this._robome);
    this._world.addActor(this._cage);
    this.adjustCage(this._terrain);
    this._terrain.protectActor(this._robome);
    this.initComposition();
    if (this._renderPhysics) {
      this.initDebugDraw();
    }
    this.initSoundFX();
    this.initGameHUD();
    this.initWaves();
    this._sharedObject = SharedObject.getLocal('roboRampage');
    this._newHeightRecordPlayed = false;
    this.addEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
    this._running = true;
  }

  private createWorld(): World {
    const _loc1_ = new Box2D.Dynamics.b2World(new Box2D.Common.Math.b2Vec2(0, GlobalSettings.gravity), true);
    const _loc2_ = new WorldContactListener();
    this._stp = new WorldStepDetails();
    this._stp.positionIterations = 2;
    this._stp.velocityIterations = 2;
    return new World(_loc1_, _loc2_, this._stp);
  }

  private createTerrain(param1: World): TerrainActor {
    let _loc2_: TerrainActor | null = null;
    const _loc3_ = 40;
    const _loc4_ = 0.5;
    _loc2_ = new TerrainActor(param1, _loc3_, _loc4_, Materials.SCRAP_TERRAIN);
    this._zeroGround = 17;
    let _loc5_ = 0;
    let _loc6_ = 0;
    while (_loc6_ <= _loc3_) {
      _loc5_ = Math.cos((_loc6_ * Math.PI) / (0.5 * _loc3_));
      _loc2_.surface.addNode(_loc6_, this._zeroGround - _loc5_);
      _loc6_ += _loc2_.surface.gridH;
    }
    _loc2_.offsetH = 0;
    _loc2_.setPosition(new Point(0, 0));
    _loc2_.updateShapes();
    return _loc2_;
  }

  private createRoboMe(param1: TerrainActor, param2: RobotFactory): RoboMe {
    const _loc3_ = param2.createRoboMe(param1);
    _loc3_.setPosition(new Point(param1.surface.width / 2, 0));
    return _loc3_;
  }

  private createCage(param1: TerrainActor): CageActor {
    const _loc2_ = new CageActor(param1.world, new Rectangle(0, -5, 20, 40));
    _loc2_.rectangle.x = param1.surface.width / 2 - 10;
    _loc2_.reBuild();
    return _loc2_;
  }

  private prepareComposition(): void {
    this.removeAllChildren();
    this._shaker = new Shaker();
    this._compo = new Sprite();
    this.addChild(this._compo);
    this._compo.visible = false;
    this._scrollingBG = new ScrollingBackground(null, 1.5);
    this._scrollingBG.createPanels();
    this._scrollingBG.lockH = true;
    this._compo.addChild(this._scrollingBG);
  }

  private initComposition(): void {
    let _loc8_: BitmapData | null = null;
    const _loc1_ = 600;
    const _loc2_ = 600;
    const _loc3_ = 30;
    const _loc4_ = 1;
    const _loc5_ = new RendererCamera(_loc1_, _loc2_, _loc3_, _loc4_);
    const _loc6_ = true;
    if (_loc6_) {
      if (this._yomeLoader) {
        _loc8_ = this._yomeLoader.smallYoMe!.bitmapData;
      }
      this._renderer = new ScrapAttackRenderer(this._world!, _loc5_, _loc8_);
    } else {
      this._renderer = new NullRenderer(this._world!, _loc5_);
      this._renderer.x = -300;
    }
    const _loc7_ = true;
    const renderer = this._renderer;
    if (_loc7_) {
      renderer.targetWindow!.x = 10;
      renderer.targetWindow!.y = 7;
      renderer.targetWindow!.width = 20;
      renderer.targetWindow!.height = 15;
    } else {
      renderer.targetWindow!.x = this._cage!.rectangle.x;
      renderer.targetWindow!.y = 0;
      renderer.targetWindow!.width = this._cage!.rectangle.width;
      renderer.targetWindow!.height = renderer.targetWindow!.width * 0.75;
    }
    renderer.init();
    this._scrollingBG!.camera = renderer.camera;
    this._compo!.addChild(renderer);
    InputManager.init(renderer, renderer.scale);
    renderer.stage!.addEventListener(KeyboardEvent.KEY_UP, this.handleKeyUp, false, 0, true);
  }

  private initDebugDraw(): void {
    stub('GameWrapper.initDebugDraw');
  }

  private initSoundFX(): void {
    this._soundManager!.initSoundFX();
  }

  protected initGameHUD(): void {
    this._newHUD = new HUD(this._robome!, this._renderer!.camera);
    this._newHUD.addEventListener(ButtonEvent.PAUSE, this.handleHUDPause, false, 0, true);
    this._newHUD.addEventListener(ButtonEvent.AUDIO, this.handleHUDAudio, false, 0, true);
    this.addChild(this._newHUD);
  }

  private initWaves(): void {
    const _loc1_ = 5;
    const _loc2_ = new WavePlayer(this._initialWaves, 125, 0);
    const _loc3_ = new WaveCreator();
    this._waveManager = new WaveManager(
      this._world!,
      this._newHUD!,
      this._robotFactory!,
      _loc2_,
      _loc3_,
      _loc1_,
    );
    this._waveManager.terrain = this._terrain;
    this._waveManager.heroRobot = this._robome;
    this._waveManager.cage = this._cage;
    this._waveManager.actionZone = this._renderer!.targetWindow;
    this._waveManager.addEventListener(WaveManager.WAVE_START, this.handleWaveStart);
    this._waveManager.start();
  }

  private step(): void {
    if (!this._running || !this._world) {
      return;
    }
    this._world.step();
    if (this.stage) {
      if (this._renderPhysics) {
        this._world.world!.DrawDebugData();
      }
      if (this._scrollingBG) {
        this._scrollingBG.update();
      }
      this._renderer!.update();
      this._shaker!.update();
      this._compo!.x = this._shaker!.offset.x;
      this._compo!.y = this._shaker!.offset.y;
      if (this._stpCnt == 1) {
        this._compo!.visible = true;
        this.dispatchEvent(new Event(Event.INIT));
      }
      if (this._stpCnt < 100) {
        ++this._stpCnt;
      } else {
        this.updateTargetWindow();
      }
      if (this._stpCnt == 49) {
        this._renderer!.camera.inertia = 5;
      }
    }
    if (this._waveManager) {
      this._waveManager.update();
    }
    if (this._newHUD) {
      this._newHUD.update();
    }
    this.additionalInputStep();
  }

  private additionalInputStep(): void {
    if (InputManager.isDown(49)) {
      this._robome!.selectWeapon(ActorIDs.WEAPON_MINIGUN);
    }
    if (InputManager.isDown(50)) {
      this._robome!.selectWeapon(ActorIDs.WEAPON_BAZOOKA);
    }
    if (InputManager.isDown(51)) {
      this._robome!.selectWeapon(ActorIDs.WEAPON_FLAMETHROWER);
    }
    if (InputManager.isDown(52)) {
      this._robome!.selectWeapon(ActorIDs.WEAPON_TAZER);
    }
  }

  private _testingStep(): void {
    if (InputManager.isDown(Keyboard.CONTROL)) {
      this.x = 200;
    } else if (InputManager.isDown(Keyboard.SHIFT)) {
      this.x = -200;
    } else {
      this.x = 0;
    }
    if (InputManager.isDown(Keyboard.SPACE)) {
      this.setGameWidth(this._renderer!.targetWindow!.width + 1);
    }
    if (
      InputManager.isDown(Keyboard.RIGHT) &&
      InputManager.isDown(Keyboard.LEFT) &&
      InputManager.isDown(Keyboard.SPACE)
    ) {
      this.fakeDeath();
    }
  }

  private fakeDeath(): void {
    let _loc1_: RoboMeDefeated | null = null;
    if (!this._deathFaked) {
      _loc1_ = new RoboMeDefeated(this._world!, this._robome!.position.clone());
      this._world!.removeActor(this._robome!);
      this._world!.addActor(_loc1_);
      this._deathFaked = true;
    }
  }

  private handleKeyUp = (param1: KeyboardEvent): void => {
    if (param1.keyCode == 80) {
      if (this._running) {
        this.pause();
      } else {
        this.resume();
      }
    }
  };

  private updateTargetWindow(): void {
    if (!this._robome) {
      return;
    }
    const _loc1_ = this._renderer!.targetWindow!;
    const _loc2_ = (Math.sin(this._robome.weapon!.angle) * _loc1_.height) / 10;
    _loc1_.y = this._robome.position.y + _loc2_ - _loc1_.height * 0.6666;
  }

  private setPlayerScore(param1: number): void {
    if (this._playerScore > this._playerHighscore) {
      if (this._playerHighscore != 0) {
        const data = this._sharedObject!.data;
        // DV8 (docs/deviations.md): a game played in cheat mode or on the test level sets no record, so it neither
        // saves one nor announces one.
        if (
          scoresOffReason() == null &&
          data.playerHighscore != null &&
          this._playerScore > (data.playerHighscore as number)
        ) {
          if (!this._newHeightRecordPlayed) {
            this._soundManager!.play(ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD);
            this._world!.requestMessage(new TextMessage(2, 'NEW HEIGHT RECORD!', ''));
          }
          data.playerHighscore = this._playerScore;
          this._sharedObject!.flush();
          this._newHeightRecordPlayed = true;
        }
      }
      this._playerHighscore = this._playerScore;
    }
    this._playerScore = param1;
    if (Boolean(this._newHUD) && Boolean(this._terrain)) {
      this._newHUD!.updateScore(this._playerScore, this._terrain!.surface.highestElevationPoint);
    }
  }

  private resume(): void {
    if (this._running) {
      return;
    }
    this._running = true;
    this._robome!.resetLastHitTimestamp();
    if (this._waveManager) {
      this._waveManager.resume();
    }
    this.unfreezeRender();
    this._soundManager!.pause(false);
    this._newHUD!.paused = false;
    this.stage!.removeEventListener(MouseEvent.MOUSE_DOWN, this.handleMouseDown);
  }

  private pause(): void {
    if (!this._running) {
      return;
    }
    this._running = false;
    if (this._waveManager) {
      this._waveManager.pause();
    }
    this.freezeRender();
    this._soundManager!.pause(true);
    this._newHUD!.paused = true;
    this.stage!.addEventListener(MouseEvent.MOUSE_DOWN, this.handleMouseDown, false, 0, true);
  }

  private freezeRender(): void {
    if (!this._compo || this._renderer == null) {
      return;
    }
    const _loc1_ = new BitmapData(this._renderer.camera.width, this._renderer.camera.heigth, true, 0);
    _loc1_.draw(this._compo);
    const _loc2_ = new Bitmap(_loc1_);
    if (this._compo.contains(this._renderer)) {
      this._compo.removeChild(this._renderer);
    }
    if (this._compo.contains(this._scrollingBG)) {
      this._compo.removeChild(this._scrollingBG!);
    }
    this._compo.addChild(_loc2_);
  }

  private unfreezeRender(): void {
    if (!this._compo) {
      return;
    }
    if (this._compo.numChildren == 1) {
      this._compo.removeChild(this._compo.getChildAt(0));
    }
    this._compo.addChild(this._scrollingBG!);
    this._compo.addChild(this._renderer!);
  }

  private setGameWidth(param1: number): boolean {
    if (param1 > 40) {
      return false;
    }
    const targetWindow = this._renderer!.targetWindow!;
    const cage = this._cage!;
    const _loc2_ = param1 - targetWindow.width;
    this._terrain!.surface.bulldoze(cage.rectangle.right, 1);
    this._terrain!.surface.bulldoze(cage.rectangle.left, -1);
    this._terrain!.updateShapes();
    cage.rectangle.left -= _loc2_ / 2;
    cage.rectangle.right += _loc2_ / 2;
    cage.reBuild();
    targetWindow.left -= _loc2_ / 2;
    targetWindow.right += _loc2_ / 2;
    targetWindow.height = targetWindow.width * 0.75;
    return true;
  }

  private adjustCage(param1: TerrainActor): void {
    this._cage!.rectangle.top = param1.position.y + param1.surface.highestElevation - 60;
    this._cage!.rectangle.bottom = param1.position.y + param1.surface.lowestElevation + 3;
    this._cage!.reBuild();
  }

  private hookStageEvents(): void {
    this.stage!.addEventListener(Event.DEACTIVATE, this.handleStageEvent, false, 0, true);
    this.stage!.addEventListener(Event.ACTIVATE, this.handleStageEvent, false, 0, true);
  }

  private unHookStageEvents(): void {
    this.stage!.removeEventListener(Event.DEACTIVATE, this.handleStageEvent);
    this.stage!.removeEventListener(Event.ACTIVATE, this.handleStageEvent);
  }

  private hookWorldEvents(): void {
    const world = this._world!;
    world.addEventListener(Event.REMOVED, this.handleRemovedActor, false, 0, true);
    world.addEventListener(SoundMessage.SOUND, this.handleSoundRequested, false, 0, true);
    world.addEventListener(SoundMessage.SOUND_STOP, this.handleSoundStopRequested, false, 0, true);
    world.addEventListener(TextMessage.TEXT, this.handleTextMessage, false, 0, true);
    world.addEventListener(AssetMessage.ASSET, this.handleAssetMessage, false, 0, true);
    world.addEventListener(GameEvent.AWARD_REQUEST, this.handleAwardRequested, false, 0, true);
    world.addEventListener(GameEvent.AWARD_GIVEN, this.handleAwardGiven, false, 0, true);
    world.addEventListener(GameEvent.AWARD_NOT_GIVEN, this.handleAwardNotGiven, false, 0, true);
    this._terrain!.addEventListener(Event.CHANGE, this.handleTerrainChange);
  }

  private unHookWorldEvents(): void {
    const world = this._world!;
    world.removeEventListener(Event.REMOVED, this.handleRemovedActor);
    world.removeEventListener(SoundMessage.SOUND, this.handleSoundRequested);
    world.removeEventListener(SoundMessage.SOUND_STOP, this.handleSoundStopRequested);
    world.removeEventListener(TextMessage.TEXT, this.handleTextMessage);
    world.removeEventListener(AssetMessage.ASSET, this.handleAssetMessage);
    world.removeEventListener(GameEvent.AWARD_REQUEST, this.handleAwardRequested);
    world.removeEventListener(GameEvent.AWARD_GIVEN, this.handleAwardGiven);
    world.removeEventListener(GameEvent.AWARD_NOT_GIVEN, this.handleAwardNotGiven);
    this._renderer!.stage!.removeEventListener(KeyboardEvent.KEY_UP, this.handleKeyUp);
  }

  private reviewAwardsOnEnemyKilled(param1: EnemyRobot): void {
    let _loc4_ = NaN;
    const _loc2_ = int(getTimer());
    const _loc3_ = _loc2_ - this._lastRemoveActorTimestamp;
    if (param1 instanceof BossActor) {
      this._world!.giveAward(AwardsManager.AWARD_BIG_WRECKAGE);
      _loc4_ = Math.round(
        (this._zeroGround - this._terrain!.surface.highestElevation) * GlobalSettings.realityDistortionRatio,
      );
      if (_loc4_ < 2000) {
        this._soundManager!.play('GameTheme01');
      } else if (_loc4_ < 5000) {
        this._soundManager!.play('GameTheme02');
      } else {
        this._soundManager!.play('GameTheme03');
      }
    }
    if (_loc3_ < 1500) {
      this._simultaneousDeathsCount = uint(this._simultaneousDeathsCount + 1);
      if (this._simultaneousDeathsCount == 3) {
        this._world!.giveAward(AwardsManager.AWARD_TRIPLE_KILL);
      }
      if (this._simultaneousDeathsCount == 4) {
        this._world!.giveAward(AwardsManager.AWARD_HUGE_KILL);
      }
    } else {
      this._simultaneousDeathsCount = 1;
      this._lastRemoveActorTimestamp = _loc2_;
    }
  }

  private showGameOverSequence(): void {
    const data = this._sharedObject!.data;
    // DV8: no record flag on the game-over screen for a game that keeps no record.
    const _loc1_ =
      scoresOffReason() == null &&
      data.playerHighscore != null &&
      this._playerScore > (data.playerHighscore as number);
    this._gameOverSeq = new GameOverSequence(this, _loc1_);
  }

  private finishGame(): void {
    this._running = false;
    this.removeEventListener(Event.ENTER_FRAME, this.handleEnterFrame);
    InputManager.disable();
    this.unHookStageEvents();
    // DV8 (docs/deviations.md): a game played in cheat mode or on the test level keeps no record height.
    if (scoresOffReason() == null) {
      const data = this._sharedObject!.data;
      // DV1 (docs/deviations.md): the original writes every game's height here, also a lower one, so the record was
      // the last game's height. It is written only when nothing is saved yet or the height is higher.
      if (data.playerHighscore == null || this._playerScore > (data.playerHighscore as number)) {
        data.playerHighscore = this._playerScore;
      }
      this._sharedObject!.flush();
    }
    this.dispatchEvent(new Event(Event.COMPLETE));
  }

  private removeAllChildren(): void {
    const _loc1_ = this.numChildren;
    let _loc2_ = 0;
    while (_loc2_ < _loc1_) {
      this.removeChildAt(0);
      _loc2_++;
    }
  }

  private createFactory(): RobotFactory {
    const _loc1_ = new RobotPartFactory();
    return new RobotFactory(_loc1_);
  }

  private handleAddedToStage = (_param1: Event): void => {
    this.removeEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
    this.prepareComposition();
    this.addEventListener(Event.ENTER_FRAME, this.handleWait1Frame);
    this.hookStageEvents();
  };

  private handleWait1Frame = (_param1: Event): void => {
    this.removeEventListener(Event.ENTER_FRAME, this.handleWait1Frame);
    this.start();
  };

  private handleRemovedActor = (param1: Event): void => {
    const data = (param1 as GameEvent).data;
    if (data instanceof RoboMe) {
      this.showGameOverSequence();
    }
    if (data instanceof RoboMeDefeated) {
      this.finishGame();
      return;
    }
    if (isA(data, EnemyRobot)) {
      this.reviewAwardsOnEnemyKilled(data as EnemyRobot);
    }
  };

  private handleTerrainChange = (_param1: Event): void => {
    const terrain = this._terrain!;
    if (this._cage) {
      this.adjustCage(terrain);
      terrain.surface.bulldoze(this._cage.rectangle.right, 1);
      terrain.surface.bulldoze(this._cage.rectangle.left, -1);
    }
    const _loc2_ =
      (this._zeroGround - terrain.surface.highestElevation) * GlobalSettings.realityDistortionRatio;
    const _loc3_ = Math.round(this._playerScore);
    const _loc4_ = Math.round(_loc2_);
    if (_loc3_ < TerrainActor.ELEVATION_ROBOCITY && _loc4_ >= TerrainActor.ELEVATION_ROBOCITY) {
      this._world!.giveAward(AwardsManager.AWARD_ROBOCITY);
    }
    if (_loc3_ < TerrainActor.ELEVATION_STRATOSPHERE && _loc4_ >= TerrainActor.ELEVATION_STRATOSPHERE) {
      this._world!.giveAward(AwardsManager.AWARD_STRATOSPHERE);
    }
    if (_loc3_ < TerrainActor.ELEVATION_SPACE && _loc4_ >= TerrainActor.ELEVATION_SPACE) {
      this._world!.giveAward(AwardsManager.AWARD_SPACE);
    }
    this.setPlayerScore(_loc2_);
  };

  private handleStageEvent = (param1: Event): void => {
    switch (param1.type) {
      case Event.DEACTIVATE:
        this.pause();
        break;
      case Event.ACTIVATE:
        this.resume();
    }
  };

  private handleMouseDown = (_param1: MouseEvent): void => {
    if (!this._running) {
      this.resume();
    }
  };

  private handleWaveStart = (_param1: Event): void => {
    ++this._waveCount;
    const _loc2_ = this._waveManager!.currentWave!;
    if (_loc2_.requiredSize > 0) {
      this.setGameWidth(_loc2_.requiredSize);
    }
  };

  private handleEnterFrame = (_param1: Event): void => {
    this.step();
  };

  private handleSoundRequested = (param1: Event): void => {
    const msg = param1 as SoundMessage;
    const _loc2_ = msg.id;
    this._soundManager!.play(_loc2_!, msg.position, msg.delay);
    if (_loc2_ == ScrapAttackAudio.EXPLOSION_MEDIUM || _loc2_ == ScrapAttackAudio.EXPLOSION_LARGE) {
      this._shaker!.shake(2);
    }
  };

  private handleSoundStopRequested = (param1: Event): void => {
    this._soundManager!.stop((param1 as SoundMessage).id!);
  };

  private handleAwardGiven = (param1: Event): void => {
    this._soundManager!.play(
      this._awardsManager!.getSoundForAwardGiven((param1 as GameEvent).data as number),
    );
  };

  private handleAwardNotGiven = (param1: Event): void => {
    this._soundManager!.play(
      this._awardsManager!.getSoundForAwardNotGiven((param1 as GameEvent).data as number),
    );
  };

  private handleAwardRequested = (param1: Event): void => {
    this._awardsManager!.giveAward((param1 as GameEvent).data as number);
  };

  private handleTextMessage = (param1: Event): void => {
    const msg = param1 as TextMessage;
    this._newHUD!.showWaveTitles(msg.title!, msg.subtitle!, msg.duration);
  };

  private handleAssetMessage = (param1: Event): void => {
    const msg = param1 as AssetMessage;
    this._newHUD!.showAssetMessage(msg.className!, msg.duration);
  };

  private handleHUDPause = (param1: Event): void => {
    if ((param1 as ButtonEvent).state) {
      this.pause();
    } else {
      this.resume();
    }
  };

  private handleHUDAudio = (param1: Event): void => {
    if ((param1 as ButtonEvent).state) {
      this._soundManager!.setVolume(1);
    } else {
      this._soundManager!.setVolume(0);
    }
  };

  get playerScore(): number {
    return this._playerScore;
  }

  get robome(): RoboMe | null {
    return this._robome;
  }

  get terrain(): TerrainActor | null {
    return this._terrain;
  }

  get world(): World | null {
    return this._world;
  }

  get waveCount(): number {
    return this._waveCount;
  }

  get zeroGround(): number {
    return this._zeroGround;
  }
}
