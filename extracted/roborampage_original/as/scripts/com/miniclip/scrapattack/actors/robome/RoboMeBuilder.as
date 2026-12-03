package com.miniclip.scrapattack.actors.robome
{
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.types.BoxDefinition;
   import com.miniclip.box2dgame.types.CircleDefinition;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.actors.ActorIDs;
   import com.miniclip.scrapattack.gadgets.Bazooka;
   import com.miniclip.scrapattack.gadgets.BazookaAimCursor;
   import com.miniclip.scrapattack.gadgets.Flamethrower;
   import com.miniclip.scrapattack.gadgets.JetPack;
   import com.miniclip.scrapattack.gadgets.MachineGun;
   import com.miniclip.scrapattack.gadgets.Tazer;
   import com.miniclip.scrapattack.gadgets.UpgradeableGun;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.utils.getDefinitionByName;
   
   public class RoboMeBuilder extends ActorBuilder
   {
      
      private var _factory:RobotFactory;
      
      private var _aimCursor:BazookaAimCursor;
      
      public function RoboMeBuilder(param1:World, param2:RobotFactory)
      {
         super(param1,1.32);
         this._factory = param2;
      }
      
      override public function destroy() : void
      {
         this._factory = null;
         super.destroy();
      }
      
      public function getTrunk(param1:b2FilterData) : b2Body
      {
         var _loc2_:Number = scale;
         var _loc3_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         var _loc4_:CircleDefinition = new CircleDefinition(new Point(0,-1.23 * _loc2_),0.6 * _loc2_,Materials.ROBOT_BODY);
         var _loc5_:CircleDefinition = new CircleDefinition(new Point(0,-2 * _loc2_),0.6 * _loc2_,Materials.ROBOT_BODY);
         var _loc6_:Number = 1.6;
         var _loc7_:BoxDefinition = new BoxDefinition(new Rectangle(-_loc6_ / 2,-1.6,_loc6_,0.6),Materials.ROBOT_BODY);
         _loc4_.filter = param1;
         _loc5_.filter = param1;
         _loc7_.filter = param1;
         _loc3_.push(_loc5_);
         _loc3_.push(_loc4_);
         _loc3_.push(_loc7_);
         var _loc8_:b2Body = this._factory.partFactory.createTrunk(_world.world,_loc3_);
         var _loc9_:uint = _loc3_.length;
         var _loc10_:int = 0;
         while(_loc10_ < _loc9_)
         {
            _loc8_.CreateFixture(_loc3_[_loc10_]);
            _loc10_++;
         }
         return _loc8_;
      }
      
      public function getLegs(param1:b2FilterData) : b2Body
      {
         return this._factory.partFactory.createWheel(_world.world,1.2 * scale,0,param1);
      }
      
      public function getMotor(param1:b2Body, param2:b2Body) : b2RevoluteJoint
      {
         return this._factory.partFactory.createMotor(_world.world,param1,param2,new Point(0,-0.6 * scale),new Point(0,-0.6 * scale));
      }
      
      public function getJetPack() : JetPack
      {
         return this._factory.createJetPack();
      }
      
      public function getHeadFromBody(param1:b2Body) : b2Fixture
      {
         return param1.GetFixtureList();
      }
      
      public function getInventory(param1:RoboMe) : Vector.<UpgradeableGun>
      {
         var _loc4_:Vector.<UpgradeableGun> = null;
         this._aimCursor = new BazookaAimCursor(_world);
         var _loc2_:Class = getDefinitionByName("assets.MachineGun_1_AFireNozzle") as Class;
         var _loc3_:Class = getDefinitionByName("assets.Bazooka_1_AFireNozzle") as Class;
         _loc4_ = new Vector.<UpgradeableGun>();
         _loc4_[ActorIDs.WEAPON_MINIGUN] = new MachineGun(param1,new _loc2_());
         _loc4_[ActorIDs.WEAPON_BAZOOKA] = new Bazooka(param1,new _loc3_(),this._aimCursor);
         _loc4_[ActorIDs.WEAPON_FLAMETHROWER] = new Flamethrower(param1);
         _loc4_[ActorIDs.WEAPON_TAZER] = new Tazer(param1);
         _loc4_[0].upgradeToLevel(1);
         return _loc4_;
      }
      
      public function getAimCursor(param1:RoboMe) : BazookaAimCursor
      {
         return this._aimCursor;
      }
   }
}

