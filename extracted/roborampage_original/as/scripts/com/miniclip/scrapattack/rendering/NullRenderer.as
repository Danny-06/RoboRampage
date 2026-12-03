package com.miniclip.scrapattack.rendering
{
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.RendererCamera;
   import flash.display.StageQuality;
   import flash.events.Event;
   
   public class NullRenderer extends ScrapAttackRenderer
   {
      
      public function NullRenderer(param1:World, param2:RendererCamera)
      {
         super(param1,param2);
         addEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
      }
      
      private function handleAddedToStage(param1:Event) : void
      {
         removeEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
         stage.quality = StageQuality.LOW;
      }
      
      override public function update() : void
      {
         _camera.update();
      }
      
      override protected function initControllers() : void
      {
      }
      
      override protected function getSpriteController(param1:Actor) : ActorSpriteCtrl
      {
         return null;
      }
      
      override public function init() : void
      {
      }
      
      override protected function handleAddedActor(param1:GameEvent) : void
      {
      }
      
      override protected function handleRemovedActor(param1:GameEvent) : void
      {
      }
   }
}

