package com.miniclip.box2dgame.types
{
   import flash.geom.Point;
   
   public class Kinematics
   {
      
      public var position:Point;
      
      public var angle:Number;
      
      public var linearVelocity:Point;
      
      public var angularVelocity:Number;
      
      public function Kinematics()
      {
         super();
         this.position = new Point();
         this.angle = 0;
         this.linearVelocity = new Point();
         this.angularVelocity = 0;
      }
      
      public function get speed() : Number
      {
         return this.linearVelocity.length;
      }
   }
}

