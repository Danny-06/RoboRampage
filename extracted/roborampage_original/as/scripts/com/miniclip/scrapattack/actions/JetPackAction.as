package com.miniclip.scrapattack.actions
{
   import com.miniclip.box2dgame.actions.Action;
   
   public class JetPackAction extends Action
   {
      
      public static const JETPACK:String = "jetpack";
      
      public var activated:Boolean;
      
      public function JetPackAction(param1:Boolean = false)
      {
         super(JETPACK,0);
         this.activated = param1;
      }
   }
}

