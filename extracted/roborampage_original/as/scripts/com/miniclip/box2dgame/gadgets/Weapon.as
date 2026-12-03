package com.miniclip.box2dgame.gadgets
{
   import flash.geom.Point;
   
   public interface Weapon extends Gadget
   {
      
      function activate(param1:Point) : Boolean;
      
      function get ammunition() : Number;
      
      function set ammunition(param1:Number) : void;
      
      function get ammunitionSpeed() : Number;
      
      function set ammunitionSpeed(param1:Number) : void;
      
      function get reloadTime() : Number;
      
      function set reloadTime(param1:Number) : void;
      
      function get position() : Point;
      
      function set position(param1:Point) : void;
      
      function get ready() : Boolean;
      
      function get automaticRepetition() : Boolean;
      
      function set automaticRepetition(param1:Boolean) : void;
      
      function get length() : Number;
      
      function set length(param1:Number) : void;
      
      function get isShooting() : Boolean;
   }
}

