package splashscreen_fla
{
   import adobe.utils.*;
   import fl.motion.AnimatorFactory3D;
   import fl.motion.MotionBase;
   import fl.motion.motion_internal;
   import flash.accessibility.*;
   import flash.desktop.*;
   import flash.display.*;
   import flash.errors.*;
   import flash.events.*;
   import flash.external.*;
   import flash.filters.*;
   import flash.geom.*;
   import flash.globalization.*;
   import flash.media.*;
   import flash.net.*;
   import flash.net.drm.*;
   import flash.printing.*;
   import flash.profiler.*;
   import flash.sampler.*;
   import flash.sensors.*;
   import flash.system.*;
   import flash.text.*;
   import flash.text.engine.*;
   import flash.text.ime.*;
   import flash.ui.*;
   import flash.utils.*;
   import flash.xml.*;
   
   [Embed(source="/_assets/assets.swf", symbol="symbol38")]
   public dynamic class DropShip_6 extends MovieClip
   {
      
      public var mcVersion:MovieClip;
      
      public var __animFactory_mcVersionaf1:AnimatorFactory3D;
      
      public var __animArray_mcVersionaf1:Array;
      
      public var ____motion_mcVersionaf1_mat3DVec__:Vector.<Number>;
      
      public var ____motion_mcVersionaf1_matArray__:Array;
      
      public var __motion_mcVersionaf1:MotionBase;
      
      public function DropShip_6()
      {
         super();
         if(this.__animFactory_mcVersionaf1 == null)
         {
            this.__animArray_mcVersionaf1 = new Array();
            this.__motion_mcVersionaf1 = new MotionBase();
            this.__motion_mcVersionaf1.duration = 1;
            this.__motion_mcVersionaf1.overrideTargetTransform();
            this.__motion_mcVersionaf1.addPropertyArray("cacheAsBitmap",[false]);
            this.__motion_mcVersionaf1.addPropertyArray("blendMode",["multiply"]);
            this.__motion_mcVersionaf1.addPropertyArray("alphaMultiplier",[0.2]);
            this.__motion_mcVersionaf1.is3D = true;
            this.__motion_mcVersionaf1.motion_internal::spanStart = 0;
            this.____motion_mcVersionaf1_matArray__ = new Array();
            this.____motion_mcVersionaf1_mat3DVec__ = new Vector.<Number>(16);
            this.____motion_mcVersionaf1_mat3DVec__[0] = 0.951208;
            this.____motion_mcVersionaf1_mat3DVec__[1] = -0.300334;
            this.____motion_mcVersionaf1_mat3DVec__[2] = -0.070731;
            this.____motion_mcVersionaf1_mat3DVec__[3] = 0;
            this.____motion_mcVersionaf1_mat3DVec__[4] = 0.145881;
            this.____motion_mcVersionaf1_mat3DVec__[5] = 0.235754;
            this.____motion_mcVersionaf1_mat3DVec__[6] = 0.960801;
            this.____motion_mcVersionaf1_mat3DVec__[7] = 0;
            this.____motion_mcVersionaf1_mat3DVec__[8] = -0.271886;
            this.____motion_mcVersionaf1_mat3DVec__[9] = -0.92424;
            this.____motion_mcVersionaf1_mat3DVec__[10] = 0.268064;
            this.____motion_mcVersionaf1_mat3DVec__[11] = 0;
            this.____motion_mcVersionaf1_mat3DVec__[12] = 83.552414;
            this.____motion_mcVersionaf1_mat3DVec__[13] = 47.281754;
            this.____motion_mcVersionaf1_mat3DVec__[14] = 0.040971;
            this.____motion_mcVersionaf1_mat3DVec__[15] = 1;
            this.____motion_mcVersionaf1_matArray__.push(new Matrix3D(this.____motion_mcVersionaf1_mat3DVec__));
            this.__motion_mcVersionaf1.addPropertyArray("matrix3D",this.____motion_mcVersionaf1_matArray__);
            this.__animArray_mcVersionaf1.push(this.__motion_mcVersionaf1);
            this.__animFactory_mcVersionaf1 = new AnimatorFactory3D(null,this.__animArray_mcVersionaf1);
            this.__animFactory_mcVersionaf1.sceneName = "DropShip";
            this.__animFactory_mcVersionaf1.addTargetInfo(this,"mcVersion",0,true,0,true,null,-1);
         }
      }
   }
}

