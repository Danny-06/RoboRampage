package com.miniclip.box2dgame.types
{
   import Box2D.Dynamics.b2FixtureDef;
   
   public class FixtureDefinition extends b2FixtureDef
   {
      
      public function FixtureDefinition()
      {
         super();
      }
      
      public function set material(param1:Material) : void
      {
         friction = param1.friction;
         density = param1.density;
         restitution = param1.restitution;
      }
      
      public function get material() : Material
      {
         return new Material(friction,density,restitution);
      }
   }
}

