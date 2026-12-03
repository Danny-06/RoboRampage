package com.miniclip.scrapattack.actors.dronebopper
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import flash.geom.Point;
   
   public class DroneBopperBuilder extends ActorBuilder
   {
      
      private var _factory:RobotFactory;
      
      public function DroneBopperBuilder(param1:World, param2:RobotFactory)
      {
         this._factory = param2;
         super(param1,1);
      }
      
      override public function destroy() : void
      {
         this._factory = null;
         super.destroy();
      }
      
      public function getBody(param1:b2FilterData) : b2Body
      {
         var _loc3_:b2Body = null;
         var _loc6_:b2Fixture = null;
         var _loc8_:b2FixtureDef = null;
         var _loc2_:b2BodyDef = new b2BodyDef();
         _loc2_.type = b2Body.b2_dynamicBody;
         _loc2_.angularDamping = 10;
         _loc3_ = _world.world.CreateBody(_loc2_);
         var _loc4_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc4_.push(this.getBodyFixtureDef());
         var _loc5_:uint = _loc4_.length;
         var _loc7_:int = 0;
         while(_loc7_ < _loc5_)
         {
            _loc8_ = _loc4_[_loc7_];
            _loc8_.filter.categoryBits = param1.categoryBits;
            _loc8_.filter.maskBits = param1.maskBits;
            _loc6_ = _loc3_.CreateFixture(_loc8_);
            _loc7_++;
         }
         return _loc3_;
      }
      
      public function getDebris(param1:DroneBopperActor) : Vector.<Actor>
      {
         var _loc3_:Number = NaN;
         var _loc4_:Vector.<b2FixtureDef> = null;
         var _loc2_:Vector.<Actor> = new Vector.<Actor>();
         _loc4_ = new Vector.<b2FixtureDef>();
         var _loc5_:Array = [];
         _loc5_.push(new Point(-4 / 30,-13 / 30));
         _loc5_.push(new Point(25 / 30,-3 / 30));
         _loc5_.push(new Point(-12 / 30,27 / 30));
         _loc4_.push(new PolygonDefinition(_loc5_,Materials.BLIMP));
         _loc3_ = 1;
         _loc2_.push(this._factory.createDebris("DroneBopperDebris",_world,param1.terrain,_loc4_,param1.position.clone(),param1.linearVelocity.add(new Point(-0.5,-0.5)),_loc3_));
         _loc5_ = [];
         _loc5_.push(new Point(-25 / 30,-7 / 30));
         _loc5_.push(new Point(13 / 30,-22 / 30));
         _loc5_.push(new Point(23 / 30,0 / 30));
         _loc5_.push(new Point(-5 / 30,18 / 30));
         _loc4_.push(new PolygonDefinition(_loc5_,Materials.BLIMP));
         _loc3_ = -1;
         _loc2_.push(this._factory.createDebris("DroneBopperPropellerDebris",_world,param1.terrain,_loc4_,param1.position.clone(),param1.linearVelocity.add(new Point(0.5,-0.5)),_loc3_));
         return _loc2_;
      }
      
      private function getBodyFixtureDef() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(1.1166666666666667,-0.48333333333333334));
         _loc1_.push(new Point(1.3166666666666667,0.016666666666666666));
         _loc1_.push(new Point(1.05,0.38333333333333336));
         _loc1_.push(new Point(-0.8833333333333333,0.38333333333333336));
         _loc1_.push(new Point(-1.15,0.016666666666666666));
         _loc1_.push(new Point(-0.95,-0.48333333333333334));
         _loc1_.push(new Point(-0.48333333333333334,-0.7166666666666667));
         _loc1_.push(new Point(0.08333333333333333,-0.7833333333333333));
         _loc1_.push(new Point(0.65,-0.7166666666666667));
         return new PolygonDefinition(_loc1_,Materials.BLIMP);
      }
   }
}

