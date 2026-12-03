package com.miniclip.box2dgame.rendering
{
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.Sprite;
   import flash.geom.Rectangle;
   import flash.utils.getDefinitionByName;
   
   public class ScrollingBackground extends Sprite
   {
      
      private var _camera:RendererCamera;
      
      private var _depth:Number;
      
      public var lockH:Boolean = false;
      
      public var lockV:Boolean = false;
      
      private var _rect:Rectangle;
      
      public function ScrollingBackground(param1:RendererCamera = null, param2:Number = 2)
      {
         super();
         this._camera = param1;
         this._depth = param2;
      }
      
      public function update() : void
      {
         var _loc1_:Number = this._camera.position.x;
         var _loc2_:Number = this._camera.position.y;
         if(!this.lockH)
         {
            this.x = -_loc1_ / this._depth;
            if(this.x > -this._rect.left)
            {
               this.x = -this._rect.left;
            }
            if(this.x < -this._rect.right)
            {
               this.x = -this._rect.right;
            }
         }
         if(!this.lockV)
         {
            this.y = -_loc2_ / this._depth;
            if(this.y > -this._rect.top)
            {
               this.y = -this._rect.top;
            }
            if(this.y < -this._rect.bottom)
            {
               this.y = -this._rect.bottom;
            }
         }
      }
      
      public function createPanels() : void
      {
         var indx:String = null;
         var bgbmdclass:Class = null;
         var classname:String = null;
         var bmd:BitmapData = null;
         var bg:Bitmap = null;
         var first:int = 1;
         var last:int = 12;
         var ix:Number = 0;
         var iy:Number = 600;
         var i:int = first;
         while(i <= last)
         {
            indx = String(i);
            if(indx.length < 2)
            {
               indx = "0" + indx;
            }
            classname = "assets.BgSlice" + indx;
            try
            {
               bgbmdclass = getDefinitionByName(classname) as Class;
            }
            catch(e:*)
            {
            }
            if(bgbmdclass)
            {
               bmd = new bgbmdclass() as BitmapData;
               iy -= bmd.height;
               bg = new Bitmap(bmd);
               bg.x = ix;
               bg.y = iy;
               this.addChild(bg);
            }
            i++;
         }
         this._rect = this.getBounds(this);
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

import assets.BgSlice12;

BgSlice12;

