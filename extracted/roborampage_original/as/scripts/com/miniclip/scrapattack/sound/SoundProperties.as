package com.miniclip.scrapattack.sound
{
   public class SoundProperties
   {
      
      private var _name:String;
      
      private var _className:String;
      
      private var _volume:Number;
      
      private var _loop:Boolean;
      
      private var _position:Number;
      
      public function SoundProperties(param1:String, param2:String, param3:Number = 1, param4:Boolean = false, param5:Number = 0)
      {
         super();
         this._name = param1;
         this._className = param2;
         this._volume = param3;
         this._loop = param4;
         this._position = param5;
      }
      
      public function get name() : String
      {
         return this._name;
      }
      
      public function get className() : String
      {
         return this._className;
      }
      
      public function get volume() : Number
      {
         return this._volume;
      }
      
      public function get loop() : Boolean
      {
         return this._loop;
      }
      
      public function get position() : Number
      {
         return this._position;
      }
   }
}

