package com.miniclip.terraingame.utils.terrainblender
{
   import Box2D.Collision.Shapes.b2Shape;
   import Box2D.Common.Math.b2Transform;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.terraingame.types.AABB;
   import com.miniclip.terraingame.types.TerrainSurface;
   import flash.geom.Point;
   
   public class Box2DTerrainBlender
   {
      
      private var _surface:TerrainSurface;
      
      private var _protected:Actor;
      
      private var _originalSurface:TerrainSurface;
      
      private var _gap:Number;
      
      private var _offset:Point;
      
      public function Box2DTerrainBlender(param1:TerrainSurface, param2:Point = null)
      {
         super();
         if(!param2)
         {
            param2 = new Point(0,0);
         }
         this._offset = param2;
         this._surface = param1;
         this._gap = param1.gridH;
      }
      
      public function protect(param1:Actor) : void
      {
         this._protected = param1;
      }
      
      public function blend(param1:Vector.<b2Fixture>) : Boolean
      {
         if(this._protected)
         {
            return this.blendProtecting(param1);
         }
         this.blendFixtures(param1);
         return true;
      }
      
      private function blendFixtures(param1:Vector.<b2Fixture>) : void
      {
         var _loc2_:Array = this.getNodesToAdd(param1);
         this.addNodes(_loc2_);
         this.preventLongSegments();
      }
      
      private function preventLongSegments() : void
      {
         var _loc2_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc1_:Number = 1;
         var _loc3_:uint = this._surface.surfaceNodes.length;
         var _loc4_:* = 1;
         while(_loc4_ < _loc3_)
         {
            _loc5_ = this._surface.surfaceNodes[_loc4_];
            _loc6_ = this._surface.surfaceNodes[_loc4_ - 1];
            _loc2_ = _loc5_ - _loc6_;
            if(Math.abs(_loc2_) > _loc1_)
            {
               if(_loc2_ > 0)
               {
                  this._surface.surfaceNodes[_loc4_] -= _loc1_;
               }
               if(_loc2_ < 0)
               {
                  this._surface.surfaceNodes[_loc4_ - 1] -= _loc1_;
               }
            }
            _loc4_++;
         }
         _loc4_ = int(_loc3_ - 2);
         while(_loc4_ >= 0)
         {
            _loc5_ = this._surface.surfaceNodes[_loc4_];
            _loc6_ = this._surface.surfaceNodes[_loc4_ + 1];
            _loc2_ = _loc5_ - _loc6_;
            if(Math.abs(_loc2_) > _loc1_)
            {
               if(_loc2_ > 0)
               {
                  this._surface.surfaceNodes[_loc4_] -= _loc1_;
               }
               if(_loc2_ < 0)
               {
                  this._surface.surfaceNodes[_loc4_ + 1] -= _loc1_;
               }
            }
            _loc4_--;
         }
      }
      
      private function getNodesToAdd(param1:Vector.<b2Fixture>) : Array
      {
         var _loc5_:int = 0;
         var _loc6_:int = 0;
         var _loc7_:uint = 0;
         var _loc9_:b2Fixture = null;
         var _loc10_:b2Shape = null;
         var _loc11_:b2Transform = null;
         var _loc12_:AABB = null;
         var _loc17_:Number = NaN;
         var _loc18_:Number = NaN;
         var _loc20_:b2Vec2 = null;
         var _loc21_:b2Vec2 = null;
         var _loc22_:b2Shape = null;
         var _loc23_:Boolean = false;
         var _loc24_:b2Vec2 = null;
         var _loc2_:Array = [];
         var _loc3_:Number = this._surface.gridH;
         var _loc4_:Number = this._surface.gridV;
         var _loc8_:AABB = new AABB();
         _loc7_ = param1.length;
         _loc5_ = 0;
         while(_loc5_ < _loc7_)
         {
            _loc9_ = param1[_loc5_];
            _loc10_ = _loc9_.GetShape();
            _loc11_ = _loc9_.GetBody().GetTransform();
            _loc12_ = new AABB();
            _loc10_.ComputeAABB(_loc12_,_loc11_);
            _loc8_.union(_loc12_);
            _loc5_++;
         }
         var _loc13_:Number = this._surface.snapToHorizontalGrid(_loc8_.lowerBound.x);
         var _loc14_:Number = this._surface.snapToHorizontalGrid(_loc8_.upperBound.x);
         var _loc15_:Number = this._surface.snapToVerticalGrid(_loc8_.lowerBound.y);
         var _loc16_:Number = this._surface.snapToVerticalGrid(_loc8_.upperBound.y);
         var _loc19_:Boolean = true;
         _loc17_ = _loc13_;
         while(_loc17_ <= _loc14_)
         {
            _loc18_ = _loc15_ - _loc4_;
            _loc19_ = false;
            _loc6_ = 0;
            while(!_loc19_ && _loc18_ <= _loc16_)
            {
               _loc6_++;
               if(_loc20_)
               {
                  _loc21_ = _loc20_.Copy();
               }
               _loc20_ = new b2Vec2(_loc17_,_loc18_);
               _loc23_ = false;
               _loc5_ = 0;
               while(_loc5_ < _loc7_)
               {
                  _loc9_ = param1[_loc5_];
                  _loc10_ = _loc9_.GetShape();
                  _loc11_ = _loc9_.GetBody().GetTransform();
                  if(_loc10_.TestPoint(_loc11_,_loc20_))
                  {
                     _loc23_ = true;
                  }
                  _loc5_++;
               }
               if(_loc23_)
               {
                  _loc19_ = true;
                  _loc24_ = new b2Vec2(_loc21_.x - this._offset.x,_loc21_.y - this._offset.y);
                  _loc2_.push(_loc24_);
               }
               else if(_loc18_ == _loc16_)
               {
                  _loc24_ = new b2Vec2(_loc20_.x - this._offset.x,_loc20_.y - this._offset.y);
                  _loc2_.push(_loc24_);
               }
               _loc18_ += _loc4_;
            }
            _loc17_ += _loc3_;
         }
         return _loc2_;
      }
      
      private function addNodes(param1:Array) : void
      {
         var _loc3_:Point = null;
         var _loc4_:Point = null;
         var _loc5_:Number = NaN;
         var _loc6_:Point = null;
         var _loc7_:Point = null;
         var _loc8_:uint = 0;
         var _loc9_:Point = null;
         var _loc10_:uint = 0;
         var _loc2_:Number = this._surface.gridH;
         if(param1.length > 0)
         {
            _loc3_ = new Point(param1[0].x,param1[0].y);
            _loc4_ = new Point(param1[param1.length - 1].x,param1[param1.length - 1].y);
            _loc5_ = _loc2_ * 6;
            _loc6_ = new Point(_loc3_.x - _loc5_,this._surface.getElevationAt(_loc3_.x - _loc5_));
            _loc7_ = new Point(_loc4_.x + _loc5_,this._surface.getElevationAt(_loc4_.x + _loc5_));
            if(_loc6_.y <= _loc3_.y)
            {
               _loc6_ = _loc3_;
            }
            if(_loc7_.y <= _loc4_.y)
            {
               _loc7_ = _loc4_;
            }
            _loc8_ = param1.length;
            _loc10_ = 0;
            while(_loc10_ < _loc8_)
            {
               _loc9_ = new Point(param1[_loc10_].x,param1[_loc10_].y);
               this._surface.addNode(_loc9_.x,_loc9_.y,true);
               _loc10_++;
            }
         }
      }
      
      private function blendProtecting(param1:Vector.<b2Fixture>) : Boolean
      {
         var _loc4_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc7_:Boolean = false;
         var _loc8_:Boolean = false;
         var _loc2_:Number = 1;
         var _loc3_:Boolean = true;
         if(this._protected)
         {
            this._originalSurface = this._surface;
            this._surface = this._surface.clone();
         }
         this.blendFixtures(param1);
         if(this._protected)
         {
            _loc4_ = this._surface.getElevationAt(this._protected.position.x);
            _loc5_ = this._surface.getElevationAt(this._protected.position.x - 0.7);
            _loc6_ = this._surface.getElevationAt(this._protected.position.x + 0.7);
            _loc3_ = this._protected.position.y - this._offset.y - _loc4_ < _loc2_;
            _loc7_ = this._protected.position.y - this._offset.y - _loc5_ < _loc2_;
            _loc8_ = this._protected.position.y - this._offset.y - _loc6_ < _loc2_;
            if(_loc3_ && _loc7_ && _loc8_)
            {
               this._originalSurface.cloneNodes(this._surface);
            }
            else
            {
               _loc3_ = false;
            }
         }
         return _loc3_;
      }
   }
}

