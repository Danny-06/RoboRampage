package robome_fla
{
   import flash.display.MovieClip;
   
   [SWF(width="256",height="256",backgroundColor="#cc6600",frameRate="60")]
   public dynamic class MainTimeline extends MovieClip
   {
      
      public function MainTimeline()
      {
         super();
         addFrameScript(0,frame1);
      }
      
      internal function frame1() : *
      {
      }
   }
}

