package com.miniclip.box2dgame.actors
{
   import com.miniclip.box2dgame.World;
   import flash.geom.Point;
   
   public interface Actor
   {
      
      function get world() : World;
      
      function get angle() : Number;
      
      function get position() : Point;
      
      function get linearVelocity() : Point;
      
      function get angularVelocity() : Number;
      
      function get health() : Number;
      
      function get symbolID() : String;
      
      function set symbolID(param1:String) : void;
      
      function get active() : Boolean;
      
      function set active(param1:Boolean) : void;
      
      function step(param1:Number) : void;
      
      function sleep() : void;
      
      function applyImpulse(param1:Point, param2:Point) : void;
      
      function applyForce(param1:Point, param2:Point) : void;
      
      function setPosition(param1:Point) : void;
      
      function setAngle(param1:Number) : void;
      
      function setLinearVelocity(param1:Point) : void;
      
      function takeDamage(param1:Number) : Number;
      
      function restoreHealth(param1:Number) : Number;
      
      function get centerOffset() : Point;
      
      function set centerOffset(param1:Point) : void;
   }
}

