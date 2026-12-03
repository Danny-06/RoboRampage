package com.miniclip.terraingame.actors
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.BaseActor;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.box2dgame.types.ContactNotification;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.scrapattack.gadgets.Bullet;
   import com.miniclip.scrapattack.sound.ScrapAttackAudio;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.terraingame.types.TerrainSurface;
   import com.miniclip.terraingame.utils.terrainblender.Box2DTerrainBlender;
   import flash.events.Event;
   import flash.geom.Point;
   
   public class TerrainActor extends BaseActor
   {
      
      public static const ELEVATION_ROBOCITY:uint = 2000;
      
      public static const ELEVATION_STRATOSPHERE:uint = 5000;
      
      public static const ELEVATION_SPACE:uint = 8000;
      
      private var _terrainSurface:TerrainSurface;
      
      private var _protectedActor:Actor;
      
      private var _material:Material;
      
      private var _body:b2Body;
      
      public var offsetH:Number = 0;
      
      private var _filterData:b2FilterData;
      
      private var _cachedHighestElevation:Number;
      
      public function TerrainActor(param1:World, param2:Number = 10, param3:Number = 0.5, param4:Material = null)
      {
         this._terrainSurface = new TerrainSurface(param2,param3,0.2);
         this._terrainSurface.addNode(0,0);
         this._terrainSurface.addNode(param2,0);
         if(!param4)
         {
            param4 = new Material();
         }
         this._material = param4;
         var _loc5_:b2FilterData = new b2FilterData();
         _loc5_.categoryBits = CategoryBits.TERRAIN;
         super(param1,_loc5_);
         _health = 0;
         this._cachedHighestElevation = 0;
      }
      
      public function protectActor(param1:Actor) : void
      {
         this._protectedActor = param1;
      }
      
      override protected function createBodies(param1:b2FilterData) : void
      {
         this._filterData = param1;
         var _loc2_:Point = new Point(0,0);
         if(this._body)
         {
            _loc2_ = b2Vect2Point(this._body.GetPosition());
         }
         clearBodies();
         var _loc3_:b2BodyDef = new b2BodyDef();
         _loc3_.position.Set(_loc2_.x,_loc2_.y);
         this._body = _world.world.CreateBody(_loc3_);
         addBody(this._body);
         this.createFixtures();
      }
      
      private function createFixtures() : void
      {
         if(!this._body)
         {
            return;
         }
         var _loc1_:Vector.<PolygonDefinition> = this.getConvexPolygons();
         var _loc2_:uint = _loc1_.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            this._body.CreateFixture(_loc1_[_loc3_]);
            _loc3_++;
         }
      }
      
      public function getConvexPolygons() : Vector.<PolygonDefinition>
      {
         var _loc3_:Number = NaN;
         var _loc4_:Number = NaN;
         var _loc5_:Number = NaN;
         var _loc6_:Number = NaN;
         var _loc7_:Number = NaN;
         var _loc8_:Array = null;
         var _loc9_:PolygonDefinition = null;
         var _loc10_:uint = 0;
         var _loc11_:int = 0;
         var _loc1_:Vector.<PolygonDefinition> = new Vector.<PolygonDefinition>();
         var _loc2_:int = 0;
         if(this._terrainSurface)
         {
            _loc3_ = this._terrainSurface.lowestElevation + 1;
            _loc10_ = this._terrainSurface.surfaceNodes.length;
            _loc11_ = 0;
            while(_loc11_ < _loc10_ - 1)
            {
               _loc4_ = (_loc11_ + 0) * this._terrainSurface.gridH;
               _loc5_ = (_loc11_ + 1) * this._terrainSurface.gridH;
               _loc6_ = this._terrainSurface.surfaceNodes[_loc11_];
               _loc7_ = this._terrainSurface.surfaceNodes[_loc11_ + 1];
               _loc8_ = [new Point(_loc4_ + this.offsetH,_loc6_),new Point(_loc5_ + this.offsetH,_loc7_),new Point(_loc5_ + this.offsetH,_loc7_ + 5),new Point(_loc4_ + this.offsetH,_loc6_ + 5)];
               _loc9_ = new PolygonDefinition(_loc8_,this._material);
               _loc9_.filter = this._filterData;
               _loc1_.push(_loc9_);
               _loc11_++;
            }
            if(this._terrainSurface.surfaceNodes.length > 0)
            {
               _loc4_ = -10 * this._terrainSurface.gridH;
               _loc5_ = 0;
               _loc6_ = _loc7_ = this._terrainSurface.surfaceNodes[_loc5_];
               _loc8_ = [new Point(_loc4_ + this.offsetH,_loc6_),new Point(_loc5_ + this.offsetH,_loc7_),new Point(_loc5_ + this.offsetH,_loc7_ + 5),new Point(_loc4_ + this.offsetH,_loc6_ + 5)];
               _loc9_ = new PolygonDefinition(_loc8_,this._material);
               _loc9_.filter = this._filterData;
               _loc1_.push(_loc9_);
               _loc4_ = (this._terrainSurface.surfaceNodes.length - 1) * this._terrainSurface.gridH;
               _loc5_ = _loc4_ + 10 * this._terrainSurface.gridH;
               _loc6_ = _loc7_ = this._terrainSurface.surfaceNodes[this._terrainSurface.surfaceNodes.length - 1];
               _loc8_ = [new Point(_loc4_ + this.offsetH,_loc6_),new Point(_loc5_ + this.offsetH,_loc7_),new Point(_loc5_ + this.offsetH,_loc7_ + 5),new Point(_loc4_ + this.offsetH,_loc6_ + 5)];
               _loc9_ = new PolygonDefinition(_loc8_,this._material);
               _loc9_.filter = this._filterData;
               _loc1_.push(_loc9_);
            }
         }
         return _loc1_;
      }
      
      override protected function onCollision(param1:ContactNotification) : void
      {
         super.onCollision(param1);
         if(param1.actorB is TerrainAwareActor)
         {
            this.detectTunneling(param1.actorB as TerrainAwareActor);
         }
         else if(param1.actorB is Bullet)
         {
            _world.requestSoundEffect(ScrapAttackAudio.BULLET_RICOCHET);
         }
      }
      
      private function detectTunneling(param1:TerrainAwareActor) : void
      {
         var _loc2_:Number = this._terrainSurface.getElevationAt(param1.position.x) + position.y;
         if(_loc2_ < param1.position.y - 0.5)
         {
            param1.preventTerrainTunneling(_loc2_ - param1.position.y);
         }
      }
      
      public function mergeFixtures(param1:Vector.<b2Fixture>) : Boolean
      {
         var _loc2_:Box2DTerrainBlender = new Box2DTerrainBlender(this.surface,this.position.add(new Point(this.offsetH,0)));
         _loc2_.protect(this._protectedActor);
         var _loc3_:Boolean = _loc2_.blend(param1);
         if(_loc3_)
         {
            this.updateShapes();
         }
         return _loc3_;
      }
      
      public function updateShapes() : void
      {
         if(_bodies.length == 0)
         {
            return;
         }
         clearFixtures(this._body);
         this.createFixtures();
         var _loc1_:Number = this._terrainSurface.highestElevation;
         this._cachedHighestElevation = _loc1_;
         dispatchEvent(new GameEvent(Event.CHANGE));
      }
      
      public function get highestElevation() : Number
      {
         return this._cachedHighestElevation;
      }
      
      public function get surface() : TerrainSurface
      {
         return this._terrainSurface;
      }
   }
}

