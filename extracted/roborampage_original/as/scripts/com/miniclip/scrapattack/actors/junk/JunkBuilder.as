package com.miniclip.scrapattack.actors.junk
{
   import Box2D.Dynamics.b2Body;
   import Box2D.Dynamics.b2BodyDef;
   import Box2D.Dynamics.b2FixtureDef;
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.types.PolygonDefinition;
   import com.miniclip.scrapattack.actors.ActorBuilder;
   import com.miniclip.scrapattack.actors.Debris;
   import com.miniclip.scrapattack.utils.Materials;
   import flash.geom.Point;
   import flash.utils.Dictionary;
   
   public class JunkBuilder extends ActorBuilder
   {
      
      private var _types:Dictionary;
      
      private var _shapes:Dictionary;
      
      public function JunkBuilder(param1:World, param2:Number = 1)
      {
         super(param1,param2);
         this.populateDictionary();
      }
      
      private function populateDictionary() : void
      {
         var _loc1_:Array = null;
         this._types = new Dictionary();
         this._shapes = new Dictionary();
         this._shapes["junkMonkey"] = new Array();
         this._shapes["junkMonkey"].push(new Point(-0.37,-1.27));
         this._shapes["junkMonkey"].push(new Point(1.67,0.6));
         this._shapes["junkMonkey"].push(new Point(-0.23,1.17));
         this._shapes["junkMonkey"].push(new Point(-2.53,0.6));
         this._shapes["junkMonkeyLeft"] = new Array();
         this._shapes["junkMonkeyLeft"].push(new Point(-0.37,-1.27));
         this._shapes["junkMonkeyLeft"].push(new Point(0.2,0.13));
         this._shapes["junkMonkeyLeft"].push(new Point(-0.67,1.03));
         this._shapes["junkMonkeyLeft"].push(new Point(-2.53,0.6));
         this._shapes["junkMonkeyRight"] = new Array();
         this._shapes["junkMonkeyRight"].push(new Point(0.46,-1));
         this._shapes["junkMonkeyRight"].push(new Point(1.73,0.6));
         this._shapes["junkMonkeyRight"].push(new Point(0.07,1.17));
         this._shapes["junkMonkeyRight"].push(new Point(-0.33,0.43));
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.3,-1.17));
         _loc1_.push(new Point(2.37,-0.33));
         _loc1_.push(new Point(2.5,1.4));
         _loc1_.push(new Point(-2.07,2));
         _loc1_.push(new Point(-3.43,-0.37));
         this._shapes["junkMonsterTruck"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-3.43,-0.43));
         _loc1_.push(new Point(-1.8,0));
         _loc1_.push(new Point(-1.06,1.93));
         _loc1_.push(new Point(-2.57,2.47));
         this._shapes["junkMonsterTruckLeft1"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-1.07,-1.17));
         _loc1_.push(new Point(-0.03,0.5));
         _loc1_.push(new Point(-2.33,-0.23));
         this._shapes["junkMonsterTruckLeft2"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.53,-1.03));
         _loc1_.push(new Point(1.57,-0.17));
         _loc1_.push(new Point(-0.23,1.23));
         this._shapes["junkMonsterTruckRight1"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(1.33,-0.6));
         _loc1_.push(new Point(3.37,-0.33));
         _loc1_.push(new Point(1.93,1.47));
         _loc1_.push(new Point(0.47,0.97));
         this._shapes["junkMonsterTruckRight2"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(1.6,0.47));
         _loc1_.push(new Point(3.23,1.13));
         _loc1_.push(new Point(2.77,2.4));
         _loc1_.push(new Point(1.2,2.07));
         this._shapes["junkMonsterTruckWheel"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-1.73,-1.17));
         _loc1_.push(new Point(2.27,0.2));
         _loc1_.push(new Point(1.67,1.57));
         _loc1_.push(new Point(-2.6,1.43));
         this._shapes["junkAgeOfSpeed"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-1.7,-1.23));
         _loc1_.push(new Point(-0.1,-0.8));
         _loc1_.push(new Point(0.17,1.07));
         _loc1_.push(new Point(-2.63,0.6));
         this._shapes["junkAgeOfSpeedLeft"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.07,-0.87));
         _loc1_.push(new Point(2.37,0.63));
         _loc1_.push(new Point(1.37,1.67));
         _loc1_.push(new Point(-0.87,0.4));
         this._shapes["junkAgeOfSpeedRight"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.6,-1.53));
         _loc1_.push(new Point(1.17,0.13));
         _loc1_.push(new Point(-2.47,-0.33));
         this._shapes["junkJetSki"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-1.6,-0.63));
         _loc1_.push(new Point(-0.07,-0.53));
         _loc1_.push(new Point(0.03,0.4));
         _loc1_.push(new Point(-2.47,-0.03));
         this._shapes["junkJetSkiLeft"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.6,-0.53));
         _loc1_.push(new Point(1.17,0.13));
         _loc1_.push(new Point(-0.03,0.2));
         this._shapes["junkJetSkiRight"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.06,-0.1));
         _loc1_.push(new Point(1.8,-0.03));
         _loc1_.push(new Point(1.73,0.97));
         _loc1_.push(new Point(-0.67,1.13));
         this._shapes["junkMotocross"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(0.06,-0.17));
         _loc1_.push(new Point(-0.73,1.53));
         _loc1_.push(new Point(-1.13,0.97));
         this._shapes["junkMotocrossLeft"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(0.03,0.03));
         _loc1_.push(new Point(1.8,-0.03));
         _loc1_.push(new Point(1.93,1.23));
         _loc1_.push(new Point(0.33,0.93));
         this._shapes["junkMotocrossRight"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-1.8,-2.7));
         _loc1_.push(new Point(4.63,-1.1));
         _loc1_.push(new Point(1.53,1.97));
         _loc1_.push(new Point(-2.8,-0.43));
         this._shapes["airShow"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-2.97,-0.47));
         _loc1_.push(new Point(-1,-0.97));
         _loc1_.push(new Point(-0.87,0.43));
         this._shapes["airShowBody1"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.07,-1.37));
         _loc1_.push(new Point(1.03,-0.07));
         _loc1_.push(new Point(-1.27,0.23));
         this._shapes["airShowBody2"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(0.8,-1.2));
         _loc1_.push(new Point(3,-0.93));
         _loc1_.push(new Point(1.1,0));
         this._shapes["airShowBody3"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(2.33,-0.83));
         _loc1_.push(new Point(4.53,-2.4));
         _loc1_.push(new Point(4.23,-0.17));
         this._shapes["airShowTail"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-0.13,0));
         _loc1_.push(new Point(1.33,-0.3));
         _loc1_.push(new Point(1.87,1.07));
         _loc1_.push(new Point(0.8,1.27));
         this._shapes["airShowWingBottom1"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(0.73,1.23));
         _loc1_.push(new Point(1.87,1.03));
         _loc1_.push(new Point(2.23,2.5));
         _loc1_.push(new Point(1.6,2.6));
         this._shapes["airShowWingBottom2"] = _loc1_;
         _loc1_ = new Array();
         _loc1_.push(new Point(-2.7,-3.1));
         _loc1_.push(new Point(-1.8,-3.13));
         _loc1_.push(new Point(-0.06,-1.3));
         _loc1_.push(new Point(-0.63,-0.6));
         this._shapes["airShowWingTop"] = _loc1_;
         this.addJunkType(new JunkType("junkMonkey",["junkMonkeyLeft","junkMonkeyRight"]));
         this.addJunkType(new JunkType("junkMonsterTruck",["junkMonsterTruckLeft1","junkMonsterTruckLeft2","junkMonsterTruckRight1","junkMonsterTruckRight2","junkMonsterTruckWheel"]));
         this.addJunkType(new JunkType("junkAgeOfSpeed",["junkAgeOfSpeedLeft","junkAgeOfSpeedRight"]));
         this.addJunkType(new JunkType("junkJetSki",["junkJetSkiLeft","junkJetSkiRight"]));
         this.addJunkType(new JunkType("junkMotocross",["junkMotocrossLeft","junkMotocrossRight"]));
         this.addJunkType(new JunkType("airShow",["airShowBody1","airShowBody2","airShowBody3","airShowTail","airShowWingBottom1","airShowWingBottom2","airShowWingTop"]));
      }
      
      private function addJunkType(param1:JunkType) : void
      {
         this._types[param1.body] = param1;
      }
      
      public function getDebris(param1:JunkRobot, param2:Array) : Vector.<Actor>
      {
         var _loc6_:String = null;
         var _loc7_:Vector.<b2FixtureDef> = null;
         var _loc8_:Point = null;
         var _loc9_:Number = NaN;
         var _loc10_:Point = null;
         var _loc11_:Number = NaN;
         var _loc12_:Number = NaN;
         var _loc13_:Debris = null;
         var _loc3_:Vector.<Actor> = new Vector.<Actor>();
         var _loc4_:uint = param2.length;
         var _loc5_:int = 0;
         while(_loc5_ < _loc4_)
         {
            _loc6_ = param2[_loc5_];
            _loc7_ = new Vector.<b2FixtureDef>();
            _loc7_.push(this.getFixtureDef(this._shapes[_loc6_]));
            _loc8_ = param1.position.clone();
            _loc9_ = Math.random() * 2 - 1;
            _loc10_ = new Point(_loc9_,-3);
            _loc11_ = param1.angularVelocity;
            _loc12_ = 10;
            _loc13_ = new Debris(_loc6_,_world,param1.terrain,_loc7_,_loc8_,_loc10_,_loc11_,_loc12_);
            _loc13_.setAngle(param1.angle);
            _loc3_.push(_loc13_);
            _loc5_++;
         }
         return _loc3_;
      }
      
      public function getBody(param1:String) : b2Body
      {
         var _loc2_:Array = this._shapes[param1];
         var _loc3_:b2BodyDef = new b2BodyDef();
         _loc3_.type = b2Body.b2_dynamicBody;
         _loc3_.fixedRotation = false;
         _loc3_.allowSleep = false;
         _loc3_.linearDamping = 0.5;
         _loc3_.angularVelocity = Math.random() * 4 - 2;
         var _loc4_:b2Body = _world.world.CreateBody(_loc3_);
         _loc4_.CreateFixture(this.getFixtureDef(_loc2_));
         return _loc4_;
      }
      
      private function getFixtureDef(param1:Array) : b2FixtureDef
      {
         return new PolygonDefinition(param1,Materials.JUNK);
      }
      
      public function getType(param1:String) : JunkType
      {
         return this._types[param1];
      }
   }
}

