package com.miniclip.scrapattack.utils
{
   import com.miniclip.box2dgame.events.GameMessage;
   import com.miniclip.box2dgame.events.SoundMessage;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.gameutils.waves.Wave;
   import com.miniclip.gameutils.waves.WaveItem;
   import com.miniclip.gameutils.waves.WaveTypes;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.ActorIDs;
   import flash.utils.Dictionary;
   
   public class WaveCreator
   {
      
      private var _enemiesHealth:Dictionary;
      
      private var _weaponDamageUnits:Vector.<uint>;
      
      private var _junkTypes:Array;
      
      public function WaveCreator()
      {
         super();
         this._enemiesHealth = new Dictionary();
         this._enemiesHealth[WaveFlags.ENEMY_BITS_INSANE_SAW] = GlobalSettings.insaneSawDefaultHealth;
         this._enemiesHealth[WaveFlags.ENEMY_BITS_BLIMP] = GlobalSettings.blimpDefaultHealth;
         this._enemiesHealth[WaveFlags.ENEMY_BITS_CRAZY_GUN] = GlobalSettings.crazyGunDefaultHealth;
         this._enemiesHealth[WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW] = 50 + GlobalSettings.insaneSawDefaultHealth;
         this._enemiesHealth[WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN] = 50 + GlobalSettings.crazyGunDefaultHealth;
         this._enemiesHealth[WaveFlags.ENEMY_BITS_JUNK_ENEMY] = 10;
         this._weaponDamageUnits = new Vector.<uint>();
         this._weaponDamageUnits[ActorIDs.WEAPON_MINIGUN] = 500;
         this._weaponDamageUnits[ActorIDs.WEAPON_BAZOOKA] = 500;
         this._weaponDamageUnits[ActorIDs.WEAPON_FLAMETHROWER] = 500;
         this._weaponDamageUnits[ActorIDs.WEAPON_TAZER] = 500;
         this._junkTypes = ["junkMonkey","junkMonsterTruck","junkAgeOfSpeed","junkJetSki","junkMotocross","airShow"];
      }
      
      public function createWaitingWave() : Wave
      {
         var _loc1_:Wave = new Wave(WaveTypes.TIMED,1000,new Vector.<WaveItem>(),0);
         var _loc2_:WaveItem = new WaveItem(500,ActorIDs.CRATE,{},false);
         _loc1_.items.push(_loc2_);
         return _loc1_;
      }
      
      public function createJunkWave(param1:Number) : Wave
      {
         var _loc5_:Number = NaN;
         var _loc2_:Wave = new Wave(WaveTypes.TIMED,0,new Vector.<WaveItem>(),0);
         _loc2_.items.push(new WaveItem(0,"text",{
            "duration":2,
            "title":"Junk drop!"
         },false));
         var _loc3_:Number = 2;
         var _loc4_:Number = 2;
         var _loc6_:uint = 0;
         while(_loc6_ < param1)
         {
            _loc5_ = 0.3 + Math.random() * 0.5;
            _loc2_.items.push(this.createRandomJunkItem(_loc3_ * 1000,false));
            _loc3_ += _loc4_ * Math.random();
            _loc6_++;
         }
         _loc2_.duration = _loc3_ * 1000;
         return _loc2_;
      }
      
      private function createRandomJunkItem(param1:uint, param2:Boolean) : WaveItem
      {
         var _loc3_:Number = Math.floor(Math.random() * this._junkTypes.length);
         return new WaveItem(param1,"actor",{
            "actor":ActorIDs.JUNK,
            "type":this._junkTypes[_loc3_]
         },param2);
      }
      
      public function createBossWave(param1:int, param2:String, param3:uint, param4:Boolean = false) : Wave
      {
         var _loc5_:Number = 200 + param1 * 40;
         var _loc6_:Wave = new Wave(WaveTypes.NORMAL,0,new Vector.<WaveItem>(),0);
         _loc6_.items.push(new WaveItem(0,WaveItem.TYPE_SOUND,{"id":"BossFightTheme"},false));
         _loc6_.items.push(new WaveItem(900,WaveItem.TYPE_SOUND,{"id":"VoiceHeavyEnemyAttacking"},false));
         _loc6_.items.push(new WaveItem(1000,WaveItem.TYPE_TEXT,{
            "duration":2,
            "title":"HEAVY ENEMY\nATTACKING!"
         },false));
         if(param4)
         {
            _loc6_.items.push(new WaveItem(2000,"actor",{
               "actor":ActorIDs.HEALTH_PACK,
               "x":0.5
            },false));
         }
         _loc6_.items.push(new WaveItem(4000,"actor",{
            "actor":ActorIDs.BOSS,
            "x":0.5,
            "level":param1,
            "weapons":param2
         },true));
         this.addRandomWeaponsToWave(_loc6_,param1,_loc5_,3,param3,true,3);
         return _loc6_;
      }
      
      public function createSuccessWave(param1:String) : Wave
      {
         var _loc2_:TextMessage = new TextMessage(3,param1,"");
         var _loc3_:Wave = this.createMessageWave(_loc2_,6000);
         _loc3_.items.push(new WaveItem(500,WaveItem.TYPE_SOUND,{"id":"VoiceAwesome"},false));
         _loc3_.items.push(new WaveItem(5000,WaveItem.TYPE_ACTOR,{
            "actor":ActorIDs.HEALTH_PACK,
            "x":0.5
         },false));
         return _loc3_;
      }
      
      public function createMessageWave(param1:GameMessage, param2:int) : Wave
      {
         var _loc3_:Wave = new Wave(WaveTypes.TIMED,param2,new Vector.<WaveItem>(),0);
         var _loc4_:String = "";
         if(param1 is TextMessage)
         {
            _loc4_ = WaveItem.TYPE_TEXT;
         }
         if(param1 is SoundMessage)
         {
            _loc4_ = WaveItem.TYPE_SOUND;
         }
         var _loc5_:Object = {};
         switch(_loc4_)
         {
            case WaveItem.TYPE_TEXT:
               _loc5_.title = (param1 as TextMessage).title;
               _loc5_.subtitle = (param1 as TextMessage).subtitle;
               _loc5_.duration = (param1 as TextMessage).duration;
               break;
            case WaveItem.TYPE_SOUND:
               _loc5_.action = "start";
               _loc5_.duration = (param1 as SoundMessage).duration;
               _loc5_.delay = (param1 as SoundMessage).delay;
               _loc5_.id = (param1 as SoundMessage).id;
         }
         _loc3_.items.push(new WaveItem(0,_loc4_,_loc5_,false));
         return _loc3_;
      }
      
      public function createRandomWave(param1:Number, param2:WaveFlags) : Wave
      {
         var _loc3_:Number = param2.enemyBits;
         var _loc4_:Number = param2.weaponsBits;
         var _loc5_:Vector.<uint> = param2.enemyLevels;
         var _loc6_:Number = 200 + param1 * 50;
         var _loc7_:Number = 200 + param1 * 40;
         var _loc8_:Wave = new Wave(WaveTypes.NORMAL,0,new Vector.<WaveItem>(),0);
         var _loc9_:Number = 0;
         if(param2.healthPack)
         {
            _loc8_.items.push(new WaveItem(_loc9_ * 1000,"actor",{
               "actor":ActorIDs.HEALTH_PACK,
               "x":0.5
            },false));
            _loc9_ += 3;
         }
         _loc9_ = this.addRandomWeaponsToWave(_loc8_,param1,_loc7_,0,_loc4_);
         this.addRandomEnemiesToWave(_loc8_,param1,_loc6_,_loc9_,_loc3_,_loc5_);
         return _loc8_;
      }
      
      private function addRandomEnemiesToWave(param1:Wave, param2:Number, param3:Number, param4:Number, param5:Number, param6:Vector.<uint>) : void
      {
         var _loc7_:Object = null;
         var _loc12_:Number = NaN;
         var _loc13_:String = null;
         var _loc17_:Number = NaN;
         var _loc18_:Number = NaN;
         var _loc19_:int = 0;
         var _loc20_:Number = NaN;
         var _loc21_:Number = NaN;
         var _loc8_:Number = 5;
         var _loc9_:Number = 1;
         var _loc10_:Number = 20;
         var _loc11_:Number = _loc8_ - param2 * 0.1;
         _loc11_ = Math.max(_loc11_,_loc9_);
         var _loc14_:Number = param4;
         var _loc15_:Vector.<uint> = new Vector.<uint>();
         if(param5 & WaveFlags.ENEMY_BITS_BLIMP)
         {
            _loc15_.push(WaveFlags.ENEMY_BITS_BLIMP);
            _loc15_.push(WaveFlags.ENEMY_BITS_BLIMP);
         }
         if(param5 & WaveFlags.ENEMY_BITS_INSANE_SAW)
         {
            _loc15_.push(WaveFlags.ENEMY_BITS_INSANE_SAW);
            _loc15_.push(WaveFlags.ENEMY_BITS_INSANE_SAW);
         }
         if(param5 & WaveFlags.ENEMY_BITS_CRAZY_GUN)
         {
            _loc15_.push(WaveFlags.ENEMY_BITS_CRAZY_GUN);
         }
         if(param5 & WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW)
         {
            _loc15_.push(WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW);
         }
         if(param5 & WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN)
         {
            _loc15_.push(WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN);
         }
         if(param5 & WaveFlags.ENEMY_BITS_JUNK_ENEMY)
         {
            _loc15_.push(WaveFlags.ENEMY_BITS_JUNK_ENEMY);
         }
         var _loc16_:uint = 0;
         while(param3 > 0)
         {
            _loc17_ = Math.round(Math.random() * (_loc15_.length - 1));
            _loc18_ = _loc15_[_loc17_];
            _loc19_ = 5;
            _loc20_ = Math.random() > 0.5 ? 1 : 0;
            switch(_loc18_)
            {
               case WaveFlags.ENEMY_BITS_INSANE_SAW:
                  _loc19_ = int(param6[4]);
                  _loc7_ = {
                     "actor":ActorIDs.INSANE_SAW,
                     "x":_loc20_,
                     "level":_loc19_,
                     "required":true
                  };
                  break;
               case WaveFlags.ENEMY_BITS_BLIMP:
                  _loc19_ = int(param6[3]);
                  _loc7_ = {
                     "actor":ActorIDs.BLIMP,
                     "x":_loc20_,
                     "level":_loc19_,
                     "required":true
                  };
                  break;
               case WaveFlags.ENEMY_BITS_CRAZY_GUN:
                  _loc19_ = int(param6[2]);
                  _loc7_ = {
                     "actor":ActorIDs.CRAZY_GUN,
                     "x":_loc20_,
                     "level":_loc19_,
                     "required":true
                  };
                  break;
               case WaveFlags.ENEMY_BITS_DRONE_BOPPER_INSANE_SAW:
                  _loc19_ = int(param6[1]);
                  _loc7_ = {
                     "actor":ActorIDs.DRONE_BOPPER,
                     "x":_loc20_,
                     "required":true,
                     "level":_loc19_,
                     "cargo":{"details":{
                        "actor":ActorIDs.INSANE_SAW,
                        "level":_loc19_,
                        "required":true
                     }}
                  };
                  break;
               case WaveFlags.ENEMY_BITS_DRONE_BOPPER_CRAZY_GUN:
                  _loc19_ = int(param6[0]);
                  _loc7_ = {
                     "actor":ActorIDs.DRONE_BOPPER,
                     "x":_loc20_,
                     "required":true,
                     "level":_loc19_,
                     "cargo":{"details":{
                        "actor":ActorIDs.CRAZY_GUN,
                        "level":_loc19_,
                        "required":true
                     }}
                  };
                  break;
               case WaveFlags.ENEMY_BITS_JUNK_ENEMY:
                  _loc21_ = Math.floor(Math.random() * this._junkTypes.length);
                  _loc7_ = {
                     "actor":ActorIDs.JUNK,
                     "type":this._junkTypes[_loc21_],
                     "required":true
                  };
            }
            param1.items.push(new WaveItem(_loc14_ * 1000,"actor",_loc7_,_loc7_.required));
            param3 -= this._enemiesHealth[_loc18_];
            _loc16_++;
            _loc14_ += Math.random() * (1.5 * _loc11_);
         }
      }
      
      public function getEnemyLevelsFromString(param1:String) : Vector.<uint>
      {
         var _loc5_:uint = 0;
         var _loc2_:Vector.<uint> = new Vector.<uint>();
         var _loc3_:uint = uint(param1.length);
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = uint(param1.charAt(_loc4_));
            _loc2_.push(_loc5_);
            _loc4_++;
         }
         return _loc2_;
      }
      
      private function addRandomWeaponsToWave(param1:Wave, param2:Number, param3:Number, param4:Number, param5:Number, param6:Boolean = true, param7:Number = 0.5) : Number
      {
         var _loc9_:Vector.<uint> = null;
         var _loc10_:Object = null;
         var _loc11_:Number = NaN;
         var _loc12_:uint = 0;
         var _loc13_:uint = 0;
         var _loc14_:Number = NaN;
         var _loc15_:Number = NaN;
         var _loc16_:uint = 0;
         var _loc8_:Number = param4;
         if(param5 > 0)
         {
            _loc9_ = new Vector.<uint>();
            if(param5 & WaveFlags.WEAPONS_BITS_MINIGUN)
            {
               _loc9_.push(ActorIDs.WEAPON_MINIGUN);
            }
            if(param5 & WaveFlags.WEAPONS_BITS_BAZOOKA)
            {
               _loc9_.push(ActorIDs.WEAPON_BAZOOKA);
            }
            if(param5 & WaveFlags.WEAPONS_BITS_FLAMETHROWER)
            {
               _loc9_.push(ActorIDs.WEAPON_FLAMETHROWER);
            }
            if(param5 & WaveFlags.WEAPONS_BITS_TAZER)
            {
               _loc9_.push(ActorIDs.WEAPON_TAZER);
            }
            _loc12_ = 0;
            _loc13_ = param1.items.length;
            _loc8_ += 2;
            while(param3 > 0)
            {
               _loc11_ = Math.round(Math.random() * (_loc9_.length - 1));
               _loc10_ = {
                  "actor":ActorIDs.WEAPON_UPGRADE,
                  "x":0.5,
                  "weaponID":_loc9_[_loc11_]
               };
               param1.items.push(new WaveItem(_loc8_ * 1000,"actor",_loc10_,false));
               param3 -= this._weaponDamageUnits[_loc11_];
               _loc12_++;
               _loc8_ += param7;
            }
            if(param6)
            {
               _loc16_ = 0;
               while(_loc16_ < _loc12_)
               {
                  _loc14_ = _loc15_ = (_loc16_ + 1) / (_loc12_ + 1);
                  param1.items[_loc16_ + _loc13_].details.x = _loc14_;
                  _loc16_++;
               }
            }
         }
         return _loc8_;
      }
   }
}

