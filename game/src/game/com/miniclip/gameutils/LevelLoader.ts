// com.miniclip.gameutils.LevelLoader
import { as } from '../../../../flash/as3';
import { Event } from '../../../../flash/events/Event';
import { EventDispatcher } from '../../../../flash/events/EventDispatcher';
import { ProgressEvent } from '../../../../flash/events/ProgressEvent';
import { URLLoader } from '../../../../flash/net/URLLoader';
import { URLRequest } from '../../../../flash/net/URLRequest';
import type { ApplicationDomain } from '../../../../flash/system/ApplicationDomain';
import { absoluteURI } from '../../../../services/absoluteURI';
import { AssetLoader } from './AssetLoader';

/** The level file (`assets/waves.json`) as the JSON decoder gives it: untyped. */
export type LevelData = Record<string, unknown> & { assets: unknown[]; waves?: Record<string, unknown>[] };

export class LevelLoader extends EventDispatcher {
  protected _loaded = false;

  protected _levelData: LevelData | null = null;

  private _assetLoader: AssetLoader;

  constructor(param1: ApplicationDomain | null = null) {
    super();
    this._assetLoader = new AssetLoader(param1);
  }

  load(param1: string | null): void {
    if (!param1) {
      return;
    }
    this.loadLevelData(param1);
  }

  protected handleAssetsLoaded = (param1: Event | null): void => {
    if (param1) {
      (param1.target as EventDispatcher).removeEventListener(Event.COMPLETE, this.handleAssetsLoaded);
    }
    this.notifyCompleteEvent();
  };

  protected notifyCompleteEvent(): void {
    this._loaded = true;
    this.dispatchEvent(new Event(Event.COMPLETE));
  }

  private loadLevelData(param1: string): void {
    const _loc2_ = new URLLoader();
    _loc2_.addEventListener(Event.COMPLETE, this.handleLevelDataLoaded);
    _loc2_.load(new URLRequest(absoluteURI(param1)));
  }

  private loadAssets(param1: unknown[]): boolean {
    this._assetLoader.addEventListener(Event.COMPLETE, this.handleAssetsLoaded);
    this._assetLoader.addEventListener(ProgressEvent.PROGRESS, this.handleAssetsProgress);
    return this._assetLoader.load(param1);
  }

  private handleLevelDataLoaded = (param1: Event): void => {
    if (param1) {
      (param1.target as EventDispatcher).removeEventListener(Event.COMPLETE, this.handleLevelDataLoaded);
    }
    const _loc2_ = String(as(param1.target, URLLoader)!.data);
    // The original decodes with the portal's JSON class (com.miniclip.serialization.json.JSON.decode).
    this._levelData = JSON.parse(_loc2_) as LevelData;
    const _loc3_ = this._levelData.assets;
    let _loc4_ = false;
    if (_loc3_.length > 0) {
      _loc4_ = this.loadAssets(_loc3_);
    }
    if (!_loc4_) {
      this.notifyCompleteEvent();
    }
  };

  private handleAssetsProgress = (param1: ProgressEvent): void => {
    const _loc2_ = as(param1.target, AssetLoader);
    void _loc2_;
    this.dispatchEvent(new Event(ProgressEvent.PROGRESS));
  };

  get loaded(): boolean {
    return this._loaded;
  }

  get levelData(): LevelData | null {
    return this._levelData;
  }

  get bytesLoaded(): number {
    return this._assetLoader.bytesLoaded;
  }

  get bytesTotal(): number {
    return this._assetLoader.bytesTotal;
  }

  get percentageLoaded(): number {
    if (this._assetLoader.bytesTotal <= 0) {
      return 0;
    }
    return Math.floor((100 * this._assetLoader.bytesLoaded) / this._assetLoader.bytesTotal);
  }
}
