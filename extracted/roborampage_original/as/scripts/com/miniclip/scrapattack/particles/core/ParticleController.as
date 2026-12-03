package com.miniclip.scrapattack.particles.core
{
   import flash.display.DisplayObject;
   import flash.events.Event;
   
   public class ParticleController
   {
      
      protected var _particle:IParticle;
      
      protected var _model:ParticleModel;
      
      public function ParticleController()
      {
         super();
      }
      
      public function setModel(param1:ParticleModel) : void
      {
         this._model = param1;
      }
      
      public function setDisplayObject(param1:IParticle) : void
      {
         this._particle = param1;
         this.dspObj.addEventListener(Event.ENTER_FRAME,this.update);
         this.dspObj.addEventListener(Event.REMOVED_FROM_STAGE,this.handleRemovedFromStage);
         this.dspObj.addEventListener(Event.ADDED_TO_STAGE,this.handleAddedToStage);
         this._model.life = this._model.startLife;
         this.update();
      }
      
      public function handleRemovedFromStage(param1:Event) : void
      {
         this.dspObj.removeEventListener(Event.ENTER_FRAME,this.update);
      }
      
      public function handleAddedToStage(param1:Event) : void
      {
         this.dspObj.addEventListener(Event.ENTER_FRAME,this.update);
      }
      
      public function update(param1:Event = null) : void
      {
         if(--this._model.life == 0)
         {
            this.dspObj.parent.removeChild(this.dspObj);
            return;
         }
         this._model.velocity = this._model.velocity.add(this._model.gravity);
         this._model.velocity.x *= this._model.damping.x;
         this._model.velocity.y *= this._model.damping.y;
         this._model.position = this._model.position.add(this._model.velocity);
         this._model.alpha += this._model.deltaAlpha;
         this._model.scale += this._model.deltaScale;
         this._model.rotation += this._model.deltaRotation;
         this._particle.update(this._model);
      }
      
      protected function get dspObj() : DisplayObject
      {
         return this._particle.getDisplayObject();
      }
   }
}

