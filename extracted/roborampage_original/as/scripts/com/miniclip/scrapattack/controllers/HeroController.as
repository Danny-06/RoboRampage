package com.miniclip.scrapattack.controllers
{
   import com.miniclip.box2dgame.actions.Action;
   import com.miniclip.box2dgame.actions.Jump;
   import com.miniclip.box2dgame.actions.Shoot;
   import com.miniclip.box2dgame.actions.Stand;
   import com.miniclip.box2dgame.actions.StopShooting;
   import com.miniclip.box2dgame.actions.Walk;
   import com.miniclip.scrapattack.actions.Aim;
   import com.miniclip.scrapattack.actions.ChangeWeapon;
   import com.miniclip.scrapattack.actions.Duck;
   import com.miniclip.scrapattack.actions.JetPackAction;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.actors.robome.states.Ducking;
   import flash.geom.Point;
   import flash.ui.Keyboard;
   
   public class HeroController extends CharacterController
   {
      
      public static const HERO_DUAL_DEFINITIONS:Object = {
         "left":Keyboard.LEFT,
         "right":Keyboard.RIGHT,
         "up":Keyboard.UP,
         "down":Keyboard.DOWN,
         "altLeft":65,
         "altRight":68,
         "altUp":87,
         "altDown":83,
         "alt2Left":100,
         "alt2Right":102,
         "alt2Up":104,
         "alt2Down":98,
         "action":InputManager.MOUSE_LEFT,
         "altAction":InputManager.MOUSE_LEFT,
         "weaponPrev":Keyboard.DELETE,
         "weaponNext":Keyboard.PAGE_DOWN,
         "altWeaponPrev":81,
         "altWeaponNext":69
      };
      
      protected var _definitions:Object;
      
      protected var _allowed:Object = {
         "up":true,
         "left":true,
         "right":true,
         "down":true,
         "weapon":true
      };
      
      protected var _lastMouseLeftState:Boolean = false;
      
      public function HeroController(param1:Object = null)
      {
         super();
         this.init(param1);
      }
      
      private function init(param1:Object = null) : void
      {
         if(param1 == null)
         {
            param1 = HERO_DUAL_DEFINITIONS;
         }
         this._definitions = param1;
      }
      
      override public function step(param1:Number) : void
      {
         var _loc2_:Action = null;
         if(this.robome.currentState is Ducking)
         {
            _loc2_ = this.stepOnGround();
         }
         else
         {
            _loc2_ = this.robome.onGround ? this.stepOnGround() : this.stepOnAir();
         }
         if(!_loc2_)
         {
            _loc2_ = this.stepWalking();
         }
         if(_loc2_)
         {
            _character.performAction(_loc2_);
         }
         this.stepAction();
         this.stepWeapons();
      }
      
      private function stepOnGround() : Action
      {
         var _loc1_:Action = null;
         var _loc2_:Boolean = InputManager.isDown(this._definitions.up) || InputManager.isDown(this._definitions.altUp) || InputManager.isDown(this._definitions.alt2Up);
         var _loc3_:Boolean = InputManager.isDown(this._definitions.down) || InputManager.isDown(this._definitions.altDown) || InputManager.isDown(this._definitions.alt2Down);
         if(_loc2_)
         {
            if(this._allowed.up)
            {
               _loc1_ = new Jump();
            }
            this._allowed.up = false;
         }
         else
         {
            this._allowed.up = true;
            if(_loc3_)
            {
               if(!(this.robome.currentState is Ducking))
               {
                  _loc1_ = new Duck();
               }
            }
            else if(this.robome.currentState is Ducking)
            {
               _loc1_ = new Stand();
            }
         }
         _character.performAction(new JetPackAction(false));
         return _loc1_;
      }
      
      private function stepOnAir() : Action
      {
         var _loc3_:Boolean = false;
         var _loc1_:Boolean = false;
         if(_character.linearVelocity.y > 0 || (_character as RoboMe).jetpack.activated)
         {
            _loc3_ = InputManager.isDown(this._definitions.up) || InputManager.isDown(this._definitions.altUp) || InputManager.isDown(this._definitions.alt2Up);
            _loc1_ = _loc3_;
         }
         var _loc2_:Boolean = InputManager.isDown(this._definitions.down) || InputManager.isDown(this._definitions.altDown) || InputManager.isDown(this._definitions.alt2Down);
         if(_loc2_)
         {
            if(!(this.robome.currentState is Ducking))
            {
               _character.performAction(new Duck());
            }
         }
         _character.performAction(new JetPackAction(_loc1_));
         return null;
      }
      
      private function stepWalking() : Action
      {
         var _loc1_:Action = null;
         var _loc2_:Boolean = InputManager.isDown(this._definitions.right) || InputManager.isDown(this._definitions.altRight) || InputManager.isDown(this._definitions.alt2Right);
         var _loc3_:Boolean = InputManager.isDown(this._definitions.left) || InputManager.isDown(this._definitions.altLeft) || InputManager.isDown(this._definitions.alt2Left);
         if(!(this.robome.currentState is Ducking))
         {
            _loc1_ = new Stand();
            if(_loc3_ && !_loc2_)
            {
               _loc1_ = new Walk(-1);
            }
            if(_loc2_ && !_loc3_)
            {
               _loc1_ = new Walk(1);
            }
         }
         return _loc1_;
      }
      
      private function stepAction() : void
      {
         var _loc1_:Point = InputManager.getMousePosition();
         _loc1_.x /= InputManager.renderScale;
         _loc1_.y /= InputManager.renderScale;
         var _loc2_:Boolean = InputManager.isDown(this._definitions.action) || InputManager.isDown(this._definitions.altAction);
         var _loc3_:Action = _loc2_ ? new Shoot(_loc1_) : new Aim(_loc1_);
         if(this._lastMouseLeftState == true && _loc2_ == false)
         {
            this._lastMouseLeftState = false;
            _character.performAction(new StopShooting());
         }
         this._lastMouseLeftState = _loc2_;
         _character.performAction(_loc3_);
      }
      
      private function stepWeapons() : void
      {
         var _loc1_:Boolean = InputManager.isDown(this._definitions.weaponPrev) || InputManager.isDown(this._definitions.altWeaponPrev);
         var _loc2_:Boolean = InputManager.isDown(this._definitions.weaponNext) || InputManager.isDown(this._definitions.altWeaponNext);
         if(this._allowed.weapon)
         {
            if(_loc2_)
            {
               _character.performAction(new ChangeWeapon(1));
               this._allowed.weapon = false;
            }
            if(_loc1_)
            {
               _character.performAction(new ChangeWeapon(-1));
               this._allowed.weapon = false;
            }
         }
         if(!_loc1_ && !_loc2_)
         {
            this._allowed.weapon = true;
         }
         var _loc3_:Number = InputManager.getMouseWheelDelta();
         if(_loc3_ != 0)
         {
            _character.performAction(new ChangeWeapon(_loc3_ / Math.abs(_loc3_)));
         }
      }
      
      private function get robome() : RoboMe
      {
         return _character as RoboMe;
      }
   }
}

