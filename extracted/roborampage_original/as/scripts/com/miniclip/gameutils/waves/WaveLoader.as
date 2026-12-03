package com.miniclip.gameutils.waves
{
   import com.miniclip.gameutils.LevelLoader;
   import com.miniclip.scrapattack.utils.NumberUtils;
   import com.miniclip.scrapattack.utils.WaveCreator;
   import com.miniclip.scrapattack.utils.WaveFlags;
   import flash.system.ApplicationDomain;
   
   public class WaveLoader extends LevelLoader
   {
      
      private var _waves:Vector.<Wave> = new Vector.<Wave>();
      
      private var _waveCreator:WaveCreator = new WaveCreator();
      
      public function WaveLoader(param1:ApplicationDomain = null)
      {
         super(param1);
      }
      
      override protected function notifyCompleteEvent() : void
      {
         this.buildWaves();
         super.notifyCompleteEvent();
      }
      
      private function buildWaves() : void
      {
         var _loc1_:uint = 0;
         var _loc2_:int = 0;
         var _loc3_:Object = null;
         var _loc4_:Wave = null;
         if(_levelData.waves)
         {
            _loc1_ = uint(_levelData.waves.length);
            _loc2_ = 0;
            while(_loc2_ < _loc1_)
            {
               _loc3_ = _levelData.waves[_loc2_];
               _loc4_ = this.buildWave(_loc3_);
               if(_loc4_)
               {
                  this._waves.push(_loc4_);
               }
               _loc2_++;
            }
         }
      }
      
      private function buildWave(param1:Object) : Wave
      {
         var _loc2_:Wave = null;
         var _loc4_:int = 0;
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc7_:uint = 0;
         var _loc8_:Vector.<uint> = null;
         var _loc9_:uint = 0;
         var _loc10_:Boolean = false;
         var _loc11_:WaveFlags = null;
         var _loc12_:Number = NaN;
         var _loc13_:String = null;
         var _loc14_:String = null;
         var _loc15_:uint = 0;
         var _loc16_:int = 0;
         var _loc17_:Object = null;
         var _loc18_:WaveItem = null;
         var _loc3_:int = 0;
         if(param1.type)
         {
            _loc3_ = int(param1.type);
         }
         switch(_loc3_)
         {
            case 1:
            case 2:
               _loc4_ = 0;
               if(param1.duration is Number)
               {
                  _loc4_ = int(param1.duration) * 1000;
               }
               _loc5_ = 0;
               if(param1.requiredSize)
               {
                  _loc5_ = Number(param1.requiredSize);
               }
               _loc2_ = new Wave(_loc3_,_loc4_,new Vector.<WaveItem>(),_loc5_);
               if(param1.items)
               {
                  _loc15_ = uint(param1.items.length);
                  _loc16_ = 0;
                  while(_loc16_ < _loc15_)
                  {
                     _loc17_ = param1.items[_loc16_];
                     _loc18_ = this.buildWaveItem(_loc17_);
                     _loc2_.items.push(_loc18_);
                     _loc16_++;
                  }
               }
               break;
            case 3:
               _loc6_ = 1;
               if(param1.difficulty)
               {
                  _loc6_ = Number(param1.difficulty);
               }
               _loc7_ = NumberUtils.bin2uint(param1.enemies);
               _loc8_ = this._waveCreator.getEnemyLevelsFromString(param1.enemies);
               _loc9_ = NumberUtils.bin2uint(param1.weapons);
               _loc10_ = false;
               if(param1.health)
               {
                  _loc10_ = Boolean(param1.health);
               }
               _loc11_ = new WaveFlags(_loc7_,_loc8_,_loc9_,_loc10_);
               _loc2_ = this._waveCreator.createRandomWave(_loc6_,_loc11_);
               if(param1.requiredSize)
               {
                  _loc2_.requiredSize = Number(param1.requiredSize);
               }
               break;
            case 4:
               _loc12_ = 10;
               if(param1.junkCount)
               {
                  _loc12_ = Number(param1.junkCount);
               }
               _loc2_ = this._waveCreator.createJunkWave(_loc12_);
               if(param1.requiredSize)
               {
                  _loc2_.requiredSize = Number(param1.requiredSize);
               }
               break;
            case 5:
               _loc6_ = 1;
               if(param1.difficulty)
               {
                  _loc6_ = Number(param1.difficulty);
               }
               _loc10_ = false;
               if(param1.health)
               {
                  _loc10_ = Boolean(param1.health);
               }
               _loc9_ = NumberUtils.bin2uint(param1.weapons);
               _loc13_ = "11111";
               if(param1.bossweapons)
               {
                  _loc13_ = param1.bossweapons;
               }
               _loc2_ = this._waveCreator.createBossWave(_loc6_,_loc13_,_loc9_,_loc10_);
               if(param1.requiredSize)
               {
                  _loc2_.requiredSize = Number(param1.requiredSize);
               }
               break;
            case 6:
               _loc14_ = "";
               if(param1.text)
               {
                  _loc14_ = param1.text;
               }
               _loc2_ = this._waveCreator.createSuccessWave(_loc14_);
         }
         return _loc2_;
      }
      
      private function buildWaveItem(param1:Object) : WaveItem
      {
         var _loc2_:uint = param1.time != null ? uint(uint(param1.time) * 1000) : 0;
         var _loc3_:String = param1.type ? String(param1.type) : "";
         var _loc4_:* = param1.details ? param1.details : null;
         var _loc5_:Boolean = param1.required is Boolean ? Boolean(param1.required) : false;
         return new WaveItem(_loc2_,_loc3_,_loc4_,_loc5_);
      }
      
      public function get waves() : Vector.<Wave>
      {
         return this._waves;
      }
   }
}

