package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import assets.TerrainTexture01;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.gameutils.rendering.PolygonRenderer;
   import com.miniclip.gameutils.rendering.Rasterizer;
   import com.miniclip.scrapattack.rendering.utils.TerrainRenderer;
   import com.miniclip.terraingame.actors.TerrainActor;
   import fl.motion.easing.Quadratic;
   import fl.transitions.Tween;
   import fl.transitions.TweenEvent;
   import flash.display.Bitmap;
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.filters.ColorMatrixFilter;
   import flash.geom.Point;
   
   public class TerrainSpriteCtrl extends ActorSpriteCtrl
   {
      
      private var _terrain:TerrainActor;
      
      private var _polyrender:PolygonRenderer;
      
      private var _dynamicHeightInfoLine:Sprite;
      
      private var _currentMaxHeight:Number = 10000;
      
      private var _dynamicHeightTween:Tween;
      
      private var _removeTween:Tween;
      
      private var _heightElevationPoint:Point;
      
      private var _mustDraw:Boolean = true;
      
      private var _debrisLayer:Bitmap;
      
      private var _shapeLayer:Sprite;
      
      private const _saturationFilter:ColorMatrixFilter = new ColorMatrixFilter([0.4,0,0,0,0,0,0.4,0,0,0,0,0,0.4,0,0,0,0,0,1,0]);
      
      public function TerrainSpriteCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null)
      {
         super(param1,param2,param3,param4);
         dspObj.cacheAsBitmap = true;
      }
      
      public function addDebris(param1:Bitmap) : void
      {
         var _loc6_:BitmapData = null;
         param1.y -= this.dspObj.y;
         var _loc2_:Array = this._saturationFilter.matrix;
         var _loc3_:Number = 0.2 + Math.random() * 0.3;
         _loc2_[0] = _loc3_;
         _loc2_[6] = _loc3_;
         _loc2_[12] = _loc3_;
         this._saturationFilter.matrix = _loc2_;
         param1.bitmapData.applyFilter(param1.bitmapData,param1.bitmapData.rect,new Point(0,0),this._saturationFilter);
         var _loc4_:Rasterizer = new Rasterizer();
         _loc4_.blit(param1,this._debrisLayer,true);
         var _loc5_:int = 700;
         if(this._debrisLayer.height > _loc5_ + 100)
         {
            _loc6_ = new BitmapData(this._debrisLayer.bitmapData.width,_loc5_,true,0);
            _loc6_.copyPixels(this._debrisLayer.bitmapData,this._debrisLayer.bitmapData.rect,new Point(0,0));
            this._debrisLayer.bitmapData = _loc6_;
         }
      }
      
      override public function update() : void
      {
         if(this._mustDraw)
         {
            this.drawTerrain();
            dspObj.x = (this._terrain.position.x + this._terrain.offsetH) * _scale;
            dspObj.y = this._terrain.position.y * _scale;
         }
      }
      
      override public function set actor(param1:Actor) : void
      {
         super.actor = param1;
         this._terrain = param1 as TerrainActor;
         this._terrain.addEventListener(Event.CHANGE,this.handleTerrainChange);
         this._mustDraw = true;
      }
      
      private function handleTerrainChange(param1:Event) : void
      {
         this._mustDraw = true;
         if(this._terrain.surface.highestElevation < this._currentMaxHeight)
         {
            this.renderHeightInfo();
            this._currentMaxHeight = this._terrain.surface.highestElevation;
         }
      }
      
      private function drawTerrain() : void
      {
         var _loc1_:Number = 10;
         var _loc2_:Vector.<Point> = this._terrain.surface.getPolygonNodes(_loc1_);
         if(this._polyrender)
         {
            this._polyrender.draw(_loc2_);
         }
         this._mustDraw = false;
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         if(!(param1 is Sprite))
         {
            param1 = new Sprite();
         }
         var _loc2_:Sprite = param1 as Sprite;
         super.setDisplayObject(param1);
         this._dynamicHeightInfoLine = new Sprite();
         this._dynamicHeightInfoLine.alpha = 0.1;
         this._dynamicHeightInfoLine.graphics.lineStyle(0,16777215);
         this._dynamicHeightInfoLine.graphics.moveTo(0,0);
         this._dynamicHeightInfoLine.graphics.lineTo(1200,0);
         _loc2_.addChild(this._dynamicHeightInfoLine);
         this._debrisLayer = new Bitmap(new BitmapData(600,100,true,0));
         this._debrisLayer.x = 300;
         this._debrisLayer.y = 600;
         this._shapeLayer = new Sprite();
         this._shapeLayer.cacheAsBitmap = true;
         _loc2_.addChild(this._shapeLayer);
         _loc2_.addChild(this._debrisLayer);
         this._polyrender = new TerrainRenderer(this._shapeLayer,_scale);
         this._polyrender.fillColor = 2434341;
         this._polyrender.lineColor = 1052688;
         this._polyrender.lineThickness = 2;
         this._polyrender.bitmapFill = new TerrainTexture01(0,0);
         this.renderHeightInfo();
      }
      
      private function renderHeightInfo() : void
      {
         var _loc1_:TerrainActor = actor as TerrainActor;
         var _loc2_:int = 17;
         var _loc3_:Number = _loc2_ * _scale;
         if(this._heightElevationPoint != null && this._heightElevationPoint.y <= this._terrain.surface.highestElevationPoint.y)
         {
            return;
         }
         this._heightElevationPoint = this._terrain.surface.highestElevationPoint.clone();
         if(this._dynamicHeightTween != null)
         {
            this._dynamicHeightTween.stop();
            this.handleMotionFinished();
         }
         var _loc4_:Number = this._terrain.surface.highestElevationPoint.x * _scale;
         var _loc5_:Number = this._terrain.surface.highestElevationPoint.y * _scale;
         var _loc6_:Number = this._dynamicHeightInfoLine.y == 0 ? _loc5_ + 50 : this._dynamicHeightInfoLine.y;
         this._dynamicHeightTween = new Tween(this._dynamicHeightInfoLine,"y",Quadratic.easeOut,_loc6_,_loc5_,1,true);
         this._removeTween = new Tween(null,"",null,0,0,1.5,true);
         this._removeTween.addEventListener(TweenEvent.MOTION_FINISH,this.handleMotionFinished);
      }
      
      private function handleMotionFinished(param1:TweenEvent = null) : void
      {
         this._removeTween.stop();
         this._removeTween.removeEventListener(TweenEvent.MOTION_FINISH,this.handleMotionFinished);
         this._dynamicHeightInfoLine.y = this._dynamicHeightTween.finish;
         this._dynamicHeightTween = null;
      }
   }
}

