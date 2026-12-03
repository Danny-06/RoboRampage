package com.miniclip.gamemanager
{
   import flash.events.IEventDispatcher;
   
   public interface GameChat extends IEventDispatcher
   {
      
      function init() : void;
      
      function getWordsBeginning(param1:String) : Array;
      
      function checkPhraseAcceptable(param1:String) : Boolean;
      
      function submitBadPhrase(param1:String, param2:Array, param3:Array) : void;
   }
}

