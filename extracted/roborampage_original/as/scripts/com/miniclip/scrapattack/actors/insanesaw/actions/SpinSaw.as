package com.miniclip.scrapattack.actors.insanesaw.actions
{
   import com.miniclip.box2dgame.actions.Action;
   
   public class SpinSaw extends Action
   {
      
      public static const SPIN_SAW:String = "spin_saw";
      
      private var _spinning:Boolean;
      
      public function SpinSaw(param1:Boolean)
      {
         this._spinning = param1;
         super(SPIN_SAW,0);
      }
      
      public function get spinning() : Boolean
      {
         return this._spinning;
      }
   }
}

