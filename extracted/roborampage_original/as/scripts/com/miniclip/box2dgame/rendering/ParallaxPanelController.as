package com.miniclip.box2dgame.rendering
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.geom.Point;
   
   public class ParallaxPanelController extends SpriteController
   {
      
      private var _position:Point;
      
      private var _depth:Number;
      
      private var _camera:RendererCamera;
      
      public function ParallaxPanelController(param1:Renderer, param2:DisplayObjectContainer, param3:DisplayObject, param4:Point = null, param5:Number = 0)
      {
         if(!param4)
         {
            param4 = new Point(0,0);
         }
         this._position = param4;
         this._depth = param5;
         super(param1,param2,param3);
      }
      
      override public function update() : void
      {
         if(this._camera)
         {
            dspObj.x = this._position.x + this._camera.position.x / this._depth;
            dspObj.y = this._position.y + this._camera.position.y / this._depth;
         }
      }
      
      public function get camera() : RendererCamera
      {
         return this._camera;
      }
      
      public function set camera(param1:RendererCamera) : void
      {
         this._camera = param1;
      }
   }
}

