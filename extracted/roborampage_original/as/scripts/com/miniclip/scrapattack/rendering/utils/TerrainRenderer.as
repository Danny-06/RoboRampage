package com.miniclip.scrapattack.rendering.utils
{
   import com.miniclip.gameutils.rendering.PolygonRenderer;
   import flash.display.CapsStyle;
   import flash.display.JointStyle;
   import flash.display.LineScaleMode;
   import flash.display.Sprite;
   import flash.geom.Point;
   
   public class TerrainRenderer extends PolygonRenderer
   {
      
      private var _rand:Vector.<Number>;
      
      public function TerrainRenderer(param1:Sprite, param2:Number = 1)
      {
         super(param1,param2);
         this._rand = new Vector.<Number>(100);
         var _loc3_:int = 0;
         while(_loc3_ < this._rand.length)
         {
            this._rand[_loc3_] = Math.random() * 2 - 1;
            _loc3_++;
         }
      }
      
      override public function draw(param1:Vector.<Point>) : void
      {
         var _loc2_:Point = null;
         var _loc3_:Point = null;
         var _loc5_:int = 0;
         _sprite.graphics.clear();
         if(param1.length < 1)
         {
            return;
         }
         _sprite.graphics.lineStyle(lineThickness,lineColor,1,false,LineScaleMode.NORMAL,CapsStyle.ROUND,JointStyle.ROUND,3);
         if(bitmapFill)
         {
            _sprite.graphics.beginBitmapFill(bitmapFill,null,true,false);
         }
         else
         {
            _sprite.graphics.beginFill(fillColor,fillAlpha);
         }
         var _loc4_:uint = param1.length;
         _loc2_ = param1[0];
         _sprite.graphics.moveTo(_loc2_.x * _scale,_loc2_.y * _scale);
         _loc5_ = 1;
         while(_loc5_ < _loc4_)
         {
            _loc3_ = param1[_loc5_];
            this.drawSegment(_loc2_,_loc3_,_loc5_);
            _loc2_ = _loc3_;
            _loc5_++;
         }
         _sprite.graphics.endFill();
      }
      
      private function drawSegment(param1:Point, param2:Point, param3:int) : void
      {
         var _loc14_:Number = NaN;
         var _loc15_:Number = NaN;
         var _loc16_:Number = NaN;
         var _loc4_:Number = param1.x;
         var _loc5_:Number = param1.y;
         var _loc6_:Point = new Point(param2.x - param1.x,param2.y - param1.y);
         var _loc7_:Number = Math.abs(_loc6_.y);
         var _loc8_:Number = _loc7_ / 2;
         var _loc9_:int = Math.floor(_loc7_) + 1;
         var _loc10_:Point = new Point(_loc6_.x / (_loc9_ + 1),_loc6_.y / (_loc9_ + 1));
         var _loc11_:Number = _loc7_ == 0 ? 0.1 : _loc7_ / (_loc9_ + 1);
         var _loc12_:Vector.<Number> = this._rand;
         var _loc13_:int = 0;
         while(_loc13_ < _loc9_)
         {
            _loc4_ += _loc10_.x;
            _loc5_ += _loc10_.y;
            _loc14_ = _loc12_[param3 % 100];
            _loc15_ = _loc14_ * _loc11_;
            _loc16_ = _loc5_ + _loc15_;
            _sprite.graphics.lineTo(_loc4_ * _scale,_loc16_ * _scale);
            param3++;
            _loc13_++;
         }
         _sprite.graphics.lineTo(param2.x * _scale,param2.y * _scale);
      }
   }
}

