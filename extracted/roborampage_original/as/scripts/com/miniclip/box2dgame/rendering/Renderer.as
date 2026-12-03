package com.miniclip.box2dgame.rendering
{
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.events.GameEvent;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.utils.Dictionary;
   
   public class Renderer extends Sprite
   {
      
      protected var _world:World;
      
      protected var _camera:RendererCamera;
      
      protected var _controllers:Dictionary;
      
      protected var _compo:Sprite;
      
      protected var _background:Sprite;
      
      protected var _overlay:Sprite;
      
      private var _parallaxControllers:Vector.<ParallaxPanelController> = new Vector.<ParallaxPanelController>();
      
      public function Renderer(param1:World, param2:RendererCamera)
      {
         super();
         this._background = this.addLayer();
         this._compo = this.addLayer();
         this._overlay = this.addLayer();
         this._controllers = new Dictionary(true);
         this._world = param1;
         if(!this._world)
         {
            throw "[Renderer] You must provide a non null World reference.";
         }
         this._world.addEventListener(Event.ADDED,this.handleAddedActor,false,0,true);
         this._world.addEventListener(Event.REMOVED,this.handleRemovedActor,false,0,true);
      }
      
      public function destroy() : void
      {
         this.clearControllers();
      }
      
      public function init() : void
      {
         this.clearControllers();
         this.initControllers();
      }
      
      public function addLayer() : Sprite
      {
         var _loc1_:Sprite = new Sprite();
         _loc1_.mouseEnabled = false;
         _loc1_.mouseChildren = false;
         addChild(_loc1_);
         return _loc1_;
      }
      
      public function update() : void
      {
         var _loc1_:ActorSpriteCtrl = null;
         var _loc2_:uint = 0;
         var _loc3_:int = 0;
         var _loc4_:ParallaxPanelController = null;
         this._camera.update();
         for each(_loc1_ in this._controllers)
         {
            _loc1_.update();
         }
         _loc2_ = this._parallaxControllers.length;
         _loc3_ = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = this._parallaxControllers[_loc3_];
            _loc4_.update();
            _loc3_++;
         }
         this.adjustToCamera();
      }
      
      public function addParallaxPanel(param1:ParallaxPanelController) : void
      {
         param1.camera = this._camera;
         this._parallaxControllers.push(param1);
      }
      
      public function removeParallaxPanel(param1:ParallaxPanelController) : void
      {
         throw "not implemented!";
      }
      
      private function clearControllers() : void
      {
         var _loc1_:ActorSpriteCtrl = null;
         var _loc2_:ParallaxPanelController = null;
         for each(_loc1_ in this._controllers)
         {
            if(_loc1_)
            {
               _loc1_.destroy();
            }
         }
         this._controllers = new Dictionary(true);
         for each(_loc2_ in this._parallaxControllers)
         {
            if(_loc2_)
            {
               _loc2_.destroy();
            }
         }
         this._parallaxControllers = new Vector.<ParallaxPanelController>();
      }
      
      protected function adjustToCamera() : void
      {
         this.x = -this._camera.position.x;
         this.y = -this._camera.position.y;
         this.scaleX = this.scaleY = this._camera.zoom;
      }
      
      protected function getSpriteController(param1:Actor) : ActorSpriteCtrl
      {
         return new ActorSpriteCtrl(this,this.compo,this.scale,param1);
      }
      
      protected function initControllers() : void
      {
         var _loc4_:Actor = null;
         var _loc1_:Vector.<Actor> = this._world.actors;
         var _loc2_:uint = _loc1_.length;
         var _loc3_:int = 0;
         while(_loc3_ < _loc2_)
         {
            _loc4_ = _loc1_[_loc3_];
            this.addController(_loc4_);
            _loc3_++;
         }
      }
      
      protected function addController(param1:Actor) : void
      {
         var _loc2_:ActorSpriteCtrl = this.getSpriteController(param1);
         if(_loc2_)
         {
            this._controllers[param1] = _loc2_;
         }
      }
      
      protected function removeController(param1:Actor) : void
      {
         var _loc2_:ActorSpriteCtrl = this._controllers[param1];
         if(_loc2_)
         {
            _loc2_.destroy();
            delete this._controllers[param1];
         }
      }
      
      protected function handleAddedActor(param1:GameEvent) : void
      {
         this.addController(param1.data as Actor);
      }
      
      protected function handleRemovedActor(param1:GameEvent) : void
      {
         this.removeController(param1.data as Actor);
      }
      
      public function get scale() : Number
      {
         return this._camera.renderScale;
      }
      
      public function get compo() : Sprite
      {
         return this._compo;
      }
      
      public function get background() : Sprite
      {
         return this._background;
      }
      
      public function get overlay() : Sprite
      {
         return this._overlay;
      }
   }
}

