package com.miniclip.terraingame.types
{
   import flash.geom.Point;
   
   public class TerrainSurface
   {
      
      private var _surfaceNodes:Vector.<Number>;
      
      private var _bottomMargin:Number;
      
      private var _gridH:Number;
      
      private var _gridV:Number;
      
      private var _width:Number;
      
      private var _highestElevationPoint:Point;
      
      private var _lowestElevationPoint:Point;
      
      public function TerrainSurface(param1:Number = 10, param2:Number = 0.5, param3:Number = 0.5)
      {
         super();
         this._width = param1;
         this._gridH = param2;
         this._gridV = param3;
         this._surfaceNodes = new Vector.<Number>();
         this._bottomMargin = this._gridV;
      }
      
      public function clone() : TerrainSurface
      {
         var _loc1_:TerrainSurface = new TerrainSurface(this._width,this._gridH,this._gridV);
         _loc1_.cloneNodes(this);
         return _loc1_;
      }
      
      public function push(param1:Number) : Number
      {
         param1 = this.snapToVerticalGrid(param1);
         this._surfaceNodes.push(param1);
         return param1;
      }
      
      public function unshift(param1:Number) : Number
      {
         param1 = this.snapToVerticalGrid(param1);
         this._surfaceNodes.unshift(param1);
         return param1;
      }
      
      public function addNode(param1:Number, param2:Number, param3:Boolean = false) : void
      {
         var _loc5_:int = 0;
         var _loc6_:int = 0;
         param1 = this.snapToHorizontalGrid(param1);
         param2 = this.snapToVerticalGrid(param2);
         var _loc4_:int = this.getIndexFor(param1);
         if(_loc4_ < 0)
         {
            return;
         }
         if(_loc4_ > this._surfaceNodes.length - 1)
         {
            _loc5_ = _loc4_ - (this._surfaceNodes.length - 1);
            _loc6_ = 0;
            while(_loc6_ < _loc5_)
            {
               this._surfaceNodes.push(param2);
               _loc6_++;
            }
         }
         else
         {
            this._surfaceNodes[_loc4_] = param2;
         }
      }
      
      public function extendLeft(param1:int) : void
      {
         var _loc2_:Number = this._surfaceNodes[0];
         var _loc3_:int = 0;
         while(_loc3_ < param1)
         {
            this.unshift(_loc2_);
            _loc3_++;
         }
         this._width += param1;
      }
      
      public function extendRight(param1:int) : void
      {
         var _loc2_:Number = this._surfaceNodes[this._surfaceNodes.length - 1];
         var _loc3_:int = 0;
         while(_loc3_ < param1)
         {
            this.push(_loc2_);
            _loc3_++;
         }
         this._width += param1;
      }
      
      public function bulldoze(param1:Number, param2:int = 1) : void
      {
         var _loc3_:Number = this.getElevationAt(param1);
         var _loc4_:Number = this.getIndexFor(param1);
         var _loc5_:int = param2 == 1 ? int(_loc4_) : 0;
         var _loc6_:int = param2 == 1 ? int(this._surfaceNodes.length) : int(_loc4_);
         var _loc7_:int = _loc5_;
         while(_loc7_ < _loc6_)
         {
            this._surfaceNodes[_loc7_] = _loc3_;
            _loc7_++;
         }
      }
      
      public function getSlopeAt(param1:Number) : Point
      {
         var _loc2_:Number = 0.1;
         var _loc3_:Point = new Point(param1 - _loc2_,this.getElevationAt(param1 - _loc2_));
         var _loc4_:Point = new Point(param1 + _loc2_,this.getElevationAt(param1 + _loc2_));
         var _loc5_:Point = _loc4_.subtract(_loc3_);
         _loc5_.normalize(1);
         return _loc5_;
      }
      
      public function getElevationAt(param1:Number) : Number
      {
         var _loc3_:int = 0;
         var _loc4_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc6_:int = 0;
         var _loc7_:int = 0;
         var _loc8_:Number = NaN;
         var _loc9_:Number = NaN;
         var _loc10_:Number = NaN;
         if(param1 < 0)
         {
            param1 = 0;
         }
         if(param1 > (this._surfaceNodes.length - 1) * this._gridH)
         {
            param1 = (this._surfaceNodes.length - 1) * this._gridH;
         }
         var _loc2_:Number = 0;
         if(param1 == this.snapToHorizontalGrid(param1))
         {
            _loc3_ = this.getIndexFor(param1);
            _loc2_ = this._surfaceNodes[_loc3_];
         }
         else
         {
            _loc4_ = Math.floor(param1 / this._gridH) * this._gridH;
            _loc5_ = Math.ceil(param1 / this._gridH) * this._gridH;
            _loc6_ = this.getIndexFor(_loc4_);
            _loc7_ = this.getIndexFor(_loc5_);
            _loc8_ = this._surfaceNodes[_loc6_];
            _loc9_ = this._surfaceNodes[_loc7_];
            _loc10_ = (param1 - _loc4_) / (_loc5_ - _loc4_);
            _loc2_ = _loc8_ + (_loc9_ - _loc8_) * _loc10_;
         }
         return _loc2_;
      }
      
      public function getNodesBetween(param1:Number, param2:Number) : Vector.<Point>
      {
         return new Vector.<Point>();
      }
      
      public function snapToHorizontalGrid(param1:Number) : Number
      {
         return Math.round(param1 / this._gridH) * this._gridH;
      }
      
      public function snapToVerticalGrid(param1:Number) : Number
      {
         return Math.round(param1 / this._gridV) * this._gridV;
      }
      
      public function cloneNodes(param1:TerrainSurface) : void
      {
         this._surfaceNodes = new Vector.<Number>();
         var _loc2_:uint = param1.surfaceNodes.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            this._surfaceNodes.push(param1.surfaceNodes[_loc3_]);
            _loc3_++;
         }
      }
      
      private function getIndexFor(param1:Number) : int
      {
         return int(Math.round(param1 / this._gridH));
      }
      
      private function sortNodesRule(param1:Point, param2:Point) : int
      {
         if(param1.x < param2.x)
         {
            return 1;
         }
         return -1;
      }
      
      private function get _lowestElevation() : Number
      {
         var _loc4_:Number = NaN;
         var _loc1_:Number = -1000000;
         var _loc2_:uint = this._surfaceNodes.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._surfaceNodes[_loc3_];
            if(_loc4_ > _loc1_)
            {
               _loc1_ = _loc4_;
               this._lowestElevationPoint = new Point(_loc3_ * this._gridH,_loc4_);
            }
            _loc3_++;
         }
         return _loc1_;
      }
      
      private function get _highestElevation() : Number
      {
         var _loc5_:Number = NaN;
         var _loc1_:int = -1;
         var _loc2_:Number = 1000000;
         var _loc3_:uint = this._surfaceNodes.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = this._surfaceNodes[_loc4_];
            if(_loc5_ < _loc2_)
            {
               _loc2_ = _loc5_;
               this._highestElevationPoint = new Point(_loc4_ * this._gridH,_loc5_);
            }
            _loc4_++;
         }
         return _loc2_;
      }
      
      public function get surfaceNodes() : Vector.<Number>
      {
         return this._surfaceNodes;
      }
      
      public function getPolygonNodes(param1:Number = -1) : Vector.<Point>
      {
         if(!param1 == -1)
         {
            param1 = this._bottomMargin;
         }
         var _loc2_:Vector.<Point> = new Vector.<Point>();
         var _loc3_:uint = this._surfaceNodes.length;
         var _loc4_:int = 0;
         while(_loc4_ < _loc3_)
         {
            _loc2_.push(new Point(_loc4_ * this._gridH,this._surfaceNodes[_loc4_]));
            _loc4_++;
         }
         var _loc5_:Number = this._lowestElevation + param1;
         var _loc6_:Number = 0;
         var _loc7_:Number = (this._surfaceNodes.length - 1) * this._gridH;
         var _loc8_:Point = new Point(_loc6_,_loc5_);
         var _loc9_:Point = new Point((_loc6_ + _loc7_) / 2,_loc5_);
         var _loc10_:Point = new Point(_loc7_,_loc5_);
         _loc2_.unshift(_loc8_);
         _loc2_.push(_loc10_);
         return _loc2_;
      }
      
      public function get gridH() : Number
      {
         return this._gridH;
      }
      
      public function get gridV() : Number
      {
         return this._gridV;
      }
      
      public function get lowestElevation() : Number
      {
         return this._lowestElevation;
      }
      
      public function get highestElevation() : Number
      {
         return this._highestElevation;
      }
      
      public function get highestElevationPoint() : Point
      {
         return this._highestElevationPoint;
      }
      
      public function get width() : Number
      {
         return this._width;
      }
      
      public function get lowestElevationPoint() : Point
      {
         return this._lowestElevationPoint;
      }
      
      public function toString() : String
      {
         return this._surfaceNodes.join(",");
      }
   }
}

