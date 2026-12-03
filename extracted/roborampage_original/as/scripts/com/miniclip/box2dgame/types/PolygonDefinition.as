package com.miniclip.box2dgame.types
{
   import Box2D.Collision.Shapes.b2PolygonShape;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Body;
   import flash.geom.Point;
   
   public class PolygonDefinition extends FixtureDefinition
   {
      
      private var _initialVertices:Array;
      
      public function PolygonDefinition(param1:Array = null, param2:Material = null)
      {
         super();
         if(!param1)
         {
            return;
         }
         if(!param2)
         {
            param2 = new Material();
         }
         this._initialVertices = param1;
         var _loc3_:uint = param1.length;
         var _loc4_:b2PolygonShape = new b2PolygonShape();
         var _loc5_:Array = [];
         var _loc6_:int = 0;
         while(_loc6_ < _loc3_)
         {
            if(!(param1[_loc6_] is Point))
            {
               throw "[PolygonDefinition] Error. Expecting Point objects in initial_vertices parameter.";
            }
            _loc5_.push(new b2Vec2(param1[_loc6_].x,param1[_loc6_].y));
            _loc6_++;
         }
         _loc4_.SetAsArray(_loc5_,_loc3_);
         this.shape = _loc4_;
         this.material = param2;
      }
      
      public function getVerticesInBody(param1:b2Body) : Array
      {
         var _loc7_:Point = null;
         var _loc8_:Point = null;
         var _loc2_:Array = [];
         var _loc3_:Number = param1.GetAngle();
         var _loc4_:Point = new Point(param1.GetPosition().x,param1.GetPosition().y);
         var _loc5_:uint = this._initialVertices.length;
         var _loc6_:int = 0;
         while(_loc6_ < _loc5_)
         {
            _loc7_ = this._initialVertices[_loc6_];
            _loc8_ = this.rotatePoint(_loc7_,_loc3_);
            _loc2_.push(_loc8_.add(_loc4_));
            _loc6_++;
         }
         return _loc2_;
      }
      
      private function getIndexes(param1:uint, param2:uint, param3:uint) : Array
      {
         var _loc5_:int = 0;
         var _loc4_:Array = [];
         if(param2 >= param1 || param3 >= param1 || param2 == param3)
         {
            throw "getIndexes: " + param1 + ", " + param2 + ", " + param3;
         }
         if(param2 < param3)
         {
            _loc5_ = int(param2);
            while(_loc5_ <= param3)
            {
               _loc4_.push(_loc5_);
               _loc5_++;
            }
         }
         else
         {
            _loc5_ = int(param2);
            while(_loc5_ < param1)
            {
               _loc4_.push(_loc5_);
               _loc5_++;
            }
            _loc5_ = 0;
            while(_loc5_ <= param3)
            {
               _loc4_.push(_loc5_);
               _loc5_++;
            }
         }
         return _loc4_;
      }
      
      private function rotatePoint(param1:Point, param2:Number) : Point
      {
         var _loc3_:Number = param1.length;
         var _loc4_:Number = Math.atan2(param1.y,param1.x);
         var _loc5_:Number = _loc4_ + param2;
         return new Point(_loc3_ * Math.cos(_loc5_),_loc3_ * Math.sin(_loc5_));
      }
      
      public function toString() : String
      {
         return "[PolygonDefinition " + this._initialVertices + "]";
      }
      
      public function get initialVertices() : Array
      {
         return this._initialVertices;
      }
   }
}

