package assets
{
   import flash.display.MovieClip;
   
   [Embed(source="/_assets/assets.swf", symbol="symbol112")]
   public dynamic class BossFlameBullet extends MovieClip
   {
      
      public function BossFlameBullet()
      {
         super();
         addFrameScript(97,this.frame98);
      }
      
      internal function frame98() : *
      {
         stop();
      }
   }
}

