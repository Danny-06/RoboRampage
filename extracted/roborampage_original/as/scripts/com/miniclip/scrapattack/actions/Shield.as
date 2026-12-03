package com.miniclip.scrapattack.actions
{
   import com.miniclip.box2dgame.actions.Action;
   
   public class Shield extends Action
   {
      
      public static const SHIELD:String = "shield";
      
      private var _shieldOn:Boolean;
      
      public function Shield(param1:Boolean)
      {
         this._shieldOn = param1;
         super(SHIELD,0);
      }
      
      public function get shieldOn() : Boolean
      {
         return this._shieldOn;
      }
   }
}

