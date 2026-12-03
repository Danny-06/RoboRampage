package com.miniclip.scrapattack.utils
{
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.events.AssetMessage;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.gameutils.waves.Wave;
   import com.miniclip.gameutils.waves.WaveItem;
   import com.miniclip.gameutils.waves.WavePlayer;
   import com.miniclip.gameutils.waves.WavePlayerEvent;
   import com.miniclip.gameutils.waves.WaveTypes;
   import com.miniclip.scrapattack.actors.ActorIDs;
   import com.miniclip.scrapattack.actors.BonusActor;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.Debris;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.blimps.Blimp;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperActor;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSaw;
   import com.miniclip.scrapattack.actors.junk.JunkRobot;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.gadgets.TazerRay;
   import com.miniclip.scrapattack.hud.HUD;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.utils.Dictionary;
   
   public class WaveManager extends EventDispatcher
   {
      
      public static const WAVE_START:String = "wave_start";
      
      private var _world:World;
      
      private var _wavePlayer:WavePlayer;
      
      private var _requiredWaveItems:Vector.<WaveItem>;
      
      private var _requiredActors:Dictionary;
      
      private var _enemyCount:int = 0;
      
      public var cage:CageActor;
      
      public var terrain:TerrainActor;
      
      public var heroRobot:RoboMe;
      
      public var actionZone:Rectangle;
      
      private var _currentDifficultyLevel:Number = 23;
      
      private var _robotFactory:RobotFactory;
      
      private var _waveCreator:WaveCreator;
      
      private var _maxEnemyCount:int;
      
      private var _gameHUD:HUD;
      
      public function WaveManager(param1:World, param2:HUD, param3:RobotFactory, param4:WavePlayer, param5:WaveCreator, param6:int)
      {
         super();
         this._world = param1;
         this._world.addEventListener(Event.REMOVED,this.handleWorldEvent,false,0,true);
         this._waveCreator = param5;
         this._wavePlayer = param4;
         this._wavePlayer.addEventListener(WavePlayerEvent.SPAWN,this.handleSpawnEvent);
         this._robotFactory = param3;
         this._maxEnemyCount = param6;
         this._gameHUD = param2;
      }
      
      public function destroy() : void
      {
         this.pause();
         this._world.removeEventListener(Event.REMOVED,this.handleWorldEvent);
         this._waveCreator = null;
         this._wavePlayer.removeEventListener(WavePlayerEvent.SPAWN,this.handleSpawnEvent);
         this._wavePlayer.removeEventListener(WavePlayerEvent.WAVE_FINISHED,this.handleWaveFinished);
         this._wavePlayer = null;
         this._world = null;
         this._robotFactory = null;
      }
      
      public function update() : void
      {
         if(this._enemyCount >= this._maxEnemyCount)
         {
            this.pause();
         }
         else
         {
            this.resume();
         }
      }
      
      public function start() : void
      {
         this._wavePlayer.addEventListener(WavePlayerEvent.WAVE_FINISHED,this.handleWaveFinished);
         this._wavePlayer.start();
         this.buildRequirementList();
         this.dispatchStartWaveEvent();
      }
      
      public function pause() : void
      {
         this._wavePlayer.pause();
      }
      
      public function resume() : void
      {
         this._wavePlayer.resume();
      }
      
      private function nextWave() : void
      {
         if(this._wavePlayer.currentWave == this._wavePlayer.lastWave)
         {
            this.createRandomWaveSet();
         }
         this._world.addEventListener(Event.REMOVED,this.handleWorldEvent,false,0,true);
         this._wavePlayer.nextWave();
         this.buildRequirementList();
         this.dispatchStartWaveEvent();
      }
      
      private function createRandomWaveSet() : void
      {
         var _loc1_:uint = 5;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_)
         {
            this._wavePlayer.addWave(this._waveCreator.createRandomWave(this._currentDifficultyLevel,new WaveFlags()));
            this._currentDifficultyLevel += 1;
            _loc2_++;
         }
         this._wavePlayer.addWave(this._waveCreator.createBossWave(this._currentDifficultyLevel,"11111",WaveFlags.WEAPONS_BITS_ALL,false));
         this._wavePlayer.addWave(this._waveCreator.createSuccessWave("Well Done!"));
      }
      
      private function dispatchStartWaveEvent() : void
      {
         dispatchEvent(new Event(WAVE_START));
      }
      
      private function buildRequirementList() : void
      {
         var _loc4_:WaveItem = null;
         this._requiredActors = new Dictionary();
         this._enemyCount = 0;
         this._requiredWaveItems = new Vector.<WaveItem>();
         var _loc1_:Vector.<WaveItem> = this._wavePlayer.currentWave.items;
         var _loc2_:uint = _loc1_.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = _loc1_[_loc3_];
            if(_loc4_.required)
            {
               this._requiredWaveItems.push(_loc4_);
            }
            _loc3_++;
         }
      }
      
      private function removeRequiredActor(param1:Actor) : void
      {
         var _loc2_:WaveItem = this._requiredActors[param1];
         var _loc3_:int = this._requiredWaveItems.indexOf(_loc2_);
         if(_loc3_ > -1)
         {
            this._requiredWaveItems.splice(_loc3_,1);
            delete this._requiredActors[param1];
            if(param1 is EnemyRobot)
            {
               --this._enemyCount;
            }
         }
         if(this._wavePlayer)
         {
            if(this._requiredWaveItems.length < 1 && this._wavePlayer.currentWave.type != WaveTypes.TIMED)
            {
               this.nextWave();
            }
         }
      }
      
      private function spawnWaveItem(param1:WaveItem) : void
      {
         var _loc2_:int = 0;
         var _loc3_:Actor = null;
         var _loc4_:int = 0;
         switch(param1.type)
         {
            case WaveItem.TYPE_ACTOR:
               _loc3_ = this.createActor(param1);
               if(_loc3_)
               {
                  if(param1.required)
                  {
                     this._requiredActors[_loc3_] = param1;
                     if(_loc3_ is EnemyRobot)
                     {
                        ++this._enemyCount;
                     }
                  }
                  this._world.addActor(_loc3_);
               }
               break;
            case WaveItem.TYPE_TEXT:
               _loc2_ = param1.details.duration != null ? int(param1.details.duration) : 5;
               this._world.requestMessage(new TextMessage(_loc2_,param1.details.title,param1.details.subtitle));
               break;
            case WaveItem.TYPE_ASSET:
               _loc2_ = param1.details.duration != null ? int(param1.details.duration) : 5;
               this._world.requestMessage(new AssetMessage(_loc2_,param1.details.name));
               break;
            case WaveItem.TYPE_SOUND:
               if(param1.details.action == "stop")
               {
                  this._world.requestMessage(new SoundMessage(SoundMessage.SOUND_STOP,0,param1.details.id,0));
               }
               else
               {
                  _loc4_ = param1.details.delay ? int(param1.details.delay) : -1;
                  this._world.requestMessage(new SoundMessage(SoundMessage.SOUND,0,param1.details.id,0,_loc4_));
               }
         }
      }
      
      private function createActor(param1:WaveItem) : Actor
      {
         var _loc2_:Number = NaN;
         var _loc3_:int = 0;
         var _loc4_:Actor = null;
         var _loc6_:int = 0;
         var _loc7_:Actor = null;
         var _loc8_:Boolean = false;
         var _loc9_:String = null;
         var _loc10_:Actor = null;
         var _loc11_:String = null;
         var _loc12_:Boolean = false;
         var _loc5_:String = param1.details.actor;
         if(param1.details)
         {
            if(param1.details.bonus is Object)
            {
               _loc8_ = true;
               if(param1.details.bonus.probability is Number)
               {
                  if(Math.random() > param1.details.bonus.probability)
                  {
                     _loc8_ = false;
                  }
               }
               if(_loc8_)
               {
                  _loc4_ = this.createActor(new WaveItem(0,param1.details.bonus.actor,param1.details.bonus.details,false));
               }
            }
         }
         switch(_loc5_)
         {
            case ActorIDs.BOSS:
               _loc2_ = Math.random() > 0.5 ? 1 : 0;
               _loc9_ = "0001";
               _loc3_ = 1;
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.weapons is String)
                  {
                     _loc9_ = param1.details.weapons;
                  }
                  if(param1.details.level is Number)
                  {
                     _loc3_ = int(param1.details.level);
                  }
               }
               _loc7_ = this.addBoss(_loc2_,_loc9_,_loc3_,_loc4_);
               break;
            case ActorIDs.INSANE_SAW:
               _loc2_ = Math.random() > 0.5 ? 1 : 0;
               _loc3_ = 1;
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.level is Number)
                  {
                     _loc3_ = int(param1.details.level);
                  }
               }
               _loc7_ = this.addInsaneSaw(_loc2_,_loc3_,_loc4_);
               break;
            case ActorIDs.CRAZY_GUN:
               _loc2_ = Math.random() > 0.5 ? 1 : 0;
               _loc3_ = 1;
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.level is Number)
                  {
                     _loc3_ = int(param1.details.level);
                  }
               }
               _loc7_ = this.addCrazyGun(_loc2_,_loc3_,_loc4_);
               break;
            case ActorIDs.BLIMP:
               _loc2_ = Math.random() > 0.5 ? 1 : 0;
               _loc3_ = 1;
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.level is Number)
                  {
                     _loc3_ = int(param1.details.level);
                  }
               }
               _loc7_ = this.addBlimp(_loc2_,_loc3_,_loc4_);
               break;
            case ActorIDs.DRONE_BOPPER:
               _loc2_ = Math.random() > 0.5 ? 1 : 0;
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.cargo is Object)
                  {
                     _loc12_ = false;
                     if(param1.details.cargo.details.required)
                     {
                        _loc12_ = Boolean(param1.details.cargo.details.required);
                     }
                     _loc10_ = this.createActor(new WaveItem(0,param1.details.cargo.actor,param1.details.cargo.details,_loc12_));
                  }
               }
               _loc7_ = this.addDroneBopper(_loc2_,_loc4_,_loc10_);
               break;
            case ActorIDs.JUNK:
               _loc2_ = Math.random();
               _loc11_ = param1.details.type;
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
               }
               _loc7_ = this.addJunk(_loc2_,_loc11_);
               break;
            case ActorIDs.WEAPON_ENABLER:
               _loc2_ = Math.random();
               _loc6_ = int(Math.floor(Math.random() * 4));
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.weaponID is Number)
                  {
                     _loc6_ = int(param1.details.weaponID);
                  }
               }
               _loc7_ = this.addWeaponEnabler(_loc2_,_loc6_);
               break;
            case ActorIDs.WEAPON_UPGRADE:
               _loc2_ = Math.random();
               _loc6_ = int(Math.floor(Math.random() * 4));
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
                  if(param1.details.weaponID is Number)
                  {
                     _loc6_ = int(param1.details.weaponID);
                  }
               }
               _loc7_ = this.addWeaponUpgrade(_loc2_,_loc6_);
               break;
            case ActorIDs.HEALTH_PACK:
               _loc2_ = Math.random();
               if(param1.details)
               {
                  if(param1.details.x is Number)
                  {
                     _loc2_ = Number(param1.details.x);
                  }
               }
               _loc7_ = this.addHealthPack(_loc2_);
               break;
            default:
               throw "WaveManager::createActor - Unknown ActorID: " + _loc5_;
         }
         return _loc7_;
      }
      
      private function addInsaneSaw(param1:Number, param2:int, param3:Actor = null) : InsaneSaw
      {
         if(!this.terrain || !this.heroRobot)
         {
            return null;
         }
         var _loc4_:Point = new Point();
         var _loc5_:Point = new Point();
         this.changePositionAndVelocity(param1,_loc4_,_loc5_);
         var _loc6_:int = param1 == 1 ? -1 : 1;
         var _loc7_:InsaneSaw = this._robotFactory.createInsaneSaw(this.terrain,_loc6_,param2,param3);
         _loc7_.target = this.heroRobot;
         _loc7_.setPosition(_loc4_);
         _loc7_.setLinearVelocity(_loc5_);
         return _loc7_;
      }
      
      private function addCrazyGun(param1:Number, param2:int, param3:Actor = null) : CrazyGun
      {
         if(!this.terrain || !this.heroRobot)
         {
            return null;
         }
         var _loc4_:Point = new Point();
         var _loc5_:Point = new Point();
         this.changePositionAndVelocity(param1,_loc4_,_loc5_);
         var _loc6_:CrazyGun = this._robotFactory.createCrazyGun(this.terrain,this.cage,param2,param3);
         _loc6_.target = this.heroRobot;
         _loc6_.setPosition(_loc4_);
         _loc6_.setLinearVelocity(_loc5_);
         return _loc6_;
      }
      
      private function changePositionAndVelocity(param1:Number, param2:Point, param3:Point) : void
      {
         var _loc4_:Number = this.cage.rectangle.left - this.cage.blockWidth + (this.cage.rectangle.width + this.cage.blockWidth * 2) * param1;
         var _loc5_:Number = this.terrain.surface.getElevationAt(_loc4_);
         param2.x = _loc4_;
         param2.y = _loc5_ + this.terrain.position.y - 2;
         if(param1 == 0 || param1 == 1)
         {
            param2.x = param1 == 0 ? _loc4_ + this.cage.blockWidth / 2 : _loc4_ - this.cage.blockWidth / 2;
            param2.y -= this.cage.blockWidth;
            param3.x = param1 == 0 ? this.cage.blockWidth * 0.4 : -this.cage.blockWidth * 0.4;
            param3.y = 0;
         }
      }
      
      private function addBoss(param1:Number, param2:String, param3:int, param4:Actor = null) : BossActor
      {
         if(!this.terrain || !this.heroRobot)
         {
            return null;
         }
         var _loc5_:int = param1 == 0 ? 1 : -1;
         param1 = this.cage.rectangle.left - this.cage.blockWidth + (this.cage.rectangle.width + this.cage.blockWidth * 2) * param1;
         var _loc6_:uint = NumberUtils.bin2uint(param2);
         var _loc7_:BossActor = this._robotFactory.createBoss(this.terrain,this.cage,_loc6_,param3,param4);
         var _loc8_:Number = this.terrain.position.y + this.terrain.surface.highestElevation - 20;
         _loc7_.setPosition(new Point(param1,_loc8_));
         _loc7_.target = this.heroRobot;
         _loc7_.orientation = _loc5_;
         return _loc7_;
      }
      
      private function addBlimp(param1:Number, param2:int, param3:Actor = null) : Blimp
      {
         if(!this.terrain || !this.heroRobot)
         {
            return null;
         }
         var _loc4_:int = param1 == 0 ? 1 : -1;
         param1 = this.cage.rectangle.left - this.cage.blockWidth + (this.cage.rectangle.width + this.cage.blockWidth * 2) * param1;
         var _loc5_:Blimp = this._robotFactory.createBlimp(this.terrain,this.actionZone,param2,param3);
         var _loc6_:Number = Math.max(this.actionZone.top + 3,this.cage.rectangle.top + 1);
         _loc5_.setPosition(new Point(param1,_loc6_));
         _loc5_.target = this.heroRobot;
         _loc5_.orientation = _loc4_;
         return _loc5_;
      }
      
      private function addDroneBopper(param1:Number, param2:Actor = null, param3:Actor = null) : DroneBopperActor
      {
         if(!this.terrain || !this.heroRobot)
         {
            return null;
         }
         var _loc4_:int = param1 == 0 ? 1 : -1;
         param1 = this.cage.rectangle.left - this.cage.blockWidth + (this.cage.rectangle.width + this.cage.blockWidth * 2) * param1;
         var _loc5_:DroneBopperActor = this._robotFactory.createDroneBopper(this.terrain,param2,param3);
         var _loc6_:Number = Math.max(this.actionZone.top + 3,this.cage.rectangle.top + 1);
         _loc5_.setPosition(new Point(param1,_loc6_));
         _loc5_.target = this.heroRobot;
         _loc5_.orientation = _loc4_;
         return _loc5_;
      }
      
      private function addJunk(param1:Number, param2:String) : JunkRobot
      {
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         if(!this.terrain)
         {
            return null;
         }
         var _loc3_:Number = Math.random();
         if(_loc3_ < 0.9)
         {
            _loc6_ = this.terrain.surface.lowestElevation;
            _loc7_ = this.terrain.surface.lowestElevationPoint.x;
            param1 = Math.max(this.cage.rectangle.left,_loc7_);
            param1 = Math.min(this.cage.rectangle.right,param1);
         }
         else
         {
            param1 = this.heroRobot.position.x + (Math.random() * 4 - 2);
         }
         this._gameHUD.showJunkArrow(param1);
         var _loc4_:JunkRobot = this._robotFactory.createJunk(this.terrain,param2);
         var _loc5_:Number = this.cage.rectangle.top + 3;
         _loc4_.setPosition(new Point(param1,_loc5_));
         return _loc4_;
      }
      
      private function addWeaponEnabler(param1:Number, param2:uint) : BonusActor
      {
         param1 = Math.min(0.9,Math.max(0.1,param1));
         param1 = this.cage.rectangle.left + this.cage.rectangle.width * param1;
         var _loc3_:Number = this.cage.position.y + this.cage.rectangle.top + 2;
         return this._robotFactory.createWeaponEnabler(this.heroRobot,param2,new Point(param1,_loc3_));
      }
      
      private function addWeaponUpgrade(param1:Number, param2:int) : BonusActor
      {
         param1 = Math.min(0.9,Math.max(0.1,param1));
         param1 = this.cage.rectangle.left + this.cage.rectangle.width * param1;
         var _loc3_:Number = this.cage.position.y + this.cage.rectangle.top + 2;
         return this._robotFactory.createWeaponUpgrade(this.heroRobot,param2,new Point(param1,_loc3_));
      }
      
      private function addHealthPack(param1:Number) : BonusActor
      {
         param1 = this.cage.rectangle.left + this.cage.rectangle.width * param1;
         var _loc2_:Number = this.cage.position.y + this.cage.rectangle.top + 2;
         return this._robotFactory.createHealthPack(this.heroRobot,new Point(param1,_loc2_));
      }
      
      private function handleSpawnEvent(param1:WavePlayerEvent) : void
      {
         if(!(param1.data is WaveItem))
         {
            return;
         }
         var _loc2_:WaveItem = param1.data as WaveItem;
         this.spawnWaveItem(_loc2_);
      }
      
      private function handleWorldEvent(param1:GameEvent) : void
      {
         switch(param1.type)
         {
            case Event.REMOVED:
               if(param1.data is Actor && !(param1.data is Projectile) && !(param1.data is TazerRay) && !(param1.data is Debris))
               {
                  this.removeRequiredActor(Actor(param1.data));
               }
         }
      }
      
      private function handleWaveFinished(param1:WavePlayerEvent) : void
      {
         this.nextWave();
      }
      
      public function get currentWave() : Wave
      {
         return this._wavePlayer.currentWave;
      }
   }
}

