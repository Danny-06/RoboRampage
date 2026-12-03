package com.miniclip.scrapattack.hud
{
   import assets.MainHud;
   import assets.PausedOverlay;
   import assets.junkArrow;
   import com.miniclip.box2dgame.rendering.RendererCamera;
   import com.miniclip.scrapattack.actors.robome.RoboMe;
   import com.miniclip.scrapattack.gadgets.UpgradeableGun;
   import com.miniclip.scrapattack.utils.ClassUtil;
   import fl.motion.easing.Quadratic;
   import fl.transitions.Tween;
   import fl.transitions.TweenEvent;
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.events.TimerEvent;
   import flash.filters.GlowFilter;
   import flash.geom.Point;
   import flash.text.AntiAliasType;
   import flash.text.Font;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.text.TextFormatAlign;
   import flash.utils.Timer;
   
   public class HUD extends Component
   {
      
      public var font0:Class = HUD_font0;
      
      private var _robome:RoboMe;
      
      private var _camera:RendererCamera;
      
      private var _score:int = -1;
      
      private var _pause:Button;
      
      private var _hudMessages:MovieClip;
      
      private var _titles:Sprite;
      
      private var _heightInfoWrapper:Sprite;
      
      private var _heightInfo:TextField;
      
      private var _heightInfoTween:Tween;
      
      private var _heightElevationPoint:Point;
      
      private var _removeTween:Tween;
      
      private var _alphaTween:Tween;
      
      private var _heightScore:MovieClip;
      
      private var _heightScoreText:TextField;
      
      private var _heightScoreTextFormat:TextFormat;
      
      private var _heightScoreFtFormat:TextFormat;
      
      private var _weaponBars:Vector.<PowerBar>;
      
      private var _activeWeaponBar:PowerBar;
      
      private var _healthBar:HealthBar;
      
      private var _dangerOverlay:Sprite;
      
      private var _lastHealth:Number;
      
      private var _pausedOverlay:MovieClip;
      
      private var _junkArrow:junkArrow;
      
      private var _timer:Timer;
      
      public function HUD(param1:RoboMe, param2:RendererCamera)
      {
         super();
         this._robome = param1;
         this._camera = param2;
         var _loc3_:MainHud = new MainHud();
         addChild(_loc3_);
         var _loc4_:Vector.<UpgradeableGun> = param1.inventory;
         this._weaponBars = new Vector.<PowerBar>();
         this._weaponBars[0] = new PowerBar(_loc3_.getChildByName("barMinigun") as MovieClip,"MINIGUN",_loc4_[0]);
         this._weaponBars[1] = new PowerBar(_loc3_.getChildByName("barBazooka") as MovieClip,"BAZOOKA",_loc4_[1]);
         this._weaponBars[2] = new PowerBar(_loc3_.getChildByName("barFlamethrower") as MovieClip,"FLAMETHROWER",_loc4_[2]);
         this._weaponBars[3] = new PowerBar(_loc3_.getChildByName("barTazer") as MovieClip,"TAZER",_loc4_[3]);
         this._healthBar = new HealthBar(_loc3_.getChildByName("barEnergy") as MovieClip);
         this._pause = new Button(_loc3_.getChildByName("buttonPause") as MovieClip,2,1);
         this._pause.addEventListener(MouseEvent.CLICK,this.handlePauseClicked);
         Font.registerFont(this.font0 as Class);
         this._junkArrow = new junkArrow();
         addChild(this._junkArrow);
         this._junkArrow.visible = false;
         this._hudMessages = _loc3_.getChildByName("waveTitles") as MovieClip;
         var _loc5_:TextField = this._hudMessages.getChildByName("text") as TextField;
         _loc5_.selectable = false;
         _loc5_.multiline = true;
         _loc5_.wordWrap = true;
         _loc5_.embedFonts = true;
         _loc5_.antiAliasType = AntiAliasType.ADVANCED;
         var _loc6_:TextFormat = new TextFormat();
         _loc6_.font = "f0";
         _loc6_.size = 40;
         _loc6_.letterSpacing = -3;
         _loc6_.leading = -5;
         _loc6_.color = 16777215;
         _loc6_.align = TextFormatAlign.CENTER;
         _loc5_.defaultTextFormat = _loc6_;
         this._hudMessages.visible = false;
         this._heightScoreTextFormat = new TextFormat();
         this._heightScoreTextFormat.font = "f0";
         this._heightScoreTextFormat.size = 60;
         this._heightScoreTextFormat.color = 16777215;
         this._heightScoreTextFormat.align = TextFormatAlign.CENTER;
         this._heightScoreTextFormat.letterSpacing = -4;
         this._heightScore = _loc3_.getChildByName("heightScore") as MovieClip;
         this._heightScoreText = this._heightScore.getChildByName("heightScoreText") as TextField;
         this._heightScoreText.selectable = false;
         this._heightScoreText.defaultTextFormat = this._heightScoreTextFormat;
         this._heightScoreText.text = "123";
         this._heightScoreFtFormat = new TextFormat();
         this._heightScoreFtFormat.font = "f0";
         this._heightScoreFtFormat.size = 20;
         this._heightScoreFtFormat.color = 16777215;
         this._heightScoreFtFormat.align = TextFormatAlign.LEFT;
         this._heightInfoWrapper = new Sprite();
         addChild(this._heightInfoWrapper);
         var _loc7_:TextFormat = new TextFormat();
         _loc7_.font = "f0";
         _loc7_.size = 20;
         _loc7_.letterSpacing = -2;
         _loc7_.color = 16777215;
         _loc7_.align = TextFormatAlign.CENTER;
         this._heightInfo = new TextField();
         this._heightInfo.embedFonts = true;
         this._heightInfo.textColor = 16777215;
         this._heightInfo.selectable = false;
         this._heightInfo.x = 400;
         this._heightInfo.y = 0;
         this._heightInfo.defaultTextFormat = _loc7_;
         this._heightInfoWrapper.addChild(this._heightInfo);
         this._heightInfo.filters = [new GlowFilter(0,1,2,2,2)];
         this._dangerOverlay = new Sprite();
         this._dangerOverlay.graphics.beginFill(16711680);
         this._dangerOverlay.graphics.drawRect(0,0,600,600);
         this._dangerOverlay.graphics.endFill();
         this._dangerOverlay.alpha = 0;
         this._dangerOverlay.mouseEnabled = false;
         addChild(this._dangerOverlay);
         this._lastHealth = this._robome.health;
         this._pausedOverlay = new PausedOverlay();
         this._pausedOverlay.buttonMode = true;
         this._pausedOverlay.useHandCursor = true;
         this._pausedOverlay.visible = false;
         addChild(this._pausedOverlay);
         _width = 600;
         _height = 600;
         this.redraw();
         this.updateScore(0,null);
      }
      
      public static function createTextFormat(param1:int, param2:int = 12, param3:Number = 0) : TextFormat
      {
         var _loc4_:TextFormat = new TextFormat();
         _loc4_.color = param1;
         _loc4_.font = "f0";
         _loc4_.size = param2;
         _loc4_.align = TextFormatAlign.CENTER;
         _loc4_.letterSpacing = param3;
         return _loc4_;
      }
      
      public function destroy() : void
      {
         this._robome = null;
         this._camera = null;
      }
      
      public function showJunkArrow(param1:Number) : void
      {
         param1 = param1 * 30 - 300;
         var _loc2_:Number = 65;
         this._junkArrow.x = param1;
         this._junkArrow.y = _loc2_;
         this._junkArrow.gotoAndPlay(1);
         this._junkArrow.visible = true;
         this._junkArrow.addEventListener(Event.ENTER_FRAME,this.handleJunkArrow);
      }
      
      private function handleJunkArrow(param1:Event) : void
      {
         if(this._junkArrow.currentFrame == this._junkArrow.totalFrames)
         {
            this._junkArrow.stop();
         }
      }
      
      public function updateScore(param1:Number, param2:Point) : void
      {
         var _loc3_:String = null;
         param1 = Math.round(param1);
         if(param1 > this._score)
         {
            this._score = param1;
            _loc3_ = "" + this._score;
            _loc3_ = _loc3_.replace(/(\d)(?=(\d\d\d)+$)/g,"$1,");
            this._heightScoreText.text = _loc3_ + " ft";
            this._heightScoreText.setTextFormat(this._heightScoreFtFormat);
            this._heightScoreText.setTextFormat(this._heightScoreTextFormat,0,this._heightScoreText.text.length - 3);
            this.autosize(this._heightScoreText);
            this._heightScore.x = _width / 2 - this._heightScoreText.width / 2;
            this._heightScore.y = 30 - this._heightScoreText.textHeight / 2;
            if(param2 != null)
            {
               this.updateHeightInfo(param2);
            }
         }
      }
      
      private function autosize(param1:TextField) : void
      {
         var _loc2_:int = 210;
         var _loc3_:TextFormat = param1.getTextFormat();
         var _loc4_:* = 60;
         while(param1.textWidth > _loc2_)
         {
            _loc4_--;
            _loc3_.size = _loc4_;
            param1.setTextFormat(_loc3_,0,param1.text.length - 3);
         }
      }
      
      private function updateHeightInfo(param1:Point) : void
      {
         if(this._heightElevationPoint != null && this._heightElevationPoint.y <= param1.y)
         {
            return;
         }
         if(this._heightInfoTween != null)
         {
            this._heightInfoTween.stop();
            this.handleMotionFinished();
         }
         this._heightElevationPoint = param1.clone();
         this._heightInfo.text = this._score + " ft";
         var _loc2_:Number = this._heightElevationPoint.x * 30 - this._heightInfo.width / 2;
         var _loc3_:Number = param1.y * 30 - this._heightInfo.textHeight - 4;
         var _loc4_:Number = this._heightInfo.y == 0 ? _loc3_ + 50 : this._heightInfo.y;
         this._heightInfo.x = _loc2_;
         this._heightInfoTween = new Tween(this._heightInfo,"y",Quadratic.easeOut,_loc4_,_loc3_,1,true);
         this._alphaTween = new Tween(this._heightInfo,"alpha",Quadratic.easeIn,0,1,0.5,true);
         this._removeTween = new Tween(null,"",null,0,0,1.5,true);
         this._removeTween.addEventListener(TweenEvent.MOTION_FINISH,this.handleMotionFinished);
         this._heightInfo.visible = true;
      }
      
      private function handleMotionFinished(param1:TweenEvent = null) : void
      {
         this._removeTween.stop();
         this._removeTween.removeEventListener(TweenEvent.MOTION_FINISH,this.handleMotionFinished);
         this._heightInfoTween = null;
         this._alphaTween.stop();
         this._heightInfo.visible = false;
      }
      
      public function update() : void
      {
         var _loc1_:int = 0;
         this._heightInfoWrapper.x = -this._camera.position.x;
         this._heightInfoWrapper.y = -this._camera.position.y;
         this._heightInfoWrapper.scaleX = this._heightInfoWrapper.scaleY = this._camera.zoom;
         if(this._activeWeaponBar == null || this._robome.weapon != this._activeWeaponBar.gun)
         {
            _loc1_ = 0;
            while(_loc1_ < this._weaponBars.length)
            {
               this._weaponBars[_loc1_].asset.visible = false;
               if(this._weaponBars[_loc1_].gun == this._robome.weapon)
               {
                  this._activeWeaponBar = this._weaponBars[_loc1_];
                  this._activeWeaponBar.asset.visible = true;
               }
               _loc1_++;
            }
         }
         this._activeWeaponBar.update();
         this._healthBar.update(this._robome.health);
         if(this._lastHealth - this._robome.health > 100)
         {
            this._dangerOverlay.alpha = 0.2;
         }
         else
         {
            this._dangerOverlay.alpha += (0 - this._dangerOverlay.alpha) / 5;
         }
         this._lastHealth = this._robome.health;
      }
      
      private function handlePauseClicked(param1:MouseEvent) : void
      {
         dispatchEvent(new ButtonEvent(ButtonEvent.PAUSE,!this._pause.state));
      }
      
      override protected function redraw() : void
      {
         var _loc1_:int = 10;
      }
      
      public function set paused(param1:Boolean) : void
      {
         this._pause.state = param1;
         this._pausedOverlay.visible = param1;
      }
      
      public function showWaveTitles(param1:String, param2:String, param3:Number = 5) : void
      {
         if(this._timer != null)
         {
            this.handleTimer();
         }
         this._hudMessages.visible = true;
         var _loc4_:TextField = this._hudMessages.getChildByName("text") as TextField;
         if(param1.length > 0)
         {
            _loc4_.text = param1;
         }
         else
         {
            _loc4_.text = param2;
         }
         this._timer = new Timer(param3 * 1000,1);
         this._timer.addEventListener(TimerEvent.TIMER_COMPLETE,this.handleTimer);
         this._timer.start();
      }
      
      public function showAssetMessage(param1:String, param2:Number = 5) : void
      {
         if(this._timer != null)
         {
            this.handleTimer();
         }
         var _loc3_:TextField = this._hudMessages.getChildByName("text") as TextField;
         _loc3_.text = "";
         var _loc4_:DisplayObject = ClassUtil.getInstance(param1) as DisplayObject;
         if(_loc4_ == null)
         {
            return;
         }
         _loc4_.name = "asset";
         this._hudMessages.addChild(_loc4_);
         this._hudMessages.visible = true;
         this._timer = new Timer(param2 * 1000,1);
         this._timer.addEventListener(TimerEvent.TIMER_COMPLETE,this.handleTimer);
         this._timer.start();
      }
      
      private function handleTimer(param1:TimerEvent = null) : void
      {
         this._timer.removeEventListener(TimerEvent.TIMER_COMPLETE,this.handleTimer);
         this._timer.stop();
         this._hudMessages.visible = false;
         var _loc2_:DisplayObject = this._hudMessages.getChildByName("asset");
         if(_loc2_ != null)
         {
            this._hudMessages.removeChild(_loc2_);
         }
         this._timer = null;
      }
   }
}

