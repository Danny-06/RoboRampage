package com.miniclip.scrapattack.hud
{
   import com.miniclip.scrapattack.GlobalSettings;
   import flash.display.MovieClip;
   import flash.text.AntiAliasType;
   import flash.text.TextField;
   
   public class HealthBar
   {
      
      private var _asset:MovieClip;
      
      private var _level:int = -1;
      
      public function HealthBar(param1:MovieClip)
      {
         super();
         this._asset = param1;
         if(this._asset == null)
         {
            throw new Error("asset was null: " + param1);
         }
         this.setFont();
      }
      
      private function setFont() : void
      {
         var _loc1_:MovieClip = this.getMain();
         var _loc2_:TextField = _loc1_.getChildByName("txt_top") as TextField;
         var _loc3_:TextField = _loc1_.getChildByName("txt_bottom") as TextField;
         _loc2_.embedFonts = true;
         _loc2_.antiAliasType = AntiAliasType.ADVANCED;
         _loc2_.defaultTextFormat = HUD.createTextFormat(16777215,14,-2);
         _loc3_.embedFonts = true;
         _loc3_.antiAliasType = AntiAliasType.ADVANCED;
         _loc3_.defaultTextFormat = HUD.createTextFormat(16777215,14,-2);
         _loc3_.text = _loc2_.text = "ENERGY";
      }
      
      public function update(param1:int) : void
      {
         this.setPercentage(this._asset.getChildByName("main") as MovieClip,param1,GlobalSettings.roboMeDefaultHealth);
      }
      
      private function setPercentage(param1:MovieClip, param2:int, param3:int) : void
      {
         var _loc5_:int = 0;
         var _loc6_:int = 0;
         var _loc4_:int = param1.currentFrame;
         if(param2 == -1)
         {
            _loc5_ = 0;
         }
         else
         {
            _loc6_ = Math.round(param2 / param3 * 100);
            _loc5_ = 100 - _loc6_;
         }
         if(_loc4_ != _loc5_)
         {
            param1.gotoAndStop(_loc5_);
            this.setFont();
         }
      }
      
      private function getMain() : MovieClip
      {
         return this._asset.getChildByName("main") as MovieClip;
      }
      
      public function get asset() : MovieClip
      {
         return this._asset;
      }
   }
}

