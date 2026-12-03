package com.miniclip.gameutils.rendering
{
   import flash.display.BitmapData;
   import flash.display.CapsStyle;
   import flash.display.JointStyle;
   import flash.display.LineScaleMode;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class PolygonRenderer
   {
      
      public var lineColor:uint = 16777215;
      
      public var lineThickness:Number = 1;
      
      public var fillColor:uint = 6710886;
      
      public var fillAlpha:Number = 1;
      
      public var bitmapFill:BitmapData;
      
      protected var _sprite:Sprite;
      
      protected var _scale:Number;
      
      public function PolygonRenderer(param1:Sprite, param2:Number = 1)
      {
         super();
         this._sprite = param1;
         this._scale = param2;
      }
      
      public function draw(param1:Vector.<Point>) : void
      {
         var _loc2_:Point = null;
         this._sprite.graphics.clear();
         this._sprite.graphics.lineStyle(this.lineThickness,this.lineColor,1,false,LineScaleMode.NORMAL,CapsStyle.ROUND,JointStyle.ROUND,3);
         if(param1.length < 1)
         {
            return;
         }
         if(this.bitmapFill)
         {
            this._sprite.graphics.beginBitmapFill(this.bitmapFill,null,true,false);
         }
         else
         {
            this._sprite.graphics.beginFill(this.fillColor,this.fillAlpha);
         }
         var _loc3_:uint = param1.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc2_ = param1[_loc4_];
            if(_loc4_ == 0)
            {
               this._sprite.graphics.moveTo(_loc2_.x * this._scale,_loc2_.y * this._scale);
            }
            else
            {
               this._sprite.graphics.lineTo(_loc2_.x * this._scale,_loc2_.y * this._scale);
            }
            _loc4_++;
         }
         this._sprite.graphics.endFill();
      }
   }
}

