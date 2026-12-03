package com.miniclip.scrapattack.actors.crazygun
{
   import Box2D.Dynamics.Joints.b2RevoluteJoint;
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2FilterData;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.types.Material;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.box2dgame.types.RegularPolygonDefinition;
   import com.miniclip.scrapattack.GlobalSettings;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.gadgets.Bullet;
   import com.miniclip.scrapattack.gadgets.Gun;
   import com.miniclip.scrapattack.utils.CategoryBits;
   import com.miniclip.scrapattack.utils.Materials;
   import com.miniclip.scrapattack.utils.RobotFactory;
   import flash.geom.Point;
   
   public class CrazyGunBuilder extends ActorBuilder
   {
      
      private var _wheelOffset:Number = 0.75;
      
      private var _wheelDiameter:Number = 1;
      
      private var _bulletPrototype:Projectile;
      
      private var _factory:RobotFactory;
      
      public function CrazyGunBuilder(param1:World, param2:RobotFactory)
      {
         super(param1,1);
         this._factory = param2;
      }
      
      override public function destroy() : void
      {
         this._factory = null;
         super.destroy();
      }
      
      public function getTrunk(param1:b2FilterData) : b2Body
      {
         var _loc2_:b2FixtureDef = this.getHeadFixture();
         _loc2_.filter = param1;
         var _loc3_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         _loc3_.push(_loc2_);
         return this._factory.partFactory.createTrunk(_world.world,_loc3_,true);
      }
      
      public function getBase(param1:b2FilterData) : b2Body
      {
         var _loc2_:Vector.<b2FixtureDef> = new Vector.<b2FixtureDef>();
         var _loc3_:PolygonDefinition = new PolygonDefinition([new Point(0.75,0.3),new Point(0.75,0.66),new Point(-0.75,0.66),new Point(-0.75,0.3),new Point(0,0)],new Material(0,0,0.1));
         _loc3_.filter = param1;
         _loc2_.push(_loc3_);
         var _loc4_:PolygonDefinition = new PolygonDefinition([new Point(0.5,1.2),new Point(0.5,2.2),new Point(-0.5,2.2),new Point(-0.5,1.2)],new Material(0,0,20));
         _loc4_.filter.maskBits = 0;
         _loc2_.push(_loc4_);
         var _loc5_:b2Body = this._factory.partFactory.createTrunk(_world.world,_loc2_,false);
         _loc5_.SetAngularDamping(1);
         return _loc5_;
      }
      
      public function getWheel(param1:b2FilterData) : b2Body
      {
         return this._factory.partFactory.createWheel(_world.world,this._wheelDiameter,0,param1,false,Materials.CRAZY_WHEEL);
      }
      
      public function createMotor(param1:b2Body, param2:b2Body, param3:Number) : b2RevoluteJoint
      {
         return this._factory.partFactory.createMotor(_world.world,param1,param2,new Point(param3 * this._wheelOffset,0.66),new Point(0,-this._wheelDiameter / 2));
      }
      
      public function createWaistJoint(param1:b2Body, param2:b2Body) : b2RevoluteJoint
      {
         var _loc3_:b2RevoluteJoint = this._factory.partFactory.createRevoluteJoint(_world.world,param1,param2,new Point(0,0),new Point(0,0));
         _loc3_.SetLimits(-Math.PI / 2.1,Math.PI / 2.1);
         _loc3_.EnableLimit(true);
         _loc3_.SetMaxMotorTorque(20);
         _loc3_.EnableMotor(true);
         return _loc3_;
      }
      
      public function getWeapon(param1:CrazyGun) : Gun
      {
         var _loc2_:Gun = null;
         _loc2_ = new Gun(param1);
         _loc2_.automaticRepetition = true;
         _loc2_.reloadTime = GlobalSettings.crazyGunWeaponReloadtime + 20 - param1.crazyGunConfig.aggressiveness * 4;
         _loc2_.reloadTime *= 2;
         _loc2_.ammunitionSpeed = GlobalSettings.crazyGunWeaponAmmoSpeed;
         _loc2_.position.x = 0;
         _loc2_.position.y = -0.6;
         _loc2_.length = 2.2;
         _loc2_.errorRate = 1;
         _loc2_.projectilePrototype = this.getBulletPrototype(param1.world);
         return _loc2_;
      }
      
      public function getDebris(param1:CrazyGun) : Vector.<Actor>
      {
         var _loc3_:Vector.<b2FixtureDef> = null;
         var _loc2_:Vector.<Actor> = new Vector.<Actor>();
         _loc3_ = new Vector.<b2FixtureDef>();
         _loc3_.push(new RegularPolygonDefinition(new Point(0,0),0.5,8,Materials.INSANESAW_HEAD));
         _loc2_.push(this._factory.createDebris("WheelDebris2",_world,param1.terrain,_loc3_,new Point(param1.position.x - this._wheelOffset,param1.position.y),new Point(0.5,-4),1));
         _loc2_.push(this._factory.createDebris("WheelDebris2",_world,param1.terrain,_loc3_,new Point(param1.position.x + this._wheelOffset,param1.position.y),new Point(-0.5,-3),-1));
         _loc3_ = new Vector.<b2FixtureDef>();
         var _loc4_:Array = [];
         _loc4_.push(new Point(0.5833333333333334,-0.016666666666666666));
         _loc4_.push(new Point(0.95,0.55));
         _loc4_.push(new Point(0.7833333333333333,0.75));
         _loc4_.push(new Point(-0.8833333333333333,0.8166666666666667));
         _loc4_.push(new Point(-0.9166666666666666,0.5166666666666667));
         _loc4_.push(new Point(-0.55,0.05));
         _loc4_.push(new Point(0.05,-0.21666666666666667));
         var _loc5_:b2FixtureDef = new PolygonDefinition(_loc4_,Materials.INSANESAW_HEAD);
         _loc3_.push(_loc5_);
         _loc2_.push(this._factory.createDebris("crazygun.DebrisBase",_world,param1.terrain,_loc3_,param1.position.clone(),new Point(0,-3),-1));
         _loc3_ = new Vector.<b2FixtureDef>();
         _loc4_ = [];
         _loc4_.push(new Point(-0.18333333333333332,0.6833333333333333));
         _loc4_.push(new Point(-0.016666666666666666,-0.016666666666666666));
         _loc4_.push(new Point(0.38333333333333336,0.15));
         _loc4_.push(new Point(0.35,0.45));
         _loc4_.push(new Point(-0.11666666666666667,0.9166666666666666));
         var _loc6_:b2FixtureDef = new PolygonDefinition(_loc4_,Materials.INSANESAW_HEAD);
         _loc3_.push(_loc6_);
         _loc4_ = [];
         _loc4_.push(new Point(-0.8833333333333333,-0.85));
         _loc4_.push(new Point(-0.45,-1.15));
         _loc4_.push(new Point(-0.11666666666666667,-0.7833333333333333));
         _loc4_.push(new Point(-0.5833333333333334,-0.21666666666666667));
         var _loc7_:b2FixtureDef = new PolygonDefinition(_loc4_,Materials.INSANESAW_HEAD);
         _loc3_.push(_loc7_);
         _loc4_ = [];
         _loc4_.push(new Point(-0.6833333333333333,0.4166666666666667));
         _loc4_.push(new Point(-0.45,-1.15));
         _loc4_.push(new Point(0.25,-0.38333333333333336));
         _loc4_.push(new Point(-0.18333333333333332,0.6833333333333333));
         var _loc8_:b2FixtureDef = new PolygonDefinition(_loc4_,Materials.INSANESAW_HEAD);
         _loc3_.push(_loc8_);
         _loc2_.push(this._factory.createDebris("crazygun.DebrisHead",_world,param1.terrain,_loc3_,param1.position.add(new Point(-0.13,-1)),new Point(0,-5),-1));
         _loc3_ = new Vector.<b2FixtureDef>();
         _loc3_.push(new RegularPolygonDefinition(new Point(0,0),0.5,8,Materials.INSANESAW_HEAD));
         _loc2_.push(this._factory.createDebris("WheelDebris",_world,param1.terrain,_loc3_,param1.position.add(new Point(-this._wheelOffset,0)),new Point(-1,-4),-1));
         _loc2_.push(this._factory.createDebris("WheelDebris",_world,param1.terrain,_loc3_,param1.position.add(new Point(this._wheelOffset,0)),new Point(1,-5),1));
         return _loc2_;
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
      
      private function getHeadFixture() : b2FixtureDef
      {
         var _loc1_:Array = [];
         _loc1_.push(new Point(0.53,0));
         _loc1_.push(new Point(-0.53,0));
         _loc1_.push(new Point(-0.33,-1.7));
         _loc1_.push(new Point(0.33,-1.7));
         return new PolygonDefinition(_loc1_,Materials.CRAZYGUN_HEAD);
      }
   }
}

