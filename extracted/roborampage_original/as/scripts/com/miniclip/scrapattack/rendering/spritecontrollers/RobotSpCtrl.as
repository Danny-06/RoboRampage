package com.miniclip.scrapattack.rendering.spritecontrollers
{
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.rendering.CharacterSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.scrapattack.actors.BaseRobot;
   import com.miniclip.scrapattack.particles.core.EmitterManager;
   import com.miniclip.scrapattack.rendering.ScrapAttackRenderer;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.geom.ColorTransform;
   import flash.utils.Dictionary;
   
   public class RobotSpCtrl extends CharacterSpriteCtrl
   {
      
      protected var _poses:Dictionary = new Dictionary();
      
      protected var _tinter:Tinter;
      
      public function RobotSpCtrl(param1:Renderer, param2:DisplayObjectContainer, param3:Number, param4:Actor = null, param5:* = null)
      {
         super(param1,param2,param3,param4,param5);
      }
      
      public function drawHit() : void
      {
         var _loc1_:BaseRobot = actor as BaseRobot;
         if(_loc1_.isHit())
         {
            this._tinter.start();
         }
         this._tinter.update();
      }
      
      override protected function setDisplayObject(param1:DisplayObject) : void
      {
         super.setDisplayObject(param1);
         this.initTinter();
      }
      
      protected function initTinter() : void
      {
         var _loc1_:Number = 0.6;
         var _loc2_:Vector.<DisplayObject> = new Vector.<DisplayObject>();
         _loc2_.push(dspObj);
         this._tinter = new Tinter(new ColorTransform(1 - _loc1_,1 - _loc1_,1 - _loc1_,1,255 * _loc1_,0,0,0),10,_loc2_);
      }
      
      protected function addPoseClip(param1:String, param2:DisplayObjectContainer) : void
      {
         this._poses[param1] = param2.getChildByName(param1) as MovieClip;
         this._poses[param1].stop();
      }
      
      protected function get emitterManager() : EmitterManager
      {
         return (renderer as ScrapAttackRenderer).effectsManager.emitterManager;
      }
   }
}

