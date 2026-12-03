package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.particles.ExplosionEmitter;
   import com.miniclip.scrapattack.rendering.ScrapAttackRenderer;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class ExplosionSpCtrl extends ActorSpriteCtrl
   {
      
      public function ExplosionSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
         this.onCreated();
      }
      
      protected function onCreated() : void
      {
         var _loc1_:Explosion = actor as Explosion;
         var _loc2_:ExplosionEmitter = new ExplosionEmitter(_container);
         _loc2_.x = dspObj.x;
         _loc2_.y = dspObj.y;
         _loc2_.setStrength(_loc1_.radius);
         var _loc3_:Point = new Point(-_loc1_.linearVelocity.x,-_loc1_.linearVelocity.y);
         _loc2_.setVelocity(_loc3_);
         (renderer as ScrapAttackRenderer).effectsManager.emitterManager.addEmitter(_loc2_);
      }
   }
}

