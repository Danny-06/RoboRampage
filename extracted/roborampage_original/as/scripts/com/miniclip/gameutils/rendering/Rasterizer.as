package com.miniclip.gameutils.rendering
{
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   import flash.display.PixelSnapping;
   import flash.geom.Matrix;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   
   public class Rasterizer
   {
      
      public function Rasterizer()
      {
         super();
      }
      
      public function rasterize(param1:DisplayObject, param2:Bitmap = null, param3:Boolean = false, param4:uint = 0) : Bitmap
      {
         if(!param2)
         {
            param2 = new Bitmap(null,PixelSnapping.ALWAYS,false);
         }
         if(!param1.parent)
         {
            throw new Error("The specified DisplayObject needs to be contained in a DisplayObjectContainer before calling this method.");
         }
         var _loc5_:Rectangle = param1.getBounds(param1.parent);
         var _loc6_:BitmapData = new BitmapData(_loc5_.width,_loc5_.height,true,0);
         param2.bitmapData = _loc6_;
         if(param3)
         {
            _loc6_.fillRect(new Rectangle(0,0,_loc6_.width,_loc6_.height),param4);
         }
         var _loc7_:Matrix = new Matrix();
         _loc7_.rotate(param1.rotation * Math.PI / 180);
         var _loc8_:Number = param1.x - _loc5_.x;
         var _loc9_:Number = param1.y - _loc5_.y;
         _loc7_.translate(_loc8_,_loc9_);
         _loc6_.draw(param1,_loc7_);
         param2.x = _loc5_.x;
         param2.y = _loc5_.y;
         return param2;
      }
      
      public function blit(param1:Bitmap, param2:Bitmap, param3:Boolean = false) : void
      {
         var _loc8_:Rectangle = null;
         var _loc9_:BitmapData = null;
         if(param1.rotation != 0 || param2.rotation != 0)
         {
            throw new Error("The blit method cannot be used with rotated Bitmaps.");
         }
         var _loc4_:Rectangle = new Rectangle(Math.round(param2.x),Math.round(param2.y),Math.round(param2.width),Math.round(param2.height));
         var _loc5_:Rectangle = new Rectangle(Math.round(param1.x),Math.round(param1.y),Math.round(param1.width),Math.round(param1.height));
         var _loc6_:BitmapData = param1.bitmapData;
         var _loc7_:BitmapData = param2.bitmapData;
         if(_loc4_.containsRect(_loc5_) || !param3)
         {
            _loc7_.copyPixels(_loc6_,_loc6_.rect,new Point(param1.x - param2.x,param1.y - param2.y),null,null,true);
         }
         else
         {
            _loc8_ = _loc4_.union(_loc5_);
            _loc9_ = new BitmapData(_loc8_.width,_loc8_.height,true,0);
            _loc9_.copyPixels(_loc7_,_loc7_.rect,new Point(_loc4_.x - _loc8_.x,_loc4_.y - _loc8_.y));
            _loc9_.copyPixels(_loc6_,_loc6_.rect,new Point(_loc5_.x - _loc8_.x,_loc5_.y - _loc8_.y),null,null,true);
            param2.bitmapData = _loc9_;
            param2.x = _loc8_.x;
            param2.y = _loc8_.y;
         }
      }
   }
}

