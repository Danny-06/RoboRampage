package com.miniclip.scrapattack.utils
{
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.utils.PointUtils;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.BonusActor;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.actors.Debris;
   import com.miniclip.scrapattack.actors.blimps.Blimp;
   import com.miniclip.scrapattack.actors.blimps.BlimpBuilder;
   import com.miniclip.scrapattack.actors.blimps.BlimpConfig;
   import com.miniclip.scrapattack.actors.blimps.BlimpStateMachine;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.scrapattack.actors.bosses.BossBuilder;
   import com.miniclip.scrapattack.actors.bosses.BossConfig;
   import com.miniclip.scrapattack.actors.bosses.BossStateMachine;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGunBuilder;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGunConfig;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGunStateMachine;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperActor;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperBuilder;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperStateMachine;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSaw;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSawBuilder;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSawStateMachine;
   import com.miniclip.scrapattack.actors.insanesaw.SawConfig;
   import com.miniclip.scrapattack.actors.junk.JunkBuilder;
   import com.miniclip.scrapattack.actors.junk.JunkRobot;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.actors.robome.RoboMeBuilder;
   import com.miniclip.scrapattack.actors.robome.RoboMeStateMachine;
   import com.miniclip.scrapattack.bonus.BonusCommand;
   import com.miniclip.scrapattack.bonus.HealthBonusCommand;
   import com.miniclip.scrapattack.bonus.WeaponEnablerBonusCommand;
   import com.miniclip.scrapattack.bonus.WeaponUpgradeBonusCommand;
   import com.miniclip.scrapattack.configs.FlyingConfig;
   import com.miniclip.scrapattack.configs.JumpConfig;
   import com.miniclip.scrapattack.configs.MotionConfig;
   import com.miniclip.scrapattack.controllers.HeroController;
   import com.miniclip.scrapattack.gadgets.JetPack;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class RobotFactory
   {
      
      private static var _instance:RobotFactory;
      
      private var _partFactory:RobotPartFactory;
      
      private var _blimpBuilder:BlimpBuilder;
      
      private var _crazyGunBuilder:CrazyGunBuilder;
      
      private var _insaneSawBuilder:InsaneSawBuilder;
      
      public function RobotFactory(param1:RobotPartFactory)
      {
         super();
         this._partFactory = param1;
      }
      
      public function destroy() : void
      {
         if(this._blimpBuilder)
         {
            this._blimpBuilder.destroy();
         }
         this._blimpBuilder = null;
         if(this._crazyGunBuilder)
         {
            this._crazyGunBuilder.destroy();
         }
         this._crazyGunBuilder = null;
         if(this._insaneSawBuilder)
         {
            this._insaneSawBuilder.destroy();
         }
         this._insaneSawBuilder = null;
         this._partFactory = null;
      }
      
      public function createRoboMe(param1:TerrainActor) : RoboMe
      {
         var _loc2_:RoboMeBuilder = new RoboMeBuilder(param1.world,this);
         var _loc3_:MotionConfig = new MotionConfig();
         _loc3_.walkSpeed = GlobalSettings.roboMeWalkSpeed * _loc2_.scale;
         _loc3_.runSpeed = GlobalSettings.roboMeWalkSpeed * _loc2_.scale;
         var _loc4_:JumpConfig = new JumpConfig();
         _loc4_.speed = GlobalSettings.roboMeJumpSpeed * _loc2_.scale;
         _loc4_.airwalkRatio = GlobalSettings.roboMeAirwalkRatio;
         var _loc5_:HeroController = new HeroController();
         var _loc6_:RoboMeStateMachine = new RoboMeStateMachine();
         var _loc7_:RoboMe = new RoboMe(_loc2_,_loc5_,_loc3_,_loc4_,_loc6_);
         _loc7_.health = GlobalSettings.roboMeDefaultHealth;
         _loc7_.terrain = param1;
         return _loc7_;
      }
      
      public function createInsaneSaw(param1:TerrainActor, param2:int, param3:int, param4:Actor) : InsaneSaw
      {
         var _loc5_:InsaneSaw = null;
         var _loc6_:InsaneSawBuilder = this.getInsaneSawBuilder(param1.world);
         var _loc7_:MotionConfig = new MotionConfig();
         _loc7_.walkSpeed += 0.1 * param3 / 5;
         _loc7_.runSpeed += 0.1 * param3 / 5;
         var _loc8_:SawConfig = new SawConfig(param3);
         _loc8_.chargingThreshold = GlobalSettings.insaneSawChargingThreshold;
         _loc8_.followingThreshold = GlobalSettings.insaneSawFollowingThreshold;
         _loc8_.sawDamage = GlobalSettings.insaneSawDamage;
         _loc5_ = new InsaneSaw(param1,_loc6_,_loc7_,_loc8_,new InsaneSawStateMachine(),param4);
         _loc5_.health = GlobalSettings.insaneSawDefaultHealth;
         return _loc5_;
      }
      
      public function createCrazyGun(param1:TerrainActor, param2:CageActor, param3:int, param4:Actor) : CrazyGun
      {
         var _loc5_:CrazyGun = null;
         var _loc6_:CrazyGunBuilder = this.getCrazyGunBuilder(param1.world);
         var _loc7_:MotionConfig = new MotionConfig();
         _loc7_.walkSpeed *= 1.5;
         _loc7_.runSpeed *= 1.5;
         var _loc8_:CrazyGunConfig = new CrazyGunConfig(param3);
         _loc5_ = new CrazyGun(param1,param2,_loc6_,_loc7_,_loc8_,new CrazyGunStateMachine(),param4);
         _loc5_.health = GlobalSettings.crazyGunDefaultHealth;
         return _loc5_;
      }
      
      public function createBlimp(param1:TerrainActor, param2:Rectangle, param3:int, param4:Actor) : Blimp
      {
         var _loc5_:Blimp = null;
         var _loc6_:BlimpBuilder = this.getBlimpBuilder(param1.world);
         var _loc7_:FlyingConfig = new FlyingConfig();
         _loc7_.stabilizationTorque = GlobalSettings.flyingRobotStabilizationTorque;
         var _loc8_:BlimpConfig = new BlimpConfig(param3);
         _loc5_ = new Blimp(param1,param2,_loc6_,_loc8_,_loc7_,new BlimpStateMachine(),param4);
         _loc5_.health = GlobalSettings.blimpDefaultHealth;
         return _loc5_;
      }
      
      public function createBoss(param1:TerrainActor, param2:CageActor, param3:uint, param4:int, param5:Actor) : BossActor
      {
         var _loc6_:BossActor = null;
         var _loc7_:BossBuilder = new BossBuilder(param1.world,this);
         var _loc8_:int = Math.floor(param4 / 10);
         _loc8_ = Math.max(_loc8_,1);
         _loc8_ = Math.min(_loc8_,5);
         var _loc9_:BossConfig = new BossConfig(_loc8_);
         _loc6_ = new BossActor(param1,param2,_loc7_,_loc9_,new BossStateMachine(param3),param5,this);
         _loc6_.health = GlobalSettings.bossDefaultHealth;
         return _loc6_;
      }
      
      public function createDroneBopper(param1:TerrainActor, param2:Actor, param3:Actor) : DroneBopperActor
      {
         var _loc4_:DroneBopperActor = null;
         var _loc5_:DroneBopperBuilder = new DroneBopperBuilder(param1.world,this);
         var _loc6_:FlyingConfig = new FlyingConfig();
         _loc6_.stabilizationTorque = GlobalSettings.flyingRobotStabilizationTorque;
         _loc4_ = new DroneBopperActor(param1,_loc5_,_loc6_,new DroneBopperStateMachine(),param2,param3);
         _loc4_.health = GlobalSettings.droneDefaultHealth;
         return _loc4_;
      }
      
      public function createJunk(param1:TerrainActor, param2:String) : JunkRobot
      {
         var _loc3_:JunkRobot = null;
         var _loc4_:JunkBuilder = new JunkBuilder(param1.world);
         _loc3_ = new JunkRobot(param1,_loc4_,param2);
         _loc3_.health = GlobalSettings.junkDefaultHealth;
         _loc3_.setAngle(Math.random() * 360);
         return _loc3_;
      }
      
      public function createDebris(param1:String, param2:World, param3:TerrainActor, param4:Vector.<b2FixtureDef>, param5:Point, param6:Point, param7:Number, param8:Number = 0) : Debris
      {
         var _loc9_:Number = GlobalSettings.debrisMinimumLifeSpan;
         var _loc10_:Number = GlobalSettings.debrisMinimumThreshold;
         if(!PointUtils.isValid(param5))
         {
            throw "Error. Attempt to create a Debris object with an invalid position.";
         }
         if(!PointUtils.isValid(param6))
         {
            throw "Error. Attempt to create a Debris object with an invalid velocity.";
         }
         return new Debris(param1,param2,param3,param4,param5,param6,param7,param8,_loc9_,_loc10_);
      }
      
      public function createJetPack() : JetPack
      {
         return new JetPack(GlobalSettings.jetpackImpulse,GlobalSettings.jetpackFuelMax,GlobalSettings.jetpackFuelMax,GlobalSettings.jetpackFuelConsumption,GlobalSettings.jetpackFuelRegeneration);
      }
      
      public function createWeaponEnabler(param1:RoboMe, param2:int, param3:Point) : BonusActor
      {
         var _loc4_:Array = ["BonusMiniGun","BonusBazooka","BonusFlamethrower","BonusTazer"];
         var _loc5_:BonusCommand = new WeaponEnablerBonusCommand(param1,param2);
         return new BonusActor(param1.terrain,_loc5_,param3,1,-1,_loc4_[param2]);
      }
      
      public function createWeaponUpgrade(param1:RoboMe, param2:int, param3:Point) : BonusActor
      {
         var _loc4_:String = "BonusWeaponUpgrade";
         var _loc5_:Array = ["BonusMiniGun","BonusBazooka","BonusFlamethrower","BonusTazer"];
         if(param2 >= 0)
         {
            _loc4_ = _loc5_[param2];
         }
         var _loc6_:BonusCommand = new WeaponUpgradeBonusCommand(param1,param2);
         return new BonusActor(param1.terrain,_loc6_,param3,1,-1,_loc4_);
      }
      
      public function createHealthPack(param1:RoboMe, param2:Point) : BonusActor
      {
         var _loc3_:BonusCommand = new HealthBonusCommand(param1,GlobalSettings.roboMeDefaultHealth);
         return new BonusActor(param1.terrain,_loc3_,param2,1,-1,"BonusHealth");
      }
      
      private function getBlimpBuilder(param1:World) : BlimpBuilder
      {
         if(this._blimpBuilder)
         {
            if(this._blimpBuilder.world == param1)
            {
               return this._blimpBuilder;
            }
         }
         this._blimpBuilder = new BlimpBuilder(param1,this);
         return this._blimpBuilder;
      }
      
      private function getInsaneSawBuilder(param1:World) : InsaneSawBuilder
      {
         if(this._insaneSawBuilder)
         {
            if(this._insaneSawBuilder.world == param1)
            {
               return this._insaneSawBuilder;
            }
         }
         this._insaneSawBuilder = new InsaneSawBuilder(param1,this);
         return this._insaneSawBuilder;
      }
      
      private function getCrazyGunBuilder(param1:World) : CrazyGunBuilder
      {
         if(this._crazyGunBuilder)
         {
            if(this._crazyGunBuilder.world == param1)
            {
               return this._crazyGunBuilder;
            }
         }
         this._crazyGunBuilder = new CrazyGunBuilder(param1,this);
         return this._crazyGunBuilder;
      }
      
      public function get partFactory() : RobotPartFactory
      {
         return this._partFactory;
      }
   }
}

