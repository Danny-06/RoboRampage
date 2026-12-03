package com.miniclip.scrapattack.actors.bosses
{
   import Box2D.Collision.Shapes.b2CircleShape;
   import Box2D.Collision.Shapes.b2Shape;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.scrapattack.utils.PointOscillator;
   import flash.geom.Point;
   
   public class BossShoulderSaw extends BossSaw
   {
      
      private var _pntOsc:PointOscillator;
      
      public function BossShoulderSaw(param1:b2Fixture, param2:Number, param3:PointOscillator)
      {
         this._pntOsc = param3;
         super(param1,param2);
      }
      
      override public function step(param1:Number) : void
      {
         var _loc3_:b2CircleShape = null;
         this._pntOsc.step();
         var _loc2_:b2Shape = fixture.GetShape();
         if(_loc2_ is b2CircleShape)
         {
            _loc3_ = fixture.GetShape() as b2CircleShape;
            _loc3_.SetLocalPosition(new b2Vec2(this._pntOsc.currentPnt.x,this._pntOsc.currentPnt.y));
         }
         super.step(param1);
      }
      
      public function get currentPos() : Point
      {
         return this._pntOsc.currentPnt;
      }
      
      override public function get turnedOn() : Boolean
      {
         return !this._pntOsc.currentPnt.equals(this._pntOsc.p0);
      }
   }
}

