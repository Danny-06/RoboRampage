package com.miniclip.scrapattack.particles
{
   import com.miniclip.scrapattack.particles.core.ParticleController;
   import flash.events.Event;
   
   public class SmokePuffController extends ParticleController
   {
      
      public function SmokePuffController()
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
         _model.position = _model.position.add(_model.velocity);
         _model.alpha += _model.deltaAlpha;
         _model.scale += _model.deltaScale;
         _particle.update(_model);
      }
   }
}

