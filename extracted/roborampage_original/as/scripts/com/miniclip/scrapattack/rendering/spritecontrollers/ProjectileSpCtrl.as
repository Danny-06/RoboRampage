package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.box2dgame.types.ContactNotification;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   
   public class ProjectileSpCtrl extends ActorSpriteCtrl
   {
      
      protected var _useBitmapCache:Boolean;
      
      public function ProjectileSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:Sprite = null)
      {
         this.setChachingProperties();
         super(param1,param2,param3,param4,param5);
      }
      
      protected function setChachingProperties() : void
      {
         this._useBitmapCache = true;
      }
      
      override public function update() : void
      {
         var _loc1_:Number = NaN;
         super.update();
         if(_useRotation)
         {
            _loc1_ = Math.round(Math.atan2(actor.linearVelocity.y,actor.linearVelocity.x) * 180 / Math.PI);
            dspObj.rotation = _loc1_;
         }
         dspObj.visible = actor.active;
         if(this._useBitmapCache)
         {
            _useRotation = false;
         }
      }
      
      override protected function removeFromRenderer() : void
      {
         var _loc1_:Projectile = actor as Projectile;
         if(_loc1_.collisionInfo != null)
         {
            this.onCollision(_loc1_.collisionInfo);
         }
         super.removeFromRenderer();
      }
      
      override protected function addToRenderer() : void
      {
         super.addToRenderer();
         dspObj.cacheAsBitmap = this._useBitmapCache;
      }
      
      protected function onCollision(param1:ContactNotification) : void
      {
      }
   }
}

