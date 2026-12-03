package com.miniclip.scrapattack.actors.blimps
{
   import Box2D.Collision.Shapes.b2PolygonShape;
   import Box2D.Common.Math.b2Vec2;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2Fixture;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.gadgets.Bullet;
   import com.miniclip.scrapattack.gadgets.Gun;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import flash.geom.Point;
   
   public class BlimpBuilder extends ActorBuilder
   {
      
      private var _factory:RobotFactory;
      
      private var _bulletPrototype:Projectile;
      
      public function BlimpBuilder(param1:World, param2:RobotFactory)
      {
         super(param1,1);
         this._factory = param2;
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
         _loc2_.angularDamping = 10;
         _loc3_ = _world.world.CreateBody(_loc2_);
         var _loc4_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc4_.push(this.getBodyFixtureDef());
         _loc4_.push(this.getShieldFixtureDef());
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
      
      public function getShieldFromBody(param1:b2Body) : b2Fixture
      {
         var _loc2_:b2Fixture = null;
         var _loc3_:b2Fixture = param1.GetFixtureList();
         while(_loc3_)
         {
            _loc2_ = _loc3_;
            _loc3_ = _loc3_.GetNext();
         }
         return _loc3_;
      }
      
      public function getWeapon(param1:Blimp) : Gun
      {
         var _loc2_:Gun = new Gun(param1);
         _loc2_.automaticRepetition = true;
         _loc2_.reloadTime = GlobalSettings.blimpWeaponReloadtime + 20 - param1.blimpConfig.aggressiveness * 4;
         _loc2_.reloadTime *= 2;
         _loc2_.ammunitionSpeed = GlobalSettings.blimpWeaponAmmoSpeed;
         _loc2_.position.x = -0.1;
         _loc2_.position.y = 1.1;
         _loc2_.length = 1.7;
         _loc2_.errorRate = 2;
         _loc2_.projectilePrototype = this.getBulletPrototype(param1.world);
         return _loc2_;
      }
      
      public function getDebris(param1:Blimp, param2:Number) : Vector.<Actor>
      {
         var _loc4_:Vector.<b2FixtureDef> = null;
         var _loc5_:b2FixtureDef = null;
         var _loc3_:Vector.<Actor> = new Vector.<Actor>();
         _loc4_ = new Vector.<b2FixtureDef>();
         _loc5_ = new b2FixtureDef();
         _loc4_.push(_loc5_);
         _loc5_.friction = Materials.BLIMP.friction;
         _loc5_.restitution = Materials.BLIMP.restitution;
         _loc5_.density = Materials.BLIMP.density;
         var _loc6_:b2PolygonShape = new b2PolygonShape();
         var _loc7_:Array = [];
         _loc7_.push(new b2Vec2(0.6266666666666667,0.5933333333333334));
         _loc7_.push(new b2Vec2(-0.32833333333333337,0.8716666666666667));
         _loc7_.push(new b2Vec2(-1.1833333333333333,0.33));
         _loc7_.push(new b2Vec2(-1.0816666666666668,-0.2816666666666667));
         _loc7_.push(new b2Vec2(-0.27166666666666667,-0.7116666666666667));
         _loc7_.push(new b2Vec2(0.7366666666666667,-0.21333333333333335));
         _loc6_.SetAsArray(_loc7_);
         _loc5_.shape = _loc6_;
         _loc3_.push(this._factory.createDebris("DeadBlimpA",_world,param1.terrain,_loc4_,param1.position.clone(),param1.linearVelocity.add(new Point(-0.5,-0.5)),param2));
         _loc7_ = [];
         _loc7_.push(new b2Vec2(1.1683333333333334,-0.2866666666666667));
         _loc7_.push(new b2Vec2(1.2366666666666668,0.09166666666666666));
         _loc7_.push(new b2Vec2(1.0633333333333335,0.34500000000000003));
         _loc7_.push(new b2Vec2(0.7416666666666667,0.5850000000000001));
         _loc7_.push(new b2Vec2(-0.15833333333333333,-0.7050000000000001));
         _loc7_.push(new b2Vec2(0.8566666666666668,-0.5216666666666667));
         var _loc8_:b2PolygonShape = new b2PolygonShape();
         _loc8_.SetAsArray(_loc7_);
         _loc5_.shape = _loc8_;
         _loc3_.push(this._factory.createDebris("DeadBlimpB",_world,param1.terrain,_loc4_,param1.position.clone(),param1.linearVelocity.add(new Point(0.5,-0.5)),param2));
         return _loc3_;
      }
      
      private function getBodyFixtureDef() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(1.1166666666666667,-0.48333333333333334));
         _loc1_.push(new Point(1.3166666666666667,0.016666666666666666));
         _loc1_.push(new Point(1.05,0.38333333333333336));
         _loc1_.push(new Point(-0.8833333333333333,0.38333333333333336));
         _loc1_.push(new Point(-1.15,0.016666666666666666));
         _loc1_.push(new Point(-0.95,-0.48333333333333334));
         _loc1_.push(new Point(-0.48333333333333334,-0.7166666666666667));
         _loc1_.push(new Point(0.08333333333333333,-0.7833333333333333));
         _loc1_.push(new Point(0.65,-0.7166666666666667));
         return new PolygonDefinition(_loc1_,Materials.BLIMP);
      }
      
      private function getShieldFixtureDef() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(0.08333333333333333,0.7833333333333333));
         _loc1_.push(new Point(-0.55,0.6833333333333333));
         _loc1_.push(new Point(-0.8833333333333333,0.38333333333333336));
         _loc1_.push(new Point(1.05,0.38333333333333336));
         _loc1_.push(new Point(0.7166666666666667,0.6833333333333333));
         return new PolygonDefinition(_loc1_,Materials.BLIMP);
      }
      
      private function getBulletPrototype(param1:World) : Projectile
      {
         var _loc3_:b2FilterData = null;
         var _loc2_:Boolean = false;
         if(this._bulletPrototype)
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
            this._bulletPrototype = new Bullet(param1,null,null,true,false,null,_loc3_);
            this._bulletPrototype.symbolID = "BlimpBullet";
            this._bulletPrototype.damagePoints = GlobalSettings.enemyWeaponDamage;
         }
         return this._bulletPrototype;
      }
   }
}

