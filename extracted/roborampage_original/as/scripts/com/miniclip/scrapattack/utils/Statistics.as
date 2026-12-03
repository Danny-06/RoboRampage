package com.miniclip.scrapattack.utils
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.scrapattack.GameWrapper;
   import com.miniclip.scrapattack.actors.EnemyRobot;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.terraingame.types.TerrainSurface;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   
   public class Statistics
   {
      
      private var _game:GameWrapper;
      
      private var _obj:Object;
      
      private var _tmr:Timer;
      
      private var _weaponUsage:Array;
      
      private var _startTime:Date;
      
      private var _sessionCount:uint;
      
      public function Statistics(param1:GameWrapper, param2:uint = 0)
      {
         super();
         this._game = param1;
         this._sessionCount = param2;
         this._obj = {};
         this._weaponUsage = [0,0,0,0];
         this._tmr = new Timer(1000,0);
         this._tmr.addEventListener(TimerEvent.TIMER,this.handleTimer,false,0,true);
      }
      
      public function start() : void
      {
         this._startTime = new Date();
         this._tmr.start();
         this._obj = {};
         this._weaponUsage = [0,0,0,0];
      }
      
      public function finish() : void
      {
         this._tmr.removeEventListener(TimerEvent.TIMER,this.handleTimer);
      }
      
      public function serialize() : Object
      {
         this._obj.sessionCount = this._sessionCount;
         this._obj.playerScore = uint(Math.max(0,this._game.playerScore));
         this._obj.waveCount = this._game.waveCount;
         var _loc1_:int = this._startTime.getTime();
         var _loc2_:int = new Date().getTime();
         this._obj.sessionLength = uint(Math.max(0,Math.round((_loc2_ - _loc1_) / 1000)));
         this._obj.weaponUse0 = uint(this._weaponUsage[0]);
         this._obj.weaponUse1 = uint(this._weaponUsage[1]);
         this._obj.weaponUse2 = uint(this._weaponUsage[2]);
         this._obj.weaponUse3 = uint(this._weaponUsage[3]);
         this._obj.deadRoboMeX = this.normalizeX(this._game.robome.position.x);
         this._obj.deadRoboMeY = this.normalizeY(this._game.robome.position.y);
         this._obj.endHeight = this.normalizeY(this._game.terrain.surface.highestElevation);
         this._obj.terrainData = this.getTerrainData();
         this._obj.weaponLevel0 = this._game.robome.inventory[0].upgradeLevel;
         this._obj.weaponLevel1 = this._game.robome.inventory[1].upgradeLevel;
         this._obj.weaponLevel2 = this._game.robome.inventory[2].upgradeLevel;
         this._obj.weaponLevel3 = this._game.robome.inventory[3].upgradeLevel;
         var _loc3_:Object = this.getEnemyInfo();
         this._obj.enemyCount = uint(_loc3_.enemyCount);
         this._obj.bossLevel = uint(_loc3_.bossLevel);
         this._obj.bossType = uint(_loc3_.bossType);
         return this._obj;
      }
      
      private function normalizeX(param1:Number) : int
      {
         return int(param1 * 100);
      }
      
      private function normalizeY(param1:Number) : int
      {
         return int((20 - param1) * 100);
      }
      
      private function getTerrainData() : String
      {
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc1_:Array = [];
         var _loc2_:TerrainSurface = this._game.terrain.surface;
         var _loc3_:uint = _loc2_.surfaceNodes.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = _loc2_.surfaceNodes[_loc4_];
            _loc6_ = this._obj.endHeight - this.normalizeY(_loc5_);
            _loc1_.push(_loc6_);
            _loc4_++;
         }
         return _loc1_.join(",");
      }
      
      private function getEnemyInfo() : Object
      {
         var _loc2_:BossActor = null;
         var _loc5_:Actor = null;
         var _loc6_:String = null;
         var _loc1_:Object = {};
         _loc1_.enemyCount = uint(0);
         _loc1_.bossLevel = 0;
         _loc1_.bossType = 0;
         var _loc3_:uint = this._game.world.actors.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = this._game.world.actors[_loc4_];
            if(_loc5_ is EnemyRobot)
            {
               ++_loc1_.enemyCount;
            }
            if(_loc5_ is BossActor)
            {
               _loc2_ = _loc5_ as BossActor;
            }
            _loc4_++;
         }
         if(_loc2_)
         {
            _loc1_.bossLevel = _loc2_.bossConfig.aggressiveness;
            _loc6_ = _loc2_.getPose();
            if(_loc6_.substr(0,3) == "Saw")
            {
               _loc1_.bossType = 1;
            }
            if(_loc6_.substr(0,7) == "Bazooka")
            {
               _loc1_.bossType = 2;
            }
            if(_loc6_.substr(0,3) == "Gun")
            {
               _loc1_.bossType = 3;
            }
            if(_loc6_.substr(0,5) == "Flame")
            {
               _loc1_.bossType = 4;
            }
            if(_loc6_.substr(0,4) == "Poop")
            {
               _loc1_.bossType = 5;
            }
            if(_loc6_.substr(0,6) == "Normal")
            {
               _loc1_.bossType = 5;
            }
         }
         return _loc1_;
      }
      
      private function step() : void
      {
         var _loc1_:int = 0;
         if(this._game.robome.activeInventory.length >= 4)
         {
            _loc1_ = this._game.robome.inventory.indexOf(this._game.robome.weapon);
            if(_loc1_ >= 0)
            {
               this._weaponUsage[_loc1_] += 1;
            }
         }
      }
      
      private function handleTimer(param1:TimerEvent) : void
      {
         this.step();
      }
   }
}

