package com.miniclip.scrapattack.bonus
{
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   
   public class BonusCommand
   {
      
      protected var _target:RoboMe;
      
      public function BonusCommand(param1:RoboMe)
      {
         super();
         this._target = param1;
      }
      
      public function execute() : void
      {
      }
   }
}

