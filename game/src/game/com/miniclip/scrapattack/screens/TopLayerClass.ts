// com.miniclip.scrapattack.screens.TopLayerClass
import { as } from '../../../../../flash/as3';
import { MovieClip } from '../../../../../flash/display/MovieClip';
import { MouseEvent } from '../../../../../flash/events/MouseEvent';
import { navigateToURL } from '../../../../../flash/net/navigateToURL';
import { URLRequest } from '../../../../../flash/net/URLRequest';
import { TopLayer } from '../../../../assets/TopLayer';
import { Button } from '../hud/Button';
import type { ScrapAttackAudio } from '../sound/ScrapAttackAudio';

export class TopLayerClass extends TopLayer {
  private _scrapAttackAudio: ScrapAttackAudio;

  private _audio: Button;

  private _miniclip: MovieClip;

  private _miniclipEnabled = false;

  constructor(param1: ScrapAttackAudio) {
    super();
    this._scrapAttackAudio = param1;
    this._audio = new Button(as(this.getChildByName('buttonAudio'), MovieClip)!, 2, 1);
    this._audio.addEventListener(MouseEvent.CLICK, this.handleAudioClicked);
    this._miniclip = as(this.getChildByName('miniclip'), MovieClip)!;
    this._miniclipEnabled = false;
    this.miniclipButtonEnabled = true;
  }

  set miniclipButtonEnabled(param1: boolean) {
    if (!this._miniclipEnabled && param1) {
      this._miniclip.buttonMode = true;
      this._miniclip.useHandCursor = true;
      this._miniclip.addEventListener(MouseEvent.CLICK, this.handleMiniclipClicked);
      this._miniclipEnabled = true;
    } else if (this._miniclipEnabled && !param1) {
      this._miniclip.buttonMode = false;
      this._miniclip.useHandCursor = false;
      this._miniclip.removeEventListener(MouseEvent.CLICK, this.handleMiniclipClicked);
      this._miniclipEnabled = false;
    }
  }

  private handleAudioClicked = (_param1: MouseEvent): void => {
    this._audio.state = !this._audio.state;
    this._scrapAttackAudio.setVolume(this._audio.state ? 0 : 1);
  };

  // navigateToURL is a stub in the port: the portal links open nothing (flash/net/navigateToURL.ts).
  private handleMiniclipClicked = (_param1: MouseEvent): void => {
    const url = 'http://www.miniclip.com/';
    const request = new URLRequest(url);
    try {
      navigateToURL(request, '_blank');
    } catch {
      // As the original: ignored.
    }
  };
}
