package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.IParticle;
   import com.miniclip.scrapattack.particles.core.ParticleModel;
   import com.miniclip.scrapattack.particles.core.SpriteParticle;
   import flash.display.DisplayObject;
   
   public class Spark extends SpriteParticle implements IParticle
   {
      
      private var colours:Array = [16777215,16777215,16777215,16763904];
      
      public function Spark()
      {
         super();
      }
      
      override public function update(param1:ParticleModel) : void
      {
         graphics.clear();
         var _loc2_:Number = (param1.startLife - param1.life) / param1.startLife;
         var _loc3_:Number = _loc2_ * (this.colours.length - 1);
         var _loc4_:int = Math.floor(_loc3_);
         var _loc5_:int = int(this.colours[_loc4_]);
         var _loc6_:int = int(this.colours[_loc4_ + 1]);
         var _loc7_:int = _loc5_ >> 16 & 0xFF;
         var _loc8_:int = _loc5_ >> 8 & 0xFF;
         var _loc9_:int = _loc5_ & 0xFF;
         var _loc10_:int = _loc6_ >> 16 & 0xFF;
         var _loc11_:int = _loc6_ >> 8 & 0xFF;
         var _loc12_:int = _loc6_ & 0xFF;
         _loc3_ -= _loc4_;
         var _loc13_:int = _loc7_ + (_loc10_ - _loc7_) * _loc3_;
         var _loc14_:int = _loc8_ + (_loc11_ - _loc8_) * _loc3_;
         var _loc15_:int = _loc9_ + (_loc12_ - _loc9_) * _loc3_;
         var _loc16_:int = _loc13_ << 16 | _loc14_ << 8 | _loc15_;
         graphics.lineStyle(2,_loc16_);
         graphics.moveTo(0,0);
         graphics.lineTo(0 - param1.velocity.x * 2,0 - param1.velocity.y * 2);
         x = param1.position.x;
         y = param1.position.y;
         alpha = param1.alpha;
      }
      
      override public function getDisplayObject() : DisplayObject
      {
         return this;
      }
   }
}

