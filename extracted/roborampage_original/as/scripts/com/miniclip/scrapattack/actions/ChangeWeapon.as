package com.miniclip.scrapattack.actions
{
   import com.miniclip.box2dgame.actions.Action;
   
   public class ChangeWeapon extends Action
   {
      
      public static const CHANGE_WEAPON:String = "change_weapon";
      
      private var _offset:int;
      
      public function ChangeWeapon(param1:int = 0)
      {
         this._offset = param1;
         super(CHANGE_WEAPON,0);
      }
      
      public function get offset() : int
      {
         return this._offset;
      }
   }
}

