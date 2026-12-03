package events
{
   import com.earthbrowser.ebutils.MacMouseWheelHandler;
   import flash.display.InteractiveObject;
   import flash.display.Stage;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.MouseEvent;
   import flash.events.TimerEvent;
   import flash.external.ExternalInterface;
   import flash.system.Capabilities;
   import flash.utils.Timer;
   import flash.utils.setTimeout;
   import ru.etcs.events.GlobalMouseEvent;
   import ru.etcs.ui.GlobalMouse;
   
   public class MouseScrollDispatcher extends EventDispatcher
   {
      
      public static const SCROLL_UP:String = "scrollup";
      
      public static const SCROLL_DOWN:String = "scrolldown";
      
      private const defaultRefreshInterval:int = 100;
      
      private var refreshInterval:Number;
      
      private var repeatInterval:Number;
      
      private var gapInterval:Number;
      
      private var autoRepat:Boolean;
      
      private var scrollStatus:int;
      
      private var timer:Timer;
      
      private var refreshJS_timer:Timer;
      
      private var repeatTimeCount:Number = 0;
      
      private var gapTimeCount:Number;
      
      private var hardwareInterval:Number;
      
      private var hardwereTimeCount:Number = 0;
      
      private var allowUpdate:Boolean = true;
      
      private var target:InteractiveObject;
      
      private var lastCheck:Number = 0;
      
      private var delta:Number = 0;
      
      private var captureFromBrawser:Boolean = false;
      
      private var stage:Stage;
      
      public function MouseScrollDispatcher(param1:InteractiveObject, param2:Number, param3:Number, param4:Boolean = false, param5:Number = 0)
      {
         super();
         this.repeatInterval = param2;
         this.target = param1;
         this.autoRepat = param4;
         this.gapInterval = param3;
         this.hardwareInterval = param5;
         if(this.defaultRefreshInterval <= param2)
         {
            this.refreshInterval = this.defaultRefreshInterval;
         }
         else
         {
            this.refreshInterval = Math.ceil(param2 / 2);
         }
         this.checkEnviroment();
         setTimeout(this.init,500);
      }
      
      private function checkEnviroment() : void
      {
         var _loc2_:* = undefined;
         var _loc1_:String = Capabilities.os.substr(0,3);
         if(_loc1_ == "Mac")
         {
            if(ExternalInterface.available)
            {
               _loc2_ = ExternalInterface.call("function(){var isFF = false;if (navigator.appVersion.indexOf(\"Mac\")!=-1){if ( navigator.userAgent.toLowerCase().indexOf( \"firefox\" ) != -1 ) {isFF =  true;} }return isFF }");
               if(String(_loc2_) == "true")
               {
                  this.captureFromBrawser = true;
                  return;
               }
            }
         }
         this.captureFromBrawser = false;
      }
      
      public function clean() : void
      {
         GlobalMouse.removeEventListener(GlobalMouseEvent.MOUSE_WHEEL,this.globalMouseWheelHandler);
         if(this.target)
         {
            this.target.removeEventListener(MouseEvent.MOUSE_WHEEL,this._onMouseWheel);
            this.target = null;
         }
         if(this.timer)
         {
            this.timer.stop();
            this.timer.removeEventListener(TimerEvent.TIMER,this.update);
            this.timer = null;
         }
      }
      
      private function init() : void
      {
         this.hardwereTimeCount = undefined;
         if(!this.captureFromBrawser)
         {
            GlobalMouse.addEventListener(GlobalMouseEvent.MOUSE_WHEEL,this.globalMouseWheelHandler);
            this.target.addEventListener(MouseEvent.MOUSE_WHEEL,this._onMouseWheel);
         }
         else
         {
            MacMouseWheelHandler.init(this.target.stage);
            this.target.addEventListener(MouseEvent.MOUSE_WHEEL,this._onMouseWheel);
         }
         this.timer = new Timer(this.refreshInterval,0);
         this.timer.addEventListener(TimerEvent.TIMER,this.update);
      }
      
      private function flashActive(param1:Event) : void
      {
         this.enableJS();
      }
      
      private function flashDeactive(param1:Event) : void
      {
         this.disableJS();
      }
      
      private function enableJS() : void
      {
         if(ExternalInterface.available)
         {
            ExternalInterface.call("function(){onScrolling = function(event){delta = event.detail;}}");
            ExternalInterface.call("function(){OnClientShow = function(){window.addEventListener(\'DOMMouseScroll\', onScrolling, false);}}");
            ExternalInterface.call("function(){getDelta = function(){return delta}}");
            ExternalInterface.call("function(){clearDelta = function(){delta = 0;}}");
            ExternalInterface.call("OnClientShow");
         }
      }
      
      private function disableJS() : void
      {
         if(ExternalInterface.available)
         {
            ExternalInterface.call("function(){onScrolling = function(event){}");
            ExternalInterface.call("function(){OnClientShow = function(){}}");
            ExternalInterface.call("function(){getDelta = function(){return delta}}");
            ExternalInterface.call("function(){clearDelta = function(){delta = 0;}}");
            ExternalInterface.call("OnClientShow");
         }
      }
      
      private function _checkDeltaStatus(param1:* = null) : void
      {
         var _loc2_:Number = NaN;
         if(ExternalInterface.available)
         {
            _loc2_ = parseInt(ExternalInterface.call("getDelta"));
            if(_loc2_ > 0)
            {
               _loc2_ = -1;
            }
            else if(_loc2_ < 0)
            {
               _loc2_ = 1;
            }
            else
            {
               _loc2_ = 0;
            }
            this.delta = _loc2_;
            this._onMouseWheel(new MouseEvent(MouseEvent.MOUSE_WHEEL,true,false,0,0,null,false,false,false,false,this.delta));
            ExternalInterface.call("clearDelta");
         }
      }
      
      private function clear_delta() : void
      {
         this.scrollStatus = 0;
      }
      
      private function update(param1:TimerEvent) : void
      {
         if(this.captureFromBrawser)
         {
            this._checkDeltaStatus();
         }
         if(this.getTimer(this.repeatTimeCount) >= this.repeatInterval)
         {
            this.dispatch();
            this.repeatTimeCount = new Date().getTime();
            if(!this.autoRepat)
            {
               this.timer.stop();
            }
         }
         if(this.autoRepat)
         {
            if(this.getTimer(this.gapTimeCount) >= this.gapInterval)
            {
               this.scrollStatus = 0;
               this.gapTimeCount = new Date().getTime();
            }
         }
      }
      
      private function dispatch() : void
      {
         if(this.scrollStatus > 0)
         {
            dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_UP));
         }
         else if(this.scrollStatus < 0)
         {
            dispatchEvent(new Event(MouseScrollDispatcher.SCROLL_DOWN));
         }
      }
      
      private function _onMouseWheel(param1:MouseEvent) : void
      {
         if(param1.delta == 0)
         {
            return;
         }
         if(this.checkhardwereInterval())
         {
            if(this.autoRepat)
            {
               if(this.scrollStatus != param1.delta)
               {
                  this.scrollStatus = param1.delta;
                  this.dispatch();
                  this.gapTimeCount = new Date().getTime();
                  if(!this.timer.running)
                  {
                     this.repeatTimeCount = new Date().getTime();
                     this.timer.reset();
                     this.timer.start();
                  }
                  else
                  {
                     this.gapTimeCount = new Date().getTime();
                  }
               }
               else
               {
                  this.gapTimeCount = new Date().getTime();
               }
            }
            else if(this.scrollStatus != param1.delta)
            {
               this.scrollStatus = param1.delta;
               this.dispatch();
            }
            else if(!this.timer.running)
            {
               this.timer.reset();
               this.timer.start();
            }
         }
      }
      
      private function checkhardwereInterval() : Boolean
      {
         if(this.allowUpdate)
         {
            this.allowUpdate = false;
            setTimeout(this.setAllowUpdate,this.hardwareInterval);
            return true;
         }
         return false;
      }
      
      private function setAllowUpdate() : void
      {
         this.allowUpdate = true;
      }
      
      private function globalMouseWheelHandler(param1:GlobalMouseEvent) : void
      {
      }
      
      private function getTimer(param1:Number) : Number
      {
         return Number(new Date().getTime() - param1);
      }
      
      override public function addEventListener(param1:String, param2:Function, param3:Boolean = false, param4:int = 0, param5:Boolean = false) : void
      {
         super.addEventListener(param1,param2,param3,param4,param5);
      }
      
      override public function removeEventListener(param1:String, param2:Function, param3:Boolean = false) : void
      {
         super.removeEventListener(param1,param2,param3);
      }
   }
}

