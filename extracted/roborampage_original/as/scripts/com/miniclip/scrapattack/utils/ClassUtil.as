package com.miniclip.scrapattack.utils
{
   import flash.utils.getDefinitionByName;
   
   public class ClassUtil
   {
      
      public function ClassUtil()
      {
         super();
      }
      
      public static function getInstance(param1:String) : Object
      {
         var _loc2_:Class = getClass(param1);
         if(_loc2_ == null)
         {
            return null;
         }
         return new _loc2_();
      }
      
      private static function getClass(param1:String) : Class
      {
         var className:String = param1;
         var definition:Class = null;
         try
         {
            definition = getDefinitionByName(className) as Class;
         }
         catch(e:*)
         {
         }
         return definition;
      }
   }
}

