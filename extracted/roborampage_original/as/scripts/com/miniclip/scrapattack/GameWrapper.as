package com.miniclip.scrapattack
{
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2DebugDraw;
   import Box2D.Dynamics.b2World;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.WorldContactListener;
   import com.miniclip.box2dgame.WorldStepDetails;
   import com.miniclip.box2dgame.events.AssetMessage;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.box2dgame.rendering.RendererCamera;
   import com.miniclip.box2dgame.rendering.ScrollingBackground;
   import com.miniclip.gameutils.waves.Wave;
   import com.miniclip.gameutils.waves.WavePlayer;
   import com.miniclip.scrapattack.actors.ActorIDs;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.actors.robomedefeated.RoboMeDefeated;
   import com.miniclip.scrapattack.awards.AwardsManager;
   import com.miniclip.scrapattack.hud.ButtonEvent;
   import com.miniclip.scrapattack.hud.HUD;
   import com.miniclip.scrapattack.rendering.NullRenderer;
   import com.miniclip.scrapattack.rendering.ScrapAttackRenderer;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import com.miniclip.scrapattack.utils.RobotPartFactory;
   import com.miniclip.scrapattack.utils.Shaker;
   import com.miniclip.scrapattack.utils.WaveCreator;
   import com.miniclip.scrapattack.utils.WaveManager;
   import com.miniclip.scrapattack.utils.YoMeLoader;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.KeyboardEvent;
   import flash.events.MouseEvent;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.net.SharedObject;
   import flash.ui.Keyboard;
   import flash.utils.getTimer;
   
   public class GameWrapper extends Sprite
   {
      
      private var _robotFactory:RobotFactory;
      
      private var _world:World;
      
      private var _scrollingBG:ScrollingBackground;
      
      private var _renderer:ScrapAttackRenderer;
      
      private var _newHUD:HUD;
      
      private var _terrain:TerrainActor;
      
      private var _cage:CageActor;
      
      protected var _robome:RoboMe;
      
      private var _awardsManager:AwardsManager;
      
      private var _waveManager:WaveManager;
      
      private var _stp:WorldStepDetails;
      
      private var _running:Boolean = true;
      
      private var _renderPhysics:Boolean = false;
      
      private var _compo:Sprite;
      
      private var _yomeLoader:YoMeLoader;
      
      private var _shaker:Shaker;
      
      private var _zeroGround:Number;
      
      private var _lastRemoveActorTimestamp:int;
      
      private var _simultaneousDeathsCount:uint;
      
      private var _soundManager:ScrapAttackAudio;
      
      private var _playerScore:Number = 0;
      
      private var _playerHighscore:Number = 0;
      
      private var _initialWaves:Vector.<Wave>;
      
      private var _sharedObject:SharedObject;
      
      private var _newHeightRecordPlayed:Boolean;
      
      private var _gameOverSeq:GameOverSequence;
      
      private var _deathFaked:Boolean;
      
      private var _waveCount:uint;
      
      private var _stpCnt:uint;
      
      public function GameWrapper(param1:Vector.<Wave>, param2:YoMeLoader, param3:ScrapAttackAudio)
      {
         super();
         this._initialWaves = param1;
         this._yomeLoader = param2;
         this._soundManager = param3;
         this._waveCount = 0;
         this._robotFactory = this.createFactory();
         addEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
      }
      
      public function destroy() : void
      {
         this._running = false;
         this.unHookWorldEvents();
         if(this._renderer)
         {
            this._renderer.destroy();
         }
         if(this._world)
         {
            this._world.destroy();
         }
         if(this._awardsManager)
         {
            this._awardsManager.destroy();
         }
         if(this._waveManager)
         {
            this._waveManager.destroy();
         }
         if(this._newHUD)
         {
            this._newHUD.destroy();
         }
         this._compo.removeChild(this._scrollingBG);
         this._compo.removeChild(this._renderer);
         this._scrollingBG = null;
         removeChild(this._compo);
         this._compo = null;
         this._robome.destroy();
         this._robome = null;
         this._newHUD = null;
         this._waveManager = null;
         this._renderer = null;
         this._world = null;
         this._awardsManager = null;
         this._robome = null;
         this._terrain = null;
         this._cage = null;
         this._robotFactory.destroy();
         this._robotFactory = null;
         this._soundManager = null;
         this._yomeLoader = null;
         this._shaker = null;
         this._gameOverSeq = null;
         this.removeAllChildren();
      }
      
      private function start() : void
      {
         this._lastRemoveActorTimestamp = getTimer();
         this._simultaneousDeathsCount = 0;
         this._world = this.createWorld();
         this._awardsManager = new AwardsManager(this._world);
         this._terrain = this.createTerrain(this._world);
         this.hookWorldEvents();
         this._robome = this.createRoboMe(this._terrain,this._robotFactory);
         this._cage = this.createCage(this._terrain);
         this._world.addActor(this._terrain);
         this._world.addActor(this._robome);
         this._world.addActor(this._cage);
         this.adjustCage(this._terrain);
         this._terrain.protectActor(this._robome);
         this.initComposition();
         if(this._renderPhysics)
         {
            this.initDebugDraw();
         }
         this.initSoundFX();
         this.initGameHUD();
         this.initWaves();
         this._sharedObject = SharedObject.getLocal("roboRampage");
         this._newHeightRecordPlayed = false;
         addEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
         this._running = true;
      }
      
      private function createWorld() : World
      {
         var _loc1_:b2World = new b2World(new b2Vec2(0,GlobalSettings.gravity),true);
         var _loc2_:WorldContactListener = new WorldContactListener();
         this._stp = new WorldStepDetails();
         this._stp.positionIterations = 2;
         this._stp.velocityIterations = 2;
         return new World(_loc1_,_loc2_,this._stp);
      }
      
      private function createTerrain(param1:World) : TerrainActor
      {
         var _loc2_:TerrainActor = null;
         var _loc3_:Number = 40;
         var _loc4_:Number = 0.5;
         _loc2_ = new TerrainActor(param1,_loc3_,_loc4_,Materials.SCRAP_TERRAIN);
         this._zeroGround = 17;
         var _loc5_:Number = 0;
         var _loc6_:Number = 0;
         while(_loc6_ <= _loc3_)
         {
            _loc5_ = Math.cos(_loc6_ * Math.PI / (0.5 * _loc3_));
            _loc2_.surface.addNode(_loc6_,this._zeroGround - _loc5_);
            _loc6_ += _loc2_.surface.gridH;
         }
         _loc2_.offsetH = 0;
         _loc2_.setPosition(new Point(0,0));
         _loc2_.updateShapes();
         return _loc2_;
      }
      
      private function createRoboMe(param1:TerrainActor, param2:RobotFactory) : RoboMe
      {
         var _loc3_:RoboMe = param2.createRoboMe(param1);
         _loc3_.setPosition(new Point(param1.surface.width / 2,0));
         return _loc3_;
      }
      
      private function createCage(param1:TerrainActor) : CageActor
      {
         var _loc2_:CageActor = new CageActor(param1.world,new Rectangle(0,-5,20,40));
         _loc2_.rectangle.x = param1.surface.width / 2 - 10;
         _loc2_.reBuild();
         return _loc2_;
      }
      
      private function prepareComposition() : void
      {
         this.removeAllChildren();
         this._shaker = new Shaker();
         this._compo = new Sprite();
         addChild(this._compo);
         this._compo.visible = false;
         this._scrollingBG = new ScrollingBackground(null,1.5);
         this._scrollingBG.createPanels();
         this._scrollingBG.lockH = true;
         this._compo.addChild(this._scrollingBG);
      }
      
      private function initComposition() : void
      {
         var _loc8_:BitmapData = null;
         var _loc1_:Number = 600;
         var _loc2_:Number = 600;
         var _loc3_:Number = 30;
         var _loc4_:Number = 1;
         var _loc5_:RendererCamera = new RendererCamera(_loc1_,_loc2_,_loc3_,_loc4_);
         var _loc6_:Boolean = true;
         if(_loc6_)
         {
            if(this._yomeLoader)
            {
               _loc8_ = this._yomeLoader.smallYoMe.bitmapData;
            }
            this._renderer = new ScrapAttackRenderer(this._world,_loc5_,_loc8_);
         }
         else
         {
            this._renderer = new NullRenderer(this._world,_loc5_);
            this._renderer.x = -300;
         }
         var _loc7_:Boolean = true;
         if(_loc7_)
         {
            this._renderer.targetWindow.x = 10;
            this._renderer.targetWindow.y = 7;
            this._renderer.targetWindow.width = 20;
            this._renderer.targetWindow.height = 15;
         }
         else
         {
            this._renderer.targetWindow.x = this._cage.rectangle.x;
            this._renderer.targetWindow.y = 0;
            this._renderer.targetWindow.width = this._cage.rectangle.width;
            this._renderer.targetWindow.height = this._renderer.targetWindow.width * 0.75;
         }
         this._renderer.init();
         this._scrollingBG.camera = this._renderer.camera;
         this._compo.addChild(this._renderer);
         InputManager.init(this._renderer,this._renderer.scale);
         this._renderer.stage.addEventListener(KeyboardEvent.KEY_UP,this.handleKeyUp,false,0,true);
      }
      
      private function initDebugDraw() : void
      {
         this._renderer.compo.alpha = 0.5;
         var _loc1_:b2DebugDraw = new b2DebugDraw();
         _loc1_.SetSprite(this._renderer);
         _loc1_.SetDrawScale(30);
         _loc1_.SetFillAlpha(0.5);
         _loc1_.SetLineThickness(1);
         _loc1_.SetFlags(b2DebugDraw.e_shapeBit);
         this._world.world.SetDebugDraw(_loc1_);
      }
      
      private function initSoundFX() : void
      {
         this._soundManager.initSoundFX();
      }
      
      protected function initGameHUD() : void
      {
         this._newHUD = new HUD(this._robome,this._renderer.camera);
         this._newHUD.addEventListener(ButtonEvent.PAUSE,this.handleHUDPause,false,0,true);
         this._newHUD.addEventListener(ButtonEvent.AUDIO,this.handleHUDAudio,false,0,true);
         addChild(this._newHUD);
      }
      
      private function initWaves() : void
      {
         var _loc1_:int = 5;
         var _loc2_:WavePlayer = new WavePlayer(this._initialWaves,125,0);
         var _loc3_:WaveCreator = new WaveCreator();
         this._waveManager = new WaveManager(this._world,this._newHUD,this._robotFactory,_loc2_,_loc3_,_loc1_);
         this._waveManager.terrain = this._terrain;
         this._waveManager.heroRobot = this._robome;
         this._waveManager.cage = this._cage;
         this._waveManager.actionZone = this._renderer.targetWindow;
         this._waveManager.addEventListener(WaveManager.WAVE_START,this.handleWaveStart);
         this._waveManager.start();
      }
      
      private function step() : void
      {
         if(!this._running || !this._world)
         {
            return;
         }
         this._world.step();
         if(this.stage)
         {
            if(this._renderPhysics)
            {
               this._world.world.DrawDebugData();
            }
            if(this._scrollingBG)
            {
               this._scrollingBG.update();
            }
            this._renderer.update();
            this._shaker.update();
            this._compo.x = this._shaker.offset.x;
            this._compo.y = this._shaker.offset.y;
            if(this._stpCnt == 1)
            {
               this._compo.visible = true;
               dispatchEvent(new Event(Event.INIT));
            }
            if(this._stpCnt < 100)
            {
               ++this._stpCnt;
            }
            else
            {
               this.updateTargetWindow();
            }
            if(this._stpCnt == 49)
            {
               this._renderer.camera.inertia = 5;
            }
         }
         if(this._waveManager)
         {
            this._waveManager.update();
         }
         if(this._newHUD)
         {
            this._newHUD.update();
         }
         this.additionalInputStep();
      }
      
      private function additionalInputStep() : void
      {
         if(InputManager.isDown(49))
         {
            this._robome.selectWeapon(ActorIDs.WEAPON_MINIGUN);
         }
         if(InputManager.isDown(50))
         {
            this._robome.selectWeapon(ActorIDs.WEAPON_BAZOOKA);
         }
         if(InputManager.isDown(51))
         {
            this._robome.selectWeapon(ActorIDs.WEAPON_FLAMETHROWER);
         }
         if(InputManager.isDown(52))
         {
            this._robome.selectWeapon(ActorIDs.WEAPON_TAZER);
         }
      }
      
      private function _testingStep() : void
      {
         if(InputManager.isDown(Keyboard.CONTROL))
         {
            this.x = 200;
         }
         else if(InputManager.isDown(Keyboard.SHIFT))
         {
            this.x = -200;
         }
         else
         {
            this.x = 0;
         }
         if(InputManager.isDown(Keyboard.SPACE))
         {
            this.setGameWidth(this._renderer.targetWindow.width + 1);
         }
         if(InputManager.isDown(Keyboard.RIGHT) && InputManager.isDown(Keyboard.LEFT) && InputManager.isDown(Keyboard.SPACE))
         {
            this.fakeDeath();
         }
      }
      
      private function fakeDeath() : void
      {
         var _loc1_:RoboMeDefeated = null;
         if(!this._deathFaked)
         {
            _loc1_ = new RoboMeDefeated(this._world,this._robome.position.clone());
            this._world.removeActor(this._robome);
            this._world.addActor(_loc1_);
            this._deathFaked = true;
         }
      }
      
      private function handleKeyUp(param1:KeyboardEvent) : void
      {
         if(param1.keyCode == 80)
         {
            if(this._running)
            {
               this.pause();
            }
            else
            {
               this.resume();
            }
         }
      }
      
      private function updateTargetWindow() : void
      {
         if(!this._robome)
         {
            return;
         }
         var _loc1_:Rectangle = this._renderer.targetWindow;
         var _loc2_:Number = Math.sin(this._robome.weapon.angle) * _loc1_.height / 10;
         _loc1_.y = this._robome.position.y + _loc2_ - _loc1_.height * 0.6666;
      }
      
      private function setPlayerScore(param1:Number) : void
      {
         if(this._playerScore > this._playerHighscore)
         {
            if(this._playerHighscore != 0)
            {
               if(this._sharedObject.data.playerHighscore != null && this._playerScore > this._sharedObject.data.playerHighscore)
               {
                  if(!this._newHeightRecordPlayed)
                  {
                     this._soundManager.play(ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD);
                     this._world.requestMessage(new TextMessage(2,"NEW HEIGHT RECORD!",""));
                  }
                  this._sharedObject.data.playerHighscore = this._playerScore;
                  this._sharedObject.flush();
                  this._newHeightRecordPlayed = true;
               }
            }
            this._playerHighscore = this._playerScore;
         }
         this._playerScore = param1;
         if(Boolean(this._newHUD) && Boolean(this._terrain))
         {
            this._newHUD.updateScore(this._playerScore,this._terrain.surface.highestElevationPoint);
         }
      }
      
      private function resume() : void
      {
         if(this._running)
         {
            return;
         }
         this._running = true;
         this._robome.resetLastHitTimestamp();
         if(this._waveManager)
         {
            this._waveManager.resume();
         }
         this.unfreezeRender();
         this._soundManager.pause(false);
         this._newHUD.paused = false;
         stage.removeEventListener(MouseEvent.MOUSE_DOWN,this.handleMouseDown);
      }
      
      private function pause() : void
      {
         if(!this._running)
         {
            return;
         }
         this._running = false;
         if(this._waveManager)
         {
            this._waveManager.pause();
         }
         this.freezeRender();
         this._soundManager.pause(true);
         this._newHUD.paused = true;
         stage.addEventListener(MouseEvent.MOUSE_DOWN,this.handleMouseDown,false,0,true);
      }
      
      private function freezeRender() : void
      {
         if(!this._compo || this._renderer == null)
         {
            return;
         }
         var _loc1_:BitmapData = new BitmapData(this._renderer.camera.width,this._renderer.camera.heigth,true,0);
         _loc1_.draw(this._compo);
         var _loc2_:Bitmap = new Bitmap(_loc1_);
         if(this._compo.contains(this._renderer))
         {
            this._compo.removeChild(this._renderer);
         }
         if(this._compo.contains(this._scrollingBG))
         {
            this._compo.removeChild(this._scrollingBG);
         }
         this._compo.addChild(_loc2_);
      }
      
      private function unfreezeRender() : void
      {
         if(!this._compo)
         {
            return;
         }
         if(this._compo.numChildren == 1)
         {
            this._compo.removeChild(this._compo.getChildAt(0));
         }
         this._compo.addChild(this._scrollingBG);
         this._compo.addChild(this._renderer);
      }
      
      private function setGameWidth(param1:Number) : Boolean
      {
         if(param1 > 40)
         {
            return false;
         }
         var _loc2_:Number = param1 - this._renderer.targetWindow.width;
         this._terrain.surface.bulldoze(this._cage.rectangle.right,1);
         this._terrain.surface.bulldoze(this._cage.rectangle.left,-1);
         this._terrain.updateShapes();
         this._cage.rectangle.left -= _loc2_ / 2;
         this._cage.rectangle.right += _loc2_ / 2;
         this._cage.reBuild();
         this._renderer.targetWindow.left -= _loc2_ / 2;
         this._renderer.targetWindow.right += _loc2_ / 2;
         this._renderer.targetWindow.height = this._renderer.targetWindow.width * 0.75;
         return true;
      }
      
      private function adjustCage(param1:TerrainActor) : void
      {
         this._cage.rectangle.top = param1.position.y + param1.surface.highestElevation - 60;
         this._cage.rectangle.bottom = param1.position.y + param1.surface.lowestElevation + 3;
         this._cage.reBuild();
      }
      
      private function hookStageEvents() : void
      {
         stage.addEventListener(Event.DEACTIVATE,this.handleStageEvent,false,0,true);
         stage.addEventListener(Event.ACTIVATE,this.handleStageEvent,false,0,true);
      }
      
      private function unHookStageEvents() : void
      {
         stage.removeEventListener(Event.DEACTIVATE,this.handleStageEvent);
         stage.removeEventListener(Event.ACTIVATE,this.handleStageEvent);
      }
      
      private function hookWorldEvents() : void
      {
         this._world.addEventListener(Event.REMOVED,this.handleRemovedActor,false,0,true);
         this._world.addEventListener(SoundMessage.SOUND,this.handleSoundRequested,false,0,true);
         this._world.addEventListener(SoundMessage.SOUND_STOP,this.handleSoundStopRequested,false,0,true);
         this._world.addEventListener(TextMessage.TEXT,this.handleTextMessage,false,0,true);
         this._world.addEventListener(AssetMessage.ASSET,this.handleAssetMessage,false,0,true);
         this._world.addEventListener(GameEvent.AWARD_REQUEST,this.handleAwardRequested,false,0,true);
         this._world.addEventListener(GameEvent.AWARD_GIVEN,this.handleAwardGiven,false,0,true);
         this._world.addEventListener(GameEvent.AWARD_NOT_GIVEN,this.handleAwardNotGiven,false,0,true);
         this._terrain.addEventListener(Event.CHANGE,this.handleTerrainChange);
      }
      
      private function unHookWorldEvents() : void
      {
         this._world.removeEventListener(Event.REMOVED,this.handleRemovedActor);
         this._world.removeEventListener(SoundMessage.SOUND,this.handleSoundRequested);
         this._world.removeEventListener(SoundMessage.SOUND_STOP,this.handleSoundStopRequested);
         this._world.removeEventListener(TextMessage.TEXT,this.handleTextMessage);
         this._world.removeEventListener(AssetMessage.ASSET,this.handleAssetMessage);
         this._world.removeEventListener(GameEvent.AWARD_REQUEST,this.handleAwardRequested);
         this._world.removeEventListener(GameEvent.AWARD_GIVEN,this.handleAwardGiven);
         this._world.removeEventListener(GameEvent.AWARD_NOT_GIVEN,this.handleAwardNotGiven);
         this._renderer.stage.removeEventListener(KeyboardEvent.KEY_UP,this.handleKeyUp);
      }
      
      private function reviewAwardsOnEnemyKilled(param1:EnemyRobot) : void
      {
         var _loc4_:Number = NaN;
         var _loc2_:int = getTimer();
         var _loc3_:Number = _loc2_ - this._lastRemoveActorTimestamp;
         if(param1 is BossActor)
         {
            this._world.giveAward(AwardsManager.AWARD_BIG_WRECKAGE);
            _loc4_ = Math.round((this._zeroGround - this._terrain.surface.highestElevation) * GlobalSettings.realityDistortionRatio);
            if(_loc4_ < 2000)
            {
               this._soundManager.play("GameTheme01");
            }
            else if(_loc4_ < 5000)
            {
               this._soundManager.play("GameTheme02");
            }
            else
            {
               this._soundManager.play("GameTheme03");
            }
         }
         if(_loc3_ < 1500)
         {
            ++this._simultaneousDeathsCount;
            if(this._simultaneousDeathsCount == 3)
            {
               this._world.giveAward(AwardsManager.AWARD_TRIPLE_KILL);
            }
            if(this._simultaneousDeathsCount == 4)
            {
               this._world.giveAward(AwardsManager.AWARD_HUGE_KILL);
            }
         }
         else
         {
            this._simultaneousDeathsCount = 1;
            this._lastRemoveActorTimestamp = _loc2_;
         }
      }
      
      private function showGameOverSequence() : void
      {
         var _loc1_:Boolean = this._sharedObject.data.playerHighscore != null && this._playerScore > this._sharedObject.data.playerHighscore;
         this._gameOverSeq = new GameOverSequence(this,_loc1_);
      }
      
      private function finishGame() : void
      {
         this._running = false;
         removeEventListener(Event.ENTER_FRAME,this.handleEnterFrame);
         InputManager.disable();
         this.unHookStageEvents();
         this._sharedObject.data.playerHighscore = this._playerScore;
         this._sharedObject.flush();
         dispatchEvent(new Event(Event.COMPLETE));
      }
      
      private function removeAllChildren() : void
      {
         var _loc1_:int = this.numChildren;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            removeChildAt(0);
            _loc2_++;
         }
      }
      
      private function createFactory() : RobotFactory
      {
         var _loc1_:RobotPartFactory = new RobotPartFactory();
         return new RobotFactory(_loc1_);
      }
      
      private function handleAddedToStage(param1:Event) : void
      {
         removeEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
         this.prepareComposition();
         addEventListener(Event.ENTER_FRAME,this.handleWait1Frame);
         this.hookStageEvents();
      }
      
      private function handleWait1Frame(param1:Event) : void
      {
         removeEventListener(Event.ENTER_FRAME,this.handleWait1Frame);
         this.start();
      }
      
      private function handleRemovedActor(param1:GameEvent) : void
      {
         if(param1.data is RoboMe)
         {
            this.showGameOverSequence();
         }
         if(param1.data is RoboMeDefeated)
         {
            this.finishGame();
            return;
         }
         if(param1.data is EnemyRobot)
         {
            this.reviewAwardsOnEnemyKilled(param1.data);
         }
      }
      
      private function handleTerrainChange(param1:Event) : void
      {
         if(this._cage)
         {
            this.adjustCage(this._terrain);
            this._terrain.surface.bulldoze(this._cage.rectangle.right,1);
            this._terrain.surface.bulldoze(this._cage.rectangle.left,-1);
         }
         var _loc2_:Number = (this._zeroGround - this._terrain.surface.highestElevation) * GlobalSettings.realityDistortionRatio;
         var _loc3_:Number = Math.round(this._playerScore);
         var _loc4_:Number = Math.round(_loc2_);
         if(_loc3_ < TerrainActor.ELEVATION_ROBOCITY && _loc4_ >= TerrainActor.ELEVATION_ROBOCITY)
         {
            this._world.giveAward(AwardsManager.AWARD_ROBOCITY);
         }
         if(_loc3_ < TerrainActor.ELEVATION_STRATOSPHERE && _loc4_ >= TerrainActor.ELEVATION_STRATOSPHERE)
         {
            this._world.giveAward(AwardsManager.AWARD_STRATOSPHERE);
         }
         if(_loc3_ < TerrainActor.ELEVATION_SPACE && _loc4_ >= TerrainActor.ELEVATION_SPACE)
         {
            this._world.giveAward(AwardsManager.AWARD_SPACE);
         }
         this.setPlayerScore(_loc2_);
      }
      
      private function handleStageEvent(param1:Event) : void
      {
         switch(param1.type)
         {
            case Event.DEACTIVATE:
               this.pause();
               break;
            case Event.ACTIVATE:
               this.resume();
         }
      }
      
      private function handleMouseDown(param1:MouseEvent) : void
      {
         if(!this._running)
         {
            this.resume();
         }
      }
      
      private function handleWaveStart(param1:Event) : void
      {
         ++this._waveCount;
         var _loc2_:Wave = this._waveManager.currentWave;
         if(_loc2_.requiredSize > 0)
         {
            this.setGameWidth(_loc2_.requiredSize);
         }
      }
      
      private function handleEnterFrame(param1:Event) : void
      {
         this.step();
      }
      
      private function handleSoundRequested(param1:SoundMessage) : void
      {
         var _loc2_:String = param1.id;
         this._soundManager.play(_loc2_,param1.position,param1.delay);
         if(_loc2_ == ScrapAttackAudio.EXPLOSION_MEDIUM || _loc2_ == ScrapAttackAudio.EXPLOSION_LARGE)
         {
            this._shaker.shake(2);
         }
      }
      
      private function handleSoundStopRequested(param1:SoundMessage) : void
      {
         this._soundManager.stop(param1.id);
      }
      
      private function handleAwardGiven(param1:GameEvent) : void
      {
         this._soundManager.play(this._awardsManager.getSoundForAwardGiven(param1.data as uint));
      }
      
      private function handleAwardNotGiven(param1:GameEvent) : void
      {
         this._soundManager.play(this._awardsManager.getSoundForAwardNotGiven(param1.data as uint));
      }
      
      private function handleAwardRequested(param1:GameEvent) : void
      {
         this._awardsManager.giveAward(param1.data as uint);
      }
      
      private function handleTextMessage(param1:TextMessage) : void
      {
         this._newHUD.showWaveTitles(param1.title,param1.subtitle,param1.duration);
      }
      
      private function handleAssetMessage(param1:AssetMessage) : void
      {
         this._newHUD.showAssetMessage(param1.className,param1.duration);
      }
      
      private function handleHUDPause(param1:ButtonEvent) : void
      {
         if(param1.state)
         {
            this.pause();
         }
         else
         {
            this.resume();
         }
      }
      
      private function handleHUDAudio(param1:ButtonEvent) : void
      {
         if(param1.state)
         {
            this._soundManager.setVolume(1);
         }
         else
         {
            this._soundManager.setVolume(0);
         }
      }
      
      public function get playerScore() : Number
      {
         return this._playerScore;
      }
      
      public function get robome() : RoboMe
      {
         return this._robome;
      }
      
      public function get terrain() : TerrainActor
      {
         return this._terrain;
      }
      
      public function get world() : World
      {
         return this._world;
      }
      
      public function get waveCount() : uint
      {
         return this._waveCount;
      }
      
      public function get zeroGround() : Number
      {
         return this._zeroGround;
      }
   }
}

