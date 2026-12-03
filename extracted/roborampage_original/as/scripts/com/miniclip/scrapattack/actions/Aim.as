package com.miniclip.scrapattack.actions
{
   import com.miniclip.box2dgame.actions.Action;
   import flash.geom.Point;
   
   public class Aim extends Action
   {
      
      public static const AIM:String = "aim";
      
      public var target:Point;
      
      public function Aim(param1:Point, param2:int = 0)
      {
         super(AIM,param2);
         this.target = param1;
      }
   }
}

