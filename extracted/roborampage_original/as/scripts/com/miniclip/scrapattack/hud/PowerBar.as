package com.miniclip.scrapattack.hud
{
   import com.miniclip.scrapattack.gadgets.UpgradeableGun;
   import flash.display.MovieClip;
   import flash.text.AntiAliasType;
   import flash.text.TextField;
   
   public class PowerBar
   {
      
      private var _asset:MovieClip;
      
      private var _name:String;
      
      private var _gun:UpgradeableGun;
      
      private var _level:int = -1;
      
      private var txt_original_x:Number;
      
      private var txt_original_width:Number;
      
      public function PowerBar(param1:MovieClip, param2:String, param3:UpgradeableGun)
      {
         super();
         this._asset = param1;
         this._name = param2;
         this._gun = param3;
         if(this._asset == null)
         {
            throw new Error("asset was null: " + param1 + "," + param3);
         }
         var _loc4_:MovieClip = this.getMain();
         var _loc5_:TextField = _loc4_.getChildByName("txt_top") as TextField;
         var _loc6_:TextField = _loc4_.getChildByName("txt_bottom") as TextField;
         _loc5_.embedFonts = true;
         _loc5_.antiAliasType = AntiAliasType.ADVANCED;
         _loc5_.defaultTextFormat = HUD.createTextFormat(16777215,14,-2);
         _loc6_.embedFonts = true;
         _loc6_.antiAliasType = AntiAliasType.ADVANCED;
         _loc6_.defaultTextFormat = HUD.createTextFormat(16777215,14,-2);
         this._asset.visible = false;
         this.txt_original_x = this.getMain().getChildByName("txt_top").x;
         this.txt_original_width = this.getMain().getChildByName("txt_top").width;
         this.updateLevel();
      }
      
      private function updateLevel() : void
      {
         var _loc7_:MovieClip = null;
         var _loc8_:MovieClip = null;
         var _loc9_:MovieClip = null;
         var _loc10_:TextField = null;
         this._level = this._gun.upgradeLevel;
         this._asset.gotoAndStop(10 * (this._level - 1));
         var _loc1_:MovieClip = this.getMain().getChildByName("mc_infinity") as MovieClip;
         var _loc2_:TextField = this.getMain().getChildByName("txt_top") as TextField;
         var _loc3_:TextField = this.getMain().getChildByName("txt_bottom") as TextField;
         var _loc4_:MovieClip = this.getMain().getChildByName("mc_bg") as MovieClip;
         _loc4_.gotoAndStop(this._level);
         var _loc5_:Number = _loc1_.width / 2 + 2;
         if(this._level == 1)
         {
            this.setText(this._name);
            _loc2_.autoSize = "center";
            _loc1_.x = _loc2_.x + _loc2_.width - 6;
            _loc1_.visible = true;
            _loc2_.autoSize = "none";
            _loc2_.x = this.txt_original_x - _loc5_;
            _loc2_.width = this.txt_original_width;
         }
         else if(this._level != 0)
         {
            this.setText(this._name + "  " + this._level);
            _loc2_.x = this.txt_original_x;
            _loc2_.width = this.txt_original_width;
            _loc3_.x = _loc2_.x;
            _loc3_.width = _loc2_.width;
            _loc1_.visible = false;
         }
         var _loc6_:int = 1;
         while(_loc6_ <= 4)
         {
            _loc7_ = this.getLevelBar(_loc6_);
            if(_loc7_ != null)
            {
               _loc8_ = _loc7_.getChildByName("mc_bg") as MovieClip;
               _loc9_ = _loc7_.getChildByName("mc_infinity") as MovieClip;
               _loc10_ = _loc7_.getChildByName("txt_top") as TextField;
               _loc8_.gotoAndStop(_loc6_);
               _loc9_.visible = false;
               _loc10_.visible = false;
            }
            _loc6_++;
         }
      }
      
      public function update() : void
      {
         var _loc1_:MovieClip = null;
         var _loc2_:int = 0;
         if(this._level != this._gun.upgradeLevel)
         {
            this.updateLevel();
         }
         else
         {
            _loc2_ = 1;
            while(_loc2_ <= 4)
            {
               _loc1_ = this.getLevelBar(_loc2_);
               if(_loc1_ != null)
               {
                  this.setPercentage(_loc1_,this._gun.getAmmo(_loc2_),this._gun.getMaxAmmo(_loc2_));
               }
               _loc2_++;
            }
            _loc1_ = this._asset.getChildByName("main") as MovieClip;
            this.setPercentage(_loc1_,this._gun.getAmmo(this._level),this._gun.getMaxAmmo(this._level));
         }
      }
      
      private function setPercentage(param1:MovieClip, param2:int, param3:int) : void
      {
         var _loc4_:int = 0;
         var _loc5_:int = 0;
         if(param2 == -1)
         {
            _loc4_ = 0;
         }
         else
         {
            _loc5_ = Math.round(param2 / param3 * 100);
            _loc4_ = 100 - _loc5_;
         }
         param1.gotoAndStop(_loc4_);
      }
      
      private function getLevelBar(param1:int) : MovieClip
      {
         return this._asset.getChildByName("level" + param1) as MovieClip;
      }
      
      private function getMain() : MovieClip
      {
         return this._asset.getChildByName("main") as MovieClip;
      }
      
      private function setText(param1:String) : void
      {
         var _loc2_:MovieClip = this.getMain();
         var _loc3_:TextField = _loc2_.getChildByName("txt_top") as TextField;
         var _loc4_:TextField = _loc2_.getChildByName("txt_bottom") as TextField;
         _loc3_.text = param1;
         _loc4_.text = param1;
      }
      
      public function get gun() : UpgradeableGun
      {
         return this._gun;
      }
      
      public function get asset() : MovieClip
      {
         return this._asset;
      }
   }
}

