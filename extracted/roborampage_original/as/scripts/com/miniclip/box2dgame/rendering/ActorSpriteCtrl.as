package com.miniclip.box2dgame.rendering
{
   import com.miniclip.box2dgame.actors.Actor;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   
   public class ActorSpriteCtrl extends SpriteController
   {
      
      protected var _gfxInited:Boolean;
      
      protected var _scale:Number;
      
      protected var _useRotation:Boolean = true;
      
      private var _actor:Actor;
      
      public function ActorSpriteCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:DisplayObject = null)
      {
         this._scale = param3;
         if(param4)
         {
            this._actor = param4;
            this.actor = param4;
            if(!param5)
            {
               param5 = getSymbolInstance(param4.symbolID);
            }
            super(param1,param2,param5);
         }
      }
      
      override public function destroy() : void
      {
         super.destroy();
      }
      
      override public function update() : void
      {
         if(this._actor)
         {
            if(this._actor.position)
            {
               dspObj.x = this._actor.position.x * this._scale;
               dspObj.y = this._actor.position.y * this._scale;
               if(this._useRotation)
               {
                  dspObj.rotation = this._actor.angle * 180 / Math.PI;
               }
            }
         }
      }
      
      public function get actor() : Actor
      {
         return this._actor;
      }
      
      public function set actor(param1:Actor) : void
      {
         this._actor = param1;
      }
   }
}

