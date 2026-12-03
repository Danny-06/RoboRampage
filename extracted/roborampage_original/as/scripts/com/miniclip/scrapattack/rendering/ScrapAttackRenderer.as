package com.miniclip.scrapattack.rendering
{
   import com.miniclip.box2dgame.World;
   import com.miniclip.box2dgame.actors.Actor;
   import com.miniclip.box2dgame.actors.Projectile;
   import com.miniclip.box2dgame.events.GameEvent;
   import com.miniclip.box2dgame.rendering.ActorSpriteCtrl;
   import com.miniclip.box2dgame.rendering.Renderer;
   import com.miniclip.box2dgame.rendering.RendererCamera;
   import com.miniclip.scrapattack.actors.BonusActor;
   import com.miniclip.scrapattack.actors.Debris;
   import com.miniclip.scrapattack.actors.Explosion;
   import com.miniclip.scrapattack.actors.blimps.Blimp;
   import com.miniclip.scrapattack.actors.bosses.BossActor;
   import com.miniclip.scrapattack.actors.crazygun.CrazyGun;
   import com.miniclip.scrapattack.actors.dronebopper.DroneBopperActor;
   import com.miniclip.scrapattack.actors.insanesaw.InsaneSaw;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.actors.robomedefeated.RoboMeDefeated;
   import com.miniclip.scrapattack.gadgets.BazookaAimCursor;
   import com.miniclip.scrapattack.gadgets.Bullet;
   import com.miniclip.scrapattack.gadgets.FlamethrowerBullet;
   import com.miniclip.scrapattack.gadgets.Rocket;
   import com.miniclip.scrapattack.gadgets.TazerRay;
   import com.miniclip.scrapattack.rendering.spritecontrollers.BazookaAimCursorSprCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.BlimpSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.BossSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.BulletSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.CrazyGunSpriteCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.DebrisSpriteCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.DroneBopperSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.ExplosionSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.FlamethrowerBulletSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.InsaneSawSpriteCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.ProjectileSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.RoboMeDefeatedSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.RoboMeSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.RocketSpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.TazerRaySpCtrl;
   import com.miniclip.scrapattack.rendering.spritecontrollers.TerrainSpriteCtrl;
   import com.miniclip.terraingame.actors.TerrainActor;
   import flash.display.BitmapData;
   import flash.display.Sprite;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.utils.getDefinitionByName;
   
   public class ScrapAttackRenderer extends Renderer
   {
      
      private var _windowSprite:Sprite;
      
      private var _terrain:TerrainSpriteCtrl;
      
      private var _layerFX:Sprite;
      
      private var _layerHeroLegs:Sprite;
      
      private var _layerTerrain:Sprite;
      
      private var _layerEnemies:Sprite;
      
      private var _layerBullets:Sprite;
      
      private var _layerHeroWeapon:Sprite;
      
      private var _playerAvatar:BitmapData;
      
      private var _effectsManager:EffectsManager;
      
      private var _bazookaAimCursor:Sprite;
      
      public function ScrapAttackRenderer(param1:World, param2:RendererCamera, param3:BitmapData = null)
      {
         super(param1,param2);
         _camera = param2;
         this._playerAvatar = param3;
         this._effectsManager = new EffectsManager();
      }
      
      override public function destroy() : void
      {
         this._playerAvatar = null;
         super.destroy();
      }
      
      override public function init() : void
      {
         this._layerHeroLegs = _compo.addChild(new Sprite()) as Sprite;
         this._layerTerrain = _compo.addChild(new Sprite()) as Sprite;
         this._layerEnemies = _compo.addChild(new Sprite()) as Sprite;
         this._layerBullets = _compo.addChild(new Sprite()) as Sprite;
         this._layerHeroWeapon = _compo.addChild(new Sprite()) as Sprite;
         this._layerFX = _compo.addChild(new Sprite()) as Sprite;
         super.init();
      }
      
      override public function update() : void
      {
         super.update();
         this._effectsManager.update();
      }
      
      override protected function adjustToCamera() : void
      {
         this.x = -_camera.position.x;
         this.y = -_camera.position.y;
         this.scaleX = this.scaleY = _camera.zoom;
         if(this._bazookaAimCursor != null)
         {
            this._bazookaAimCursor.scaleX = this._bazookaAimCursor.scaleY = 1 / _camera.zoom;
         }
      }
      
      override protected function getSpriteController(param1:Actor) : ActorSpriteCtrl
      {
         var _loc2_:ActorSpriteCtrl = null;
         var _loc3_:Class = null;
         if(param1 is RoboMe)
         {
            _loc2_ = new RoboMeSpCtrl(this,this._layerHeroWeapon,this._layerHeroLegs,scale,param1,null,this._playerAvatar);
         }
         else if(param1 is RoboMeDefeated)
         {
            _loc2_ = new RoboMeDefeatedSpCtrl(this,this._layerHeroWeapon,scale,param1,null);
         }
         else if(param1 is TerrainActor)
         {
            this._terrain = new TerrainSpriteCtrl(this,this._layerTerrain,scale,param1);
            _loc2_ = this._terrain;
         }
         else if(param1 is Debris)
         {
            _loc2_ = new DebrisSpriteCtrl(this,this._layerTerrain,scale,param1);
         }
         else if(param1 is InsaneSaw)
         {
            _loc2_ = new InsaneSawSpriteCtrl(this,this._layerEnemies,this._layerFX,scale,param1);
         }
         else if(param1 is CrazyGun)
         {
            _loc2_ = new CrazyGunSpriteCtrl(this,this._layerEnemies,scale,param1);
         }
         else if(param1 is Blimp)
         {
            _loc2_ = new BlimpSpCtrl(this,this._layerEnemies,scale,param1);
         }
         else if(param1 is FlamethrowerBullet)
         {
            _loc2_ = new FlamethrowerBulletSpCtrl(this,this._layerFX,scale,param1);
         }
         else if(param1 is Bullet)
         {
            _loc2_ = new BulletSpCtrl(this,this._layerBullets,scale,param1);
         }
         else if(param1 is TazerRay)
         {
            _loc2_ = new TazerRaySpCtrl(this,this._layerFX,scale,param1);
         }
         else if(param1 is Rocket)
         {
            _loc2_ = new RocketSpCtrl(this,this._layerBullets,scale,param1);
         }
         else if(param1 is Projectile)
         {
            _loc2_ = new ProjectileSpCtrl(this,this._layerBullets,scale,param1);
         }
         else if(param1 is Explosion)
         {
            _loc2_ = new ExplosionSpCtrl(this,this._layerFX,scale,param1);
         }
         else if(param1 is BonusActor)
         {
            _loc2_ = new ActorSpriteCtrl(this,this._layerTerrain,scale,param1);
         }
         else if(param1 is BossActor)
         {
            _loc2_ = new BossSpCtrl(this,this._layerEnemies,this._layerTerrain,scale,param1);
         }
         else if(param1 is DroneBopperActor)
         {
            _loc2_ = new DroneBopperSpCtrl(this,this._layerEnemies,scale,param1);
         }
         else if(param1 is BazookaAimCursor)
         {
            if(this._bazookaAimCursor == null)
            {
               _loc3_ = getDefinitionByName("assets.BazookaAim") as Class;
               this._bazookaAimCursor = new _loc3_();
            }
            (param1 as BazookaAimCursor).target = new Point(-100,-100);
            _loc2_ = new BazookaAimCursorSprCtrl(this,this._layerFX,scale,param1,this._bazookaAimCursor);
         }
         else
         {
            _loc2_ = new ActorSpriteCtrl(this,this._layerFX,scale,param1);
         }
         return _loc2_;
      }
      
      override protected function addController(param1:Actor) : void
      {
         super.addController(param1);
         var _loc2_:ActorSpriteCtrl = _controllers[param1] as ActorSpriteCtrl;
         if(!_loc2_)
         {
            return;
         }
      }
      
      override protected function removeController(param1:Actor) : void
      {
         var _loc2_:DebrisSpriteCtrl = null;
         if(param1 is Debris)
         {
            _loc2_ = _controllers[param1] as DebrisSpriteCtrl;
            if(_loc2_)
            {
               this._terrain.addDebris(_loc2_.getBitmap());
            }
         }
         super.removeController(param1);
      }
      
      override protected function handleRemovedActor(param1:GameEvent) : void
      {
         super.handleRemovedActor(param1);
      }
      
      private function drawWindow() : void
      {
         var _loc1_:Rectangle = _camera.targetWindow.clone();
         _loc1_.x *= scale;
         _loc1_.y *= scale;
         _loc1_.width *= scale;
         _loc1_.height *= scale;
         if(!this._windowSprite)
         {
            this._windowSprite = addChild(new Sprite()) as Sprite;
         }
         this._windowSprite.graphics.clear();
         this._windowSprite.graphics.lineStyle(2,16777215,1,true);
         this._windowSprite.graphics.beginFill(16777215,0.2);
         this._windowSprite.graphics.drawRect(_loc1_.left,_loc1_.top,_loc1_.width,_loc1_.height);
         this._windowSprite.graphics.lineStyle(1,16777215,0.5,true);
         this._windowSprite.graphics.moveTo(_loc1_.left,_loc1_.top);
         this._windowSprite.graphics.lineTo(_loc1_.right,_loc1_.bottom);
         this._windowSprite.graphics.moveTo(_loc1_.left,_loc1_.bottom);
         this._windowSprite.graphics.lineTo(_loc1_.right,_loc1_.top);
         this._windowSprite.graphics.endFill();
      }
      
      public function get targetWindow() : Rectangle
      {
         return _camera.targetWindow;
      }
      
      public function get camera() : RendererCamera
      {
         return _camera;
      }
      
      public function get effectsManager() : EffectsManager
      {
         return this._effectsManager;
      }
   }
}

