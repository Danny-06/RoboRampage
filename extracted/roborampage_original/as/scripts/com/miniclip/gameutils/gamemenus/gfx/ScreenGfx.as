package com.miniclip.gameutils.gamemenus.gfx
{
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.text.TextFormatAlign;
   
   public class ScreenGfx extends Sprite
   {
      
      public function ScreenGfx()
      {
         super();
      }
      
      protected function addTitle(param1:String = "") : void
      {
         var _loc2_:TextField = this.getTextField(true,26);
         _loc2_.text = param1;
         _loc2_.width = 600;
         _loc2_.height = 40;
         _loc2_.y = 10;
         addChild(_loc2_);
      }
      
      protected function addBackButton() : void
      {
         var _loc1_:SimpleButton = this.getButton("btnBack","Back to Menu");
         _loc1_.y = 370;
         addChild(_loc1_);
      }
      
      protected function getButton(param1:String, param2:String, param3:Number = 600, param4:Number = 20) : SimpleButton
      {
         var _loc5_:SimpleButton = new SimpleButton(this.getButtonState(param3,param4,16777215,0.1,param2),this.getButtonState(param3,param4,16777215,0.5,param2),this.getButtonState(param3,param4,16777215,0.75,param2),this.getButtonState(param3,param4,16777215,1,param2));
         _loc5_.name = param1;
         return _loc5_;
      }
      
      protected function getRectSprite(param1:Number, param2:Number, param3:uint, param4:Number) : Sprite
      {
         var _loc5_:Sprite = new Sprite();
         _loc5_.graphics.beginFill(param3,param4);
         _loc5_.graphics.drawRect(0,0,param1,param2);
         _loc5_.graphics.endFill();
         return _loc5_;
      }
      
      protected function getButtonState(param1:Number, param2:Number, param3:uint, param4:Number, param5:String = "") : Sprite
      {
         var _loc7_:TextField = null;
         var _loc6_:Sprite = new Sprite();
         _loc6_.addChild(this.getRectSprite(param1,param2,param3,param4));
         if(param5 != "")
         {
            _loc7_ = this.getTextField(true);
            _loc7_.text = param5;
            _loc7_.width = param1;
            _loc7_.height = param2;
            _loc6_.addChild(_loc7_);
         }
         return _loc6_;
      }
      
      protected function getTextField(param1:Boolean = false, param2:Number = 12) : TextField
      {
         var _loc3_:TextField = new TextField();
         _loc3_.selectable = false;
         _loc3_.mouseEnabled = false;
         var _loc4_:TextFormat = _loc3_.getTextFormat();
         _loc4_.font = "Verdana";
         _loc4_.size = param2;
         _loc4_.color = 16777215;
         _loc4_.bold = param1;
         _loc4_.align = TextFormatAlign.CENTER;
         _loc3_.defaultTextFormat = _loc4_;
         return _loc3_;
      }
   }
}

