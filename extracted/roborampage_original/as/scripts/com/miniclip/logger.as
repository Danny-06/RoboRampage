package com.miniclip
{
   import com.miniclip.loggers.Logger;
   
   public const logger:Logger = new LogDispatcher("LogDispatcher",LoggingLevel.errors);
}

import com.miniclip.loggers.Firebug;
import com.miniclip.loggers.LogDispatcher;
import com.miniclip.loggers.LoggingLevel;
import com.miniclip.loggers.Tracer;

com.miniclip.logger.add(Tracer,Firebug);

