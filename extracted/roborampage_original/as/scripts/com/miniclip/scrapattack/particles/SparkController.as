package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.ParticleController;
   import flash.events.Event;
   
   public class SparkController extends ParticleController
   {
      
      public function SparkController()
      {
         super();
      }
      
      override public function update(param1:Event = null) : void
      {
         if(--_model.life == 0)
         {
            dspObj.parent.removeChild(dspObj);
            return;
         }
         _model.velocity = _model.velocity.add(_model.gravity);
         _model.velocity.x *= _model.damping.x;
         _model.velocity.y *= _model.damping.y;
         _model.position = _model.position.add(_model.velocity);
         _model.rotation += _model.deltaRotation;
         _particle.update(_model);
      }
   }
}

