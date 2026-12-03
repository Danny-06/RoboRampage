package com.miniclip.scrapattack.particles.core
{
   import flash.geom.Point;
   
   public class ParticleModel
   {
      
      public var position:Point = new Point();
      
      public var velocity:Point = new Point();
      
      public var gravity:Point = new Point();
      
      public var damping:Point = new Point(1,1);
      
      public var alpha:Number = 1;
      
      public var deltaAlpha:Number = 0;
      
      public var scale:Number = 1;
      
      public var deltaScale:Number = 0;
      
      public var rotation:Number = 0;
      
      public var deltaRotation:Number = 0;
      
      public var startLife:int = 80;
      
      public var life:int = this.startLife;
      
      public function ParticleModel()
      {
         super();
      }
      
      public function clone() : ParticleModel
      {
         var _loc1_:ParticleModel = new ParticleModel();
         _loc1_.position = this.position.clone();
         _loc1_.velocity = this.velocity.clone();
         _loc1_.gravity = this.gravity.clone();
         _loc1_.damping = this.damping.clone();
         _loc1_.alpha = this.alpha;
         _loc1_.deltaAlpha = this.deltaAlpha;
         _loc1_.scale = this.scale;
         _loc1_.deltaScale = this.deltaScale;
         _loc1_.rotation = this.rotation;
         _loc1_.deltaRotation = this.deltaRotation;
         _loc1_.startLife = this.startLife;
         _loc1_.life = this.life;
         return _loc1_;
      }
   }
}

