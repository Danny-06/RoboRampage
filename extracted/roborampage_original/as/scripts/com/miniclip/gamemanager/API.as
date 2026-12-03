package com.miniclip.gamemanager
{
   import core.version;
   
   public class API
   {
      
      public static var version:* = new core.version();
      
      version.major = 3;
      version.minor = 7;
      version.build = 0;
      version.revision = "$Rev: 121 $ ".split(" ")[1];
      
      public function API()
      {
         super();
      }
   }
}

