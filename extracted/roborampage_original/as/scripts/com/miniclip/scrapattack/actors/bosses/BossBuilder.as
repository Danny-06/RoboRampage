package com.miniclip.scrapattack.actors.bosses
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.CircleDefinition;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.gadgets.FlamethrowerBullet;
   import com.miniclip.scrapattack.gadgets.Gun;
   import com.miniclip.scrapattack.gadgets.Rocket;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.Oscillation;
   import com.miniclip.scrapattack.utils.PointOscillator;
   import com.miniclip.scrapattack.utils.Pulse;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import flash.geom.Point;
   import flash.utils.Dictionary;
   
   public class BossBuilder extends ActorBuilder
   {
      
      private var _factory:RobotFactory;
      
      private var _rocketPrototype:Rocket;
      
      private var _bulletPrototype:Projectile;
      
      private var _flamethrowerBulletPrototype:FlamethrowerBullet;
      
      private var _debrisVertices:Dictionary;
      
      private var _hatchBody:b2Body;
      
      public function BossBuilder(param1:World, param2:RobotFactory)
      {
         super(param1,1);
         this._factory = param2;
         this.populateVertexList();
      }
      
      override public function destroy() : void
      {
         this._factory = null;
         super.destroy();
      }
      
      public function getBody(param1:b2FilterData) : b2Body
      {
         var _loc3_:b2Body = null;
         var _loc6_:b2Fixture = null;
         var _loc8_:b2FixtureDef = null;
         var _loc2_:b2BodyDef = new b2BodyDef();
         _loc2_.type = b2Body.b2_dynamicBody;
         _loc2_.fixedRotation = true;
         _loc2_.allowSleep = false;
         _loc3_ = _world.world.CreateBody(_loc2_);
         var _loc4_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc4_.push(this.getBodyFixtureDef());
         _loc4_.push(this.getCockpitFixtureDef());
         _loc4_.push(this.getHatchFixtureDef());
         var _loc5_:uint = _loc4_.length;
         var _loc7_:int = 0;
         while(_loc7_ < _loc5_)
         {
            _loc8_ = _loc4_[_loc7_];
            _loc8_.filter.categoryBits = param1.categoryBits;
            _loc8_.filter.maskBits = param1.maskBits;
            _loc6_ = _loc3_.CreateFixture(_loc8_);
            _loc7_++;
         }
         return _loc3_;
      }
      
      public function getShoulderSawLeft(param1:b2Body) : BossShoulderSaw
      {
         return this.getShoulderSaw(param1,new Point(-2,0),new Point(-2.8333,-0.6666));
      }
      
      public function getShoulderSawRight(param1:b2Body) : BossShoulderSaw
      {
         return this.getShoulderSaw(param1,new Point(2,0),new Point(2.8333,-0.6666));
      }
      
      private function getDebrisVertices(param1:String) : Array
      {
         return this._debrisVertices[param1];
      }
      
      public function getDebrisPiece(param1:BossActor, param2:String, param3:Point, param4:Point) : Actor
      {
         var _loc5_:Number = param4.x > 0 ? 1 : -1;
         var _loc6_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc6_.push(new PolygonDefinition(this.getDebrisVertices(param2),Materials.BOSS));
         return this._factory.createDebris(param2,_world,param1.terrain,_loc6_,param1.position.add(param3),param4,_loc5_);
      }
      
      public function getDebris(param1:BossActor) : Vector.<Actor>
      {
         var _loc2_:Vector.<Actor> = new Vector.<Actor>();
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisBodyLeft1",new Point(-1.8,0.2),new Point(-3,-5)));
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisBodyLeft2",new Point(-1.8,0.2),new Point(-3,-5)));
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisBodyRight1",new Point(1.9,0.1),new Point(3,-5)));
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisBodyRight2",new Point(1.9,0.1),new Point(3,-5)));
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisCockpit",new Point(0,-3.5),new Point(0,-5)));
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisPropellerLeft",new Point(-3.73,0.85),new Point(-1,-5)));
         _loc2_.push(this.getDebrisPiece(param1,"BossDebrisPropellerRight",new Point(4.7,1.11),new Point(1,-5)));
         return _loc2_;
      }
      
      public function getBazooka(param1:BossActor) : Gun
      {
         var _loc2_:BossBazooka = new BossBazooka(param1);
         _loc2_.automaticRepetition = true;
         _loc2_.reloadTime = 1;
         _loc2_.ammunitionSpeed = GlobalSettings.bossBazookaRocketSpeed;
         _loc2_.position.x = 0;
         _loc2_.position.y = 4.8;
         _loc2_.length = 2.85;
         _loc2_.errorRate = 0.001;
         _loc2_.projectilePrototype = this.getRocketPrototype(param1.world);
         return _loc2_;
      }
      
      public function getFlamethrower(param1:BossActor) : BossFlamethrower
      {
         var _loc2_:BossFlamethrower = new BossFlamethrower(param1);
         _loc2_.automaticRepetition = true;
         _loc2_.reloadTime = 15;
         _loc2_.ammunitionSpeed = 3;
         _loc2_.position.x = 0;
         _loc2_.position.y = 6.33;
         _loc2_.length = 1.8;
         _loc2_.errorRate = 0.01;
         _loc2_.projectilePrototype = this.getFlamethrowerBulletPrototype(param1.world);
         return _loc2_;
      }
      
      public function getGun(param1:BossActor, param2:int) : Gun
      {
         var _loc3_:Gun = new Gun(param1);
         _loc3_.automaticRepetition = true;
         _loc3_.reloadTime = 10;
         _loc3_.ammunitionSpeed = 6;
         _loc3_.position.x = param2 * 1.6;
         _loc3_.position.y = 3.43;
         _loc3_.length = 4.3;
         _loc3_.errorRate = 0.01;
         _loc3_.projectilePrototype = this.getGunBulletPrototype(param1.world);
         return _loc3_;
      }
      
      private function getGunBulletPrototype(param1:World) : Projectile
      {
         var _loc3_:b2FilterData = null;
         var _loc2_:Boolean = false;
         if(this._rocketPrototype)
         {
            _loc2_ = true;
            if(this._bulletPrototype.world != param1)
            {
               _loc2_ = false;
            }
         }
         if(!_loc2_)
         {
            _loc3_ = new b2FilterData();
            _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
            _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
            this._bulletPrototype = new Projectile(param1,null,null,true,false,null,_loc3_);
            this._bulletPrototype.symbolID = "BossBullet";
            this._bulletPrototype.lifeSpan = 10;
            this._bulletPrototype.damagePoints = 400;
         }
         return this._bulletPrototype;
      }
      
      private function getFlamethrowerBulletPrototype(param1:World) : FlamethrowerBullet
      {
         var _loc3_:b2FilterData = null;
         var _loc2_:Boolean = false;
         if(this._flamethrowerBulletPrototype)
         {
            _loc2_ = true;
            if(this._flamethrowerBulletPrototype.world != param1)
            {
               _loc2_ = false;
            }
         }
         if(!_loc2_)
         {
            _loc3_ = new b2FilterData();
            _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
            _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
            this._flamethrowerBulletPrototype = new FlamethrowerBullet(param1,null,null,true,false,null,_loc3_);
            this._flamethrowerBulletPrototype.symbolID = "BossFlameBullet";
            this._flamethrowerBulletPrototype.lifeSpan = 4;
            this._flamethrowerBulletPrototype.damagePoints = GlobalSettings.bossFlamethrowerBulletDamage;
         }
         return this._flamethrowerBulletPrototype;
      }
      
      private function getRocketPrototype(param1:World) : Rocket
      {
         var _loc3_:b2FilterData = null;
         var _loc4_:Explosion = null;
         var _loc2_:Boolean = false;
         if(this._rocketPrototype)
         {
            _loc2_ = true;
            if(this._rocketPrototype.world != param1)
            {
               _loc2_ = false;
            }
         }
         if(!_loc2_)
         {
            _loc3_ = new b2FilterData();
            _loc3_.categoryBits = CategoryBits.ENEMY_AMMO;
            _loc3_.maskBits = CategoryBits.ALL - CategoryBits.ENEMY - CategoryBits.ENEMY_AMMO;
            _loc4_ = new Explosion(param1,null,3,100,null);
            this._rocketPrototype = new Rocket(param1,null,null,true,false,null,_loc3_,_loc4_);
            this._rocketPrototype.symbolID = "BossRocket";
            this._rocketPrototype.lifeSpan = 10;
            this._rocketPrototype.damagePoints = GlobalSettings.bossBazookaRocketDamage;
         }
         return this._rocketPrototype;
      }
      
      public function addWeapon(param1:b2Body, param2:int) : b2Fixture
      {
         var _loc3_:Array = null;
         var _loc4_:b2FixtureDef = null;
         var _loc5_:b2Fixture = null;
         var _loc6_:Number = NaN;
         switch(param2)
         {
            case BossWeapons.SAW:
               _loc6_ = 2.2;
               _loc4_ = new CircleDefinition(new Point(0,65 / 30),_loc6_,Materials.INSANESAW_BLADE);
               break;
            case BossWeapons.BAZOOKA:
               _loc3_ = [];
               _loc3_.push(new Point(-0.2,0));
               _loc3_.push(new Point(0.2,0));
               _loc3_.push(new Point(0.2,1));
               _loc3_.push(new Point(-0.2,1));
               _loc4_ = new PolygonDefinition(_loc3_,Materials.BOSS);
         }
         if(_loc4_)
         {
            _loc4_.userData = param2;
            _loc5_ = param1.CreateFixture(_loc4_);
         }
         return _loc5_;
      }
      
      public function removeWeapon(param1:b2Body, param2:b2Fixture) : void
      {
         param1.DestroyFixture(param2);
      }
      
      private function getShoulderSaw(param1:b2Body, param2:Point, param3:Point) : BossShoulderSaw
      {
         var _loc4_:Oscillation = new Pulse(0,1,60,70,130,140);
         var _loc5_:PointOscillator = new PointOscillator(param2,param3,_loc4_);
         var _loc6_:b2FixtureDef = new CircleDefinition(param2,1.35,Materials.INSANESAW_BLADE);
         var _loc7_:b2Fixture = param1.CreateFixture(_loc6_);
         return new BossShoulderSaw(_loc7_,GlobalSettings.bossSawDamageDamage,_loc5_);
      }
      
      private function getBodyFixtureDef() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(-5.2,1));
         _loc1_.push(new Point(-2.6666,-1.6666));
         _loc1_.push(new Point(2.6666,-1.6666));
         _loc1_.push(new Point(5.2,1));
         _loc1_.push(new Point(5,2.1));
         _loc1_.push(new Point(-5,2.1));
         var _loc2_:PolygonDefinition = new PolygonDefinition(_loc1_,Materials.BOSS);
         _loc2_.userData = "body";
         return _loc2_;
      }
      
      private function getCockpitFixtureDef() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(1,-3.3333));
         _loc1_.push(new Point(1,-1.6666));
         _loc1_.push(new Point(-1,-1.6666));
         _loc1_.push(new Point(-1,-3.3333));
         _loc1_.push(new Point(0,-5));
         var _loc2_:PolygonDefinition = new PolygonDefinition(_loc1_,Materials.BOSS);
         _loc2_.userData = "cockpit";
         return _loc2_;
      }
      
      private function getHatchFixtureDef() : b2FixtureDef
      {
         var _loc1_:CircleDefinition = new CircleDefinition(new Point(0,1),3,Materials.BOSS);
         _loc1_.userData = "hatch";
         return _loc1_;
      }
      
      private function populateVertexList() : void
      {
         var _loc1_:Dictionary = new Dictionary();
         _loc1_["BossDebrisBodyLeft1"] = [];
         _loc1_["BossDebrisBodyLeft1"].push(new Point(-2.9,-1.67));
         _loc1_["BossDebrisBodyLeft1"].push(new Point(-1.03,2.2));
         _loc1_["BossDebrisBodyLeft1"].push(new Point(-4.8,1.3));
         _loc1_["BossDebrisBodyLeft2"] = [];
         _loc1_["BossDebrisBodyLeft2"].push(new Point(-2.7,-1.5));
         _loc1_["BossDebrisBodyLeft2"].push(new Point(-0.3,-1.57));
         _loc1_["BossDebrisBodyLeft2"].push(new Point(-0.63,2.03));
         _loc1_["BossDebrisBodyRight1"] = [];
         _loc1_["BossDebrisBodyRight1"].push(new Point(-0.63,-1.8));
         _loc1_["BossDebrisBodyRight1"].push(new Point(2.53,-0.8));
         _loc1_["BossDebrisBodyRight1"].push(new Point(-0.13,2.37));
         _loc1_["BossDebrisBodyRight2"] = [];
         _loc1_["BossDebrisBodyRight2"].push(new Point(2.37,-1.47));
         _loc1_["BossDebrisBodyRight2"].push(new Point(4.77,1.17));
         _loc1_["BossDebrisBodyRight2"].push(new Point(0.63,2.13));
         _loc1_["BossDebrisCockpit"] = [];
         _loc1_["BossDebrisCockpit"].push(new Point(1.08,-0.85));
         _loc1_["BossDebrisCockpit"].push(new Point(1.18,0.75));
         _loc1_["BossDebrisCockpit"].push(new Point(0.12,1.25));
         _loc1_["BossDebrisCockpit"].push(new Point(-0.92,1.15));
         _loc1_["BossDebrisCockpit"].push(new Point(-1.15,0.68));
         _loc1_["BossDebrisCockpit"].push(new Point(-1.18,-0.55));
         _loc1_["BossDebrisCockpit"].push(new Point(-0.78,-1.45));
         _loc1_["BossDebrisCockpit"].push(new Point(0.18,-1.58));
         _loc1_["BossDebrisPropellerLeft"] = [];
         _loc1_["BossDebrisPropellerLeft"].push(new Point(0.98,-0.62));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(1.95,-0.08));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(2.08,0.65));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(1.18,1.61));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(-0.68,1.32));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(-1.52,0.52));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(-1.35,-0.35));
         _loc1_["BossDebrisPropellerLeft"].push(new Point(0.38,-0.98));
         _loc1_["BossDebrisPropellerRight"] = [];
         _loc1_["BossDebrisPropellerRight"].push(new Point(-2.02,0.62));
         _loc1_["BossDebrisPropellerRight"].push(new Point(-0.28,-0.95));
         _loc1_["BossDebrisPropellerRight"].push(new Point(1.28,-0.52));
         _loc1_["BossDebrisPropellerRight"].push(new Point(1.65,0.35));
         _loc1_["BossDebrisPropellerRight"].push(new Point(0.98,1.25));
         _loc1_["BossDebrisPropellerRight"].push(new Point(-1.02,1.65));
         this._debrisVertices = _loc1_;
      }
      
      public function getHatchFixture(param1:b2Body) : b2Fixture
      {
         return param1.GetFixtureList();
      }
   }
}

