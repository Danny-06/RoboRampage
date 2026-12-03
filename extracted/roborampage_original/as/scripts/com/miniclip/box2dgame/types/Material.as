package com.miniclip.box2dgame.types
{
   import flash.utils.getDefinitionByName;
   
   public class Material
   {
      
      public var friction:Number;
      
      public var density:Number;
      
      public var restitution:Number;
      
      public function Material(param1:Number = 0.5, param2:Number = 0.5, param3:Number = 1)
      {
         super();
         this.friction = param1;
         this.restitution = param2;
         this.density = param3;
      }
      
      public static function fromString(param1:String) : Material
      {
         var _loc2_:Array = param1.split(",");
         return new Material(_loc2_[0],_loc2_[1],_loc2_[2]);
      }
      
      public function clone() : Material
      {
         return new Material(this.friction,this.restitution,this.density);
      }
      
      public function toString() : String
      {
         return "[ Material f:" + this.friction + ", r:" + this.restitution + ", d:" + this.density + " ]";
      }
   }
}

