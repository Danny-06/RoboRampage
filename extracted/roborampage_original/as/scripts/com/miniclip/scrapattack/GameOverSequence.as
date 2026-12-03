package com.miniclip.scrapattack
{
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.events.TextMessage;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   
   public class GameOverSequence
   {
      
      private var _tmr:Timer;
      
      private var _world:World;
      
      private var _score:Number;
      
      private var _record:Boolean;
      
      private var _gameWrapper:GameWrapper;
      
      public function GameOverSequence(param1:GameWrapper, param2:Boolean)
      {
         super();
         this._gameWrapper = param1;
         this._record = param2;
         this._tmr = new Timer(1000,12);
         this._tmr.addEventListener(TimerEvent.TIMER,this.handleTimer,false,0,true);
         this._tmr.start();
         this._gameWrapper.world.requestSoundEffect(ScrapAttackAudio.GAME_OVER_THEME);
      }
      
      private function handleTimer(param1:TimerEvent) : void
      {
         var _loc2_:String = "";
         switch(this._tmr.currentCount)
         {
            case 1:
               _loc2_ = "OUT OF ENERGY";
               this._gameWrapper.world.requestMessage(new TextMessage(2,_loc2_,""));
               this._gameWrapper.world.requestSoundEffect(ScrapAttackAudio.VOICE_OUT_OF_ENERGY);
               break;
            case 2:
               break;
            case 3:
               if(this._record)
               {
                  _loc2_ = "NEW HEIGHT RECORD!";
                  this._gameWrapper.world.requestMessage(new TextMessage(2,_loc2_,""));
                  this._gameWrapper.world.requestSoundEffect(ScrapAttackAudio.VOICE_NEW_HEIGHT_RECORD);
               }
               else
               {
                  this.reportScore(4);
               }
               break;
            case 4:
               if(!this._record)
               {
                  this.reportScore(2);
               }
               break;
            default:
               this.reportScore(2);
         }
      }
      
      private function reportScore(param1:Number) : void
      {
         if(!this._gameWrapper)
         {
            return;
         }
         if(!this._gameWrapper.world)
         {
            return;
         }
         var _loc2_:String = "";
         var _loc3_:String = "" + Math.round(this._gameWrapper.playerScore);
         _loc3_ = _loc3_.replace(/(\d)(?=(\d\d\d)+$)/g,"$1,");
         _loc2_ = "TOTAL SCORE: " + _loc3_;
         this._gameWrapper.world.requestMessage(new TextMessage(param1,_loc2_,""));
      }
   }
}

