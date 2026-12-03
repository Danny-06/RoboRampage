package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.utils.getDefinitionByName;
   
   public class TazerRayTiling extends Sprite
   {
      
      private var _tiles:Vector.<MovieClip>;
      
      public function TazerRayTiling(param1:uint)
      {
         super();
         this._tiles = new Vector.<MovieClip>();
         var _loc2_:Object = getDefinitionByName("assets.TaserRayLevel" + param1);
         this._tiles[0] = new _loc2_();
         this._tiles[1] = new _loc2_();
         this._tiles[2] = new _loc2_();
         this._tiles[1].x = this._tiles[0].width;
         this._tiles[2].x = this._tiles[0].width * 2;
         this._tiles[0].y = -(this._tiles[0].height / 2);
         this._tiles[1].y = -(this._tiles[1].height / 2);
         this._tiles[2].y = -(this._tiles[2].height / 2);
         addChild(this._tiles[0]);
      }
      
      public function setWidth(param1:Number) : void
      {
         if(param1 > this._tiles[0].width * this.scaleX)
         {
            addChild(this._tiles[1]);
            if(param1 > (this._tiles[1].x + this._tiles[1].width) * this.scaleX)
            {
               addChild(this._tiles[2]);
            }
            else if(this.contains(this._tiles[2]))
            {
               this._tiles[2].stop();
               removeChild(this._tiles[2]);
            }
         }
         else
         {
            if(this.contains(this._tiles[1]))
            {
               this._tiles[1].stop();
               removeChild(this._tiles[1]);
            }
            if(this.contains(this._tiles[2]))
            {
               this._tiles[2].stop();
               removeChild(this._tiles[2]);
            }
         }
      }
   }
}

