package com.miniclip.box2dgame.rendering
{
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class RendererCamera
   {
      
      private var _width:Number;
      
      private var _heigth:Number;
      
      private var _zoom:Number = 1;
      
      private var _position:Point;
      
      private var _targetWindow:Rectangle;
      
      private var _renderScale:Number;
      
      public var inertia:Number = 1;
      
      public function RendererCamera(param1:Number, param2:Number, param3:Number, param4:Number = 1)
      {
         super();
         this._width = param1;
         this._heigth = param2;
         this._renderScale = param3;
         this._zoom = param4;
         this._position = new Point(0,0);
         this._targetWindow = new Rectangle(0,0,2,2);
      }
      
      public function update() : void
      {
         this.followWindow();
      }
      
      private function followWindow() : void
      {
         if(!this._targetWindow)
         {
            return;
         }
         var _loc1_:Rectangle = this.getTargetWindowInPixels();
         var _loc2_:Rectangle = this.aabb;
         this.adjustZoomToWindow(_loc1_,_loc2_);
         _loc1_ = this.getWindowRectPx();
         this.adjustPositionToWindow(_loc1_,_loc2_);
      }
      
      private function adjustZoomToWindow(param1:Rectangle, param2:Rectangle) : void
      {
         var _loc3_:Number = param2.width / param1.width;
         var _loc4_:Number = param2.height / param1.height;
         var _loc5_:Number = Math.min(_loc3_,_loc4_);
         var _loc6_:Number = _loc5_ < 1 ? _loc5_ : this._zoom;
         this._zoom += (_loc6_ - this._zoom) / this.inertia;
      }
      
      private function adjustPositionToWindow(param1:Rectangle, param2:Rectangle) : void
      {
         var _loc3_:Point = new Point(0,0);
         if(param1.left < param2.left)
         {
            _loc3_.x += param1.left - param2.left;
         }
         if(param1.right > param2.right)
         {
            _loc3_.x += param1.right - param2.right;
         }
         if(param1.top < param2.top)
         {
            _loc3_.y += param1.top - param2.top;
         }
         if(param1.bottom > param2.bottom)
         {
            _loc3_.y += param1.bottom - param2.bottom;
         }
         var _loc4_:Point = new Point(0,0);
         _loc4_.x = _loc3_.x / this.inertia;
         _loc4_.y = _loc3_.y / this.inertia;
         if(_loc4_.x < 1 && _loc4_.x > -1)
         {
            _loc4_.x = _loc3_.x;
         }
         if(_loc4_.y < 1 && _loc4_.y > -1)
         {
            _loc4_.y = _loc3_.y;
         }
         this._position.x += _loc4_.x;
         this._position.y += _loc4_.y;
      }
      
      private function getTargetWindowInPixels() : Rectangle
      {
         var _loc1_:Rectangle = this._targetWindow.clone();
         _loc1_.x *= this._renderScale;
         _loc1_.y *= this._renderScale;
         _loc1_.width *= this._renderScale;
         _loc1_.height *= this._renderScale;
         return _loc1_;
      }
      
      private function getWindowRectPx() : Rectangle
      {
         var _loc1_:Rectangle = this._targetWindow.clone();
         _loc1_.x = _loc1_.x * this._renderScale * this.zoom;
         _loc1_.y = _loc1_.y * this._renderScale * this.zoom;
         _loc1_.width = _loc1_.width * this._renderScale * this.zoom;
         _loc1_.height = _loc1_.height * this._renderScale * this.zoom;
         return _loc1_;
      }
      
      private function get aabb() : Rectangle
      {
         var _loc1_:Rectangle = new Rectangle();
         _loc1_.x = this._position.x;
         _loc1_.y = this._position.y;
         _loc1_.width = this._width;
         _loc1_.height = this._heigth;
         return _loc1_;
      }
      
      public function get position() : Point
      {
         return this._position;
      }
      
      public function get zoom() : Number
      {
         return this._zoom;
      }
      
      public function get targetWindow() : Rectangle
      {
         return this._targetWindow;
      }
      
      public function get width() : Number
      {
         return this._width;
      }
      
      public function get heigth() : Number
      {
         return this._heigth;
      }
      
      public function get renderScale() : Number
      {
         return this._renderScale;
      }
   }
}

