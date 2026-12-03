package com.miniclip.box2dgame.rendering
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   import flash.utils.getDefinitionByName;
   
   public class SpriteController
   {
      
      protected var _renderer:Renderer;
      
      protected var _container:DisplayObjectContainer;
      
      private var _dspObj:DisplayObject;
      
      public function SpriteController(param1:Renderer, param2:DisplayObjectContainer, param3:DisplayObject = null)
      {
         super();
         if(!param1)
         {
            throw "ActorSpriteCtrl constructor. You must provide a valid Renderer instance.";
         }
         this._renderer = param1;
         this._container = param2;
         if(param3)
         {
            this.setDisplayObject(param3);
         }
         this.addToRenderer();
      }
      
      public function update() : void
      {
      }
      
      public function destroy() : void
      {
         this.removeFromRenderer();
         this._renderer = null;
         this._container = null;
      }
      
      protected function getSymbolClass(param1:String) : Class
      {
         var definition:Class = null;
         var symbolID:String = param1;
         try
         {
            definition = getDefinitionByName("assets." + symbolID) as Class;
         }
         catch(e:*)
         {
            if(symbolID != "")
            {
            }
            definition = Sprite;
         }
         return definition;
      }
      
      protected function addToRenderer() : void
      {
         this._container.addChild(this._dspObj);
         this.update();
      }
      
      protected function removeFromRenderer() : void
      {
         if(this._container)
         {
            if(this._container.contains(this._dspObj))
            {
               this._container.removeChild(this._dspObj);
            }
         }
      }
      
      protected function getSymbolInstance(param1:String) : Sprite
      {
         var _loc2_:Class = this.getSymbolClass(param1);
         return new _loc2_();
      }
      
      protected function setDisplayObject(param1:DisplayObject) : void
      {
         this._dspObj = param1;
      }
      
      protected function get dspObj() : DisplayObject
      {
         return this._dspObj;
      }
      
      protected function get renderer() : Renderer
      {
         return this._renderer;
      }
   }
}

