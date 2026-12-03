package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.particles.SmokeEmitter;
   import com.miniclip.scrapattack.particles.core.EmitterManager;
   import com.miniclip.scrapattack.rendering.ScrapAttackRenderer;
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.geom.Point;
   
   public class RoboMeDefeatedSpCtrl extends AnimationSpCtrl
   {
      
      private var _smokeEmitters:Vector.<SmokeEmitter> = new Vector.<SmokeEmitter>();
      
      private var _smokeEmitterPositions:Vector.<Point> = new Vector.<Point>();
      
      public function RoboMeDefeatedSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:* = null, param6:BitmapData = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      override public function update() : void
      {
         var _loc2_:SmokeEmitter = null;
         super.update();
         var _loc1_:int = 0;
         while(_loc1_ < this._smokeEmitters.length)
         {
            _loc2_ = this._smokeEmitters[_loc1_];
            _loc2_.setActive(true);
            _loc2_.x = dspObj.x + this._smokeEmitterPositions[_loc1_].x;
            _loc2_.y = dspObj.y + this._smokeEmitterPositions[_loc1_].y;
            _loc2_.setStrength(1 - _loc1_ * 0.05);
            _loc1_++;
         }
      }
      
      override protected function removeFromRenderer() : void
      {
         super.removeFromRenderer();
         var _loc1_:int = 0;
         while(_loc1_ < 4)
         {
            this.emitterManager.removeEmitter(this._smokeEmitters[_loc1_]);
            _loc1_++;
         }
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         var _loc4_:SmokeEmitter = null;
         super.setDisplayObject(param1);
         var _loc2_:Array = [new Point(-19,-50),new Point(-12,-44),new Point(12,-30),new Point(19,-20)];
         var _loc3_:int = 0;
         while(_loc3_ < 4)
         {
            _loc4_ = new SmokeEmitter(_container);
            this._smokeEmitters.push(_loc4_);
            this._smokeEmitterPositions.push(_loc2_[_loc3_] as Point);
            this.emitterManager.addEmitter(_loc4_);
            _loc3_++;
         }
      }
      
      protected function get emitterManager() : EmitterManager
      {
         return (renderer as ScrapAttackRenderer).effectsManager.emitterManager;
      }
   }
}

