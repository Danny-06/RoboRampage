package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.scrapattack.actors.CageActor;
   import com.miniclip.scrapattack.particles.RicochetEmitter;
   import com.miniclip.scrapattack.rendering.ScrapAttackRenderer;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class BulletSpCtrl extends ProjectileSpCtrl
   {
      
      public function BulletSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         var _loc2_:Projectile = null;
         var _loc3_:RicochetEmitter = null;
         var _loc4_:Point = null;
         if(actor.symbolID != "")
         {
            _loc2_ = actor as Projectile;
            if(_loc2_.damageInflicted == 0 && param1.actorB is CageActor == false)
            {
               _loc3_ = new RicochetEmitter(_container);
               _loc3_.x = dspObj.x;
               _loc3_.y = dspObj.y;
               _loc4_ = new Point(-actor.linearVelocity.x,-actor.linearVelocity.y);
               _loc3_.setVelocity(_loc4_);
               (renderer as ScrapAttackRenderer).effectsManager.emitterManager.addEmitter(_loc3_);
            }
         }
      }
   }
}

