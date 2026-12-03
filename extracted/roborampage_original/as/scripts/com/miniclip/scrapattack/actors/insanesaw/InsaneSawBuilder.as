package com.miniclip.scrapattack.actors.insanesaw
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Collision.Shapes.b2Shape;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.box2dgame.types.RegularPolygonDefinition;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import flash.geom.Point;
   
   public class InsaneSawBuilder extends ActorBuilder
   {
      
      private var _factory:RobotFactory;
      
      public function InsaneSawBuilder(param1:World, param2:RobotFactory)
      {
         super(param1,1);
         this._factory = param2;
      }
      
      override public function destroy() : void
      {
         this._factory = null;
         super.destroy();
      }
      
      public function getTrunk(param1:b2FilterData) : b2Body
      {
         var _loc2_:b2FixtureDef = this.getHeadFixture();
         _loc2_.filter = param1;
         var _loc3_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc3_.push(_loc2_);
         return this._factory.partFactory.createTrunk(_world.world,_loc3_);
      }
      
      public function getWheel(param1:b2FilterData) : b2Body
      {
         return this._factory.partFactory.createWheel(_world.world,1,6,param1,false);
      }
      
      public function getMotor(param1:b2Body, param2:b2Body) : b2RevoluteJoint
      {
         return this._factory.partFactory.createMotor(_world.world,param1,param2,new Point(0,-0.5),new Point(0,-0.5));
      }
      
      public function buildSaw(param1:b2Body) : b2Fixture
      {
         var _loc2_:b2FixtureDef = new b2FixtureDef();
         _loc2_.density = Materials.INSANESAW_BLADE.density;
         _loc2_.restitution = Materials.INSANESAW_BLADE.restitution;
         _loc2_.friction = Materials.INSANESAW_BLADE.friction;
         _loc2_.filter.categoryBits = CategoryBits.ENEMY;
         _loc2_.filter.maskBits = CategoryBits.ALL - CategoryBits.TERRAIN - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
         _loc2_.shape = new b2CircleShape(0.5);
         var _loc3_:b2Fixture = param1.CreateFixture(_loc2_);
         this.positionSawBlade(_loc3_,1);
         return _loc3_;
      }
      
      public function positionSawBlade(param1:b2Fixture, param2:int) : void
      {
         var _loc3_:b2Shape = param1.GetShape();
         if(_loc3_ is b2CircleShape)
         {
            (_loc3_ as b2CircleShape).SetLocalPosition(new b2Vec2(param2 * 1.1,-1.7));
         }
      }
      
      public function getDebris(param1:InsaneSaw) : Vector.<Actor>
      {
         var _loc4_:Vector.<b2FixtureDef> = null;
         var _loc2_:Vector.<Actor> = new Vector.<Actor>();
         var _loc3_:Number = -param1.motorSpeed;
         _loc4_ = new Vector.<b2FixtureDef>();
         _loc4_.push(new RegularPolygonDefinition(new Point(0,0),0.5,8,Materials.INSANESAW_HEAD));
         _loc2_.push(this._factory.createDebris("WheelDebris",_world,param1.terrain,_loc4_,new Point(param1.position.x - 0.5,param1.position.y - 0.5),new Point(-_loc3_,-3),_loc3_));
         _loc4_ = new Vector.<b2FixtureDef>();
         var _loc5_:Array = [];
         _loc5_.push(new Point(0.21666666666666667,-0.35));
         _loc5_.push(new Point(-0.15,-0.35));
         _loc5_.push(new Point(-0.5166666666666667,-2.0166666666666666));
         _loc5_.push(new Point(0.05,-2.15));
         _loc5_.push(new Point(0.45,-1.4833333333333334));
         var _loc6_:b2FixtureDef = new PolygonDefinition(_loc5_,Materials.INSANESAW_HEAD);
         _loc4_.push(_loc6_);
         _loc2_.push(this._factory.createDebris("InsaneSawDebris",_world,param1.terrain,_loc4_,new Point(param1.position.x,param1.position.y - 0.1),new Point(_loc3_ * 0.25,-3),_loc3_));
         _loc4_ = new Vector.<b2FixtureDef>();
         _loc4_.push(new RegularPolygonDefinition(new Point(0,0),0.5,8,Materials.INSANESAW_HEAD));
         _loc2_.push(this._factory.createDebris("WheelDebris",_world,param1.terrain,_loc4_,new Point(param1.position.x + 0.5,param1.position.y - 0.5),new Point(_loc3_,-3),_loc3_));
         var _loc7_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc7_.push(new RegularPolygonDefinition(new Point(0,0),0.55,5,Materials.INSANESAW_BLADE));
         _loc2_.push(this._factory.createDebris("SawDebris",_world,param1.terrain,_loc7_,new Point(param1.position.x,param1.position.y - 3),new Point(-_loc3_,-2),-_loc3_ * 3,0));
         return _loc2_;
      }
      
      private function getHeadFixture() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(13 / 30,-32 / 30));
         _loc1_.push(new Point(-13 / 30,-32 / 30));
         _loc1_.push(new Point(-10 / 30,-58 / 30));
         _loc1_.push(new Point(10 / 30,-58 / 30));
         return new PolygonDefinition(_loc1_,Materials.INSANESAW_HEAD);
      }
   }
}

