// com.miniclip.gameutils.AssetLoader
import { as } from '../../../../flash/as3';
import { Loader } from '../../../../flash/display/Loader';
import { LoaderInfo } from '../../../../flash/display/LoaderInfo';
import { Event } from '../../../../flash/events/Event';
import { EventDispatcher } from '../../../../flash/events/EventDispatcher';
import { IOErrorEvent } from '../../../../flash/events/IOErrorEvent';
import { ProgressEvent } from '../../../../flash/events/ProgressEvent';
import { TimerEvent } from '../../../../flash/events/TimerEvent';
import { URLRequest } from '../../../../flash/net/URLRequest';
import type { ApplicationDomain } from '../../../../flash/system/ApplicationDomain';
import { LoaderContext, Security, SecurityDomain } from '../../../../flash/system/Security';
import { Timer } from '../../../../flash/utils/Timer';
import { absoluteURI } from '../../../../services/absoluteURI';

interface LoaderMeta {
  ready: boolean;
  url: string;
}

export class AssetLoader extends EventDispatcher {
  private _fileNames: string[] = [];

  private _loaders: Loader[] = [];

  /** The original's Dictionary(true) keyed by Loader; insertion order, as Flash's for-each over few keys. */
  private _loadersMeta = new Map<Loader, LoaderMeta>();

  private _bytesTotal: number = NaN;

  private _bytesLoaded: number = NaN;

  private _appDomain: ApplicationDomain | null = null;

  private _secDomain: SecurityDomain | null = null;

  private _notificationTimer: Timer | null = null;

  constructor(param1: ApplicationDomain | null = null) {
    super();
    this._appDomain = param1;
    this._secDomain = Security.sandboxType != Security.REMOTE ? null : SecurityDomain.currentDomain;
  }

  get bytesTotal(): number {
    return this._bytesTotal;
  }

  get bytesLoaded(): number {
    return this._bytesLoaded;
  }

  load(param1: unknown): boolean {
    let _loc2_: unknown = undefined;
    if (Array.isArray(param1)) {
      for (_loc2_ of param1 as unknown[]) {
        if (typeof _loc2_ === 'string') {
          this._fileNames.push(_loc2_);
          this.loadFile(_loc2_);
        }
      }
    }
    if (typeof param1 === 'string') {
      this._fileNames.push(param1);
      // As the original: passes _loc2_ (undefined here), not param1.
      this.loadFile(_loc2_ as string);
    }
    return this._fileNames.length > 0;
  }

  private loadFile(param1: string): void {
    const _loc2_ = new Loader();
    this._loadersMeta.set(_loc2_, {
      ready: false,
      url: param1,
    });
    this._loaders.push(_loc2_);
    _loc2_.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR, this.handleFileError);
    _loc2_.contentLoaderInfo.addEventListener(ProgressEvent.PROGRESS, this.handleFileProgress);
    _loc2_.contentLoaderInfo.addEventListener(Event.COMPLETE, this.handleFileLoaded);
    _loc2_.load(
      new URLRequest(absoluteURI(param1)),
      new LoaderContext(false, this._appDomain, this._secDomain),
    );
  }

  private handleFileProgress = (param1: ProgressEvent): void => {
    const _loc2_ = as(param1.target, LoaderInfo);
    void _loc2_;
    this.calculateProgress();
    this.dispatchEvent(new ProgressEvent(ProgressEvent.PROGRESS));
  };

  private handleFileLoaded = (param1: Event): void => {
    const _loc2_ = as(param1.target, LoaderInfo)!;
    _loc2_.removeEventListener(IOErrorEvent.IO_ERROR, this.handleFileError);
    _loc2_.removeEventListener(Event.COMPLETE, this.handleFileLoaded);
    _loc2_.removeEventListener(ProgressEvent.PROGRESS, this.handleFileProgress);
    this._loadersMeta.get(_loc2_.loader!)!.ready = true;
    const _loc3_ = this.checkIfAllReady();
    if (_loc3_) {
      this.notifyReady();
    }
  };

  private notifyReady(): void {
    this._notificationTimer = new Timer(500, 1);
    this._notificationTimer.addEventListener(TimerEvent.TIMER_COMPLETE, this.handleNotificationTimer);
    this._notificationTimer.start();
  }

  private handleNotificationTimer = (param1: TimerEvent): void => {
    as(param1.target, Timer)!.removeEventListener(TimerEvent.TIMER_COMPLETE, this.handleNotificationTimer);
    this.dispatchEvent(new Event(Event.COMPLETE));
  };

  private handleFileError = (param1: IOErrorEvent): void => {
    this.dispatchEvent(param1.clone());
  };

  private checkIfAllReady(): boolean {
    let _loc1_ = true;
    for (const _loc2_ of this._loadersMeta.values()) {
      _loc1_ &&= Boolean(_loc2_.ready);
    }
    return _loc1_;
  }

  private calculateProgress(): void {
    let _loc4_: Loader;
    let _loc1_ = 0;
    let _loc2_ = 0;
    let _loc3_ = 0;
    while (_loc3_ < this._loaders.length) {
      _loc4_ = this._loaders[_loc3_];
      if (_loc4_.contentLoaderInfo.bytesTotal > 0) {
        _loc1_ += _loc4_.contentLoaderInfo.bytesTotal;
        _loc2_ += _loc4_.contentLoaderInfo.bytesLoaded;
      } else {
        _loc1_ += _loc1_ / (_loc3_ + 1);
      }
      _loc3_++;
    }
    this._bytesTotal = _loc1_;
    this._bytesLoaded = _loc2_;
  }
}
