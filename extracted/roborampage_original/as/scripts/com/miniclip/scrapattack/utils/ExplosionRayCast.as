package com.miniclip.scrapattack.utils
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Collision.b2RayCastInput;
   import Box2D.Collision.b2RayCastOutput;
   import Box2D.Common.Math.b2Mat22;
   import Box2D.Common.Math.b2Transform;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2World;
   import com.miniclip.box2dgame.types.BodyTypes;
   import flash.geom.Point;
   
   public class ExplosionRayCast
   {
      
      private var _world:b2World;
      
      private var _position:Point;
      
      private var _radius:Number;
      
      private var _fixturesInRange:Vector.<b2Fixture>;
      
      private var _rays:int;
      
      public function ExplosionRayCast(param1:b2World, param2:Point, param3:Number, param4:int = 16)
      {
         super();
         this._world = param1;
         this._position = param2;
         this._radius = param3;
         this._rays = param4;
         var _loc5_:b2Transform = new b2Transform(new b2Vec2(this._position.x,this._position.y),new b2Mat22());
         var _loc6_:b2CircleShape = new b2CircleShape(this._radius);
         this._fixturesInRange = new Vector.<b2Fixture>();
         this._world.QueryShape(this.handleQueryCallBack,_loc6_,_loc5_);
      }
      
      private function handleQueryCallBack(param1:b2Fixture) : Boolean
      {
         this._fixturesInRange.push(param1);
         return true;
      }
      
      public function explode() : Vector.<ExplosionResult>
      {
         var _loc4_:b2Fixture = null;
         var _loc5_:b2Body = null;
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         var _loc8_:Number = NaN;
         var _loc9_:Point = null;
         var _loc10_:b2Vec2 = null;
         var _loc11_:b2Vec2 = null;
         var _loc12_:b2RayCastInput = null;
         var _loc13_:b2RayCastOutput = null;
         var _loc14_:Number = NaN;
         var _loc15_:Number = NaN;
         var _loc16_:b2Vec2 = null;
         var _loc17_:b2Vec2 = null;
         var _loc18_:b2Body = null;
         var _loc1_:Vector.<ExplosionResult> = new Vector.<ExplosionResult>();
         var _loc2_:uint = this._fixturesInRange.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._fixturesInRange[_loc3_];
            _loc5_ = _loc4_.GetBody();
            if(_loc5_)
            {
               if(_loc5_.GetType() != BodyTypes.STATIC)
               {
                  _loc6_ = 0;
                  while(_loc6_ < Math.PI * 2)
                  {
                     _loc7_ = Math.cos(_loc6_);
                     _loc8_ = Math.sin(_loc6_);
                     _loc9_ = this._position.add(new Point(this._radius * _loc7_,this._radius * _loc8_));
                     _loc10_ = new b2Vec2(this._position.x,this._position.y);
                     _loc11_ = new b2Vec2(_loc9_.x,_loc9_.y);
                     _loc12_ = new b2RayCastInput(_loc10_,_loc11_);
                     _loc13_ = new b2RayCastOutput();
                     if(_loc4_.GetShape())
                     {
                        _loc4_.RayCast(_loc13_,_loc12_);
                     }
                     _loc14_ = _loc13_.fraction;
                     if(_loc14_ < 1)
                     {
                        _loc15_ = (1 - _loc14_) * this._radius * 3;
                        _loc16_ = new b2Vec2(_loc15_ * _loc7_,_loc15_ * _loc8_);
                        _loc17_ = new b2Vec2(0,0);
                        _loc17_.Add(_loc10_);
                        _loc17_.Add(new b2Vec2(this._radius * _loc7_ * _loc14_,this._radius * _loc8_ * _loc14_));
                        _loc18_ = _loc4_.GetBody();
                        _loc1_.push(new ExplosionResult(_loc18_,_loc16_,_loc17_));
                     }
                     _loc6_ += 2 * Math.PI / this._rays;
                  }
               }
            }
            _loc3_++;
         }
         return _loc1_;
      }
      
      public function implode() : void
      {
      }
   }
}

