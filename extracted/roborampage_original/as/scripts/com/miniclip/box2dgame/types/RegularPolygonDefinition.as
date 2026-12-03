package com.miniclip.box2dgame.types
{
   import flash.geom.Point;
   
   public class RegularPolygonDefinition extends PolygonDefinition
   {
      
      private var _broken:Boolean;
      
      public function RegularPolygonDefinition(param1:Point = null, param2:Number = 1, param3:uint = 3, param4:Material = null, param5:Boolean = false)
      {
         this._broken = param5;
         if(!param1)
         {
            param1 = new Point(0,0);
         }
         super(this.getVertices(param1,param2,param3),param4);
      }
      
      private function getVertices(param1:Point, param2:Number, param3:uint) : Array
      {
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         var _loc8_:Number = NaN;
         var _loc4_:Array = [];
         if(param3 < 3)
         {
            param3 = 3;
         }
         var _loc5_:int = 0;
         while(_loc5_ < param3)
         {
            _loc6_ = 2 * Math.PI / param3 * _loc5_;
            _loc7_ = Math.cos(_loc6_) * param2 + param1.x;
            _loc8_ = Math.sin(_loc6_) * param2 + param1.y;
            _loc4_.push(new Point(_loc7_,_loc8_));
            _loc5_++;
         }
         if(this._broken)
         {
            _loc4_.shift();
         }
         return _loc4_;
      }
   }
}

