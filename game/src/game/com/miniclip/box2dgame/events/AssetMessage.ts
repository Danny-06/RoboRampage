// com.miniclip.box2dgame.events.AssetMessage
import { GameMessage } from './GameMessage';

export class AssetMessage extends GameMessage {
  static readonly ASSET = 'asset';

  className: string | null = null;

  constructor(param1: number, param2: string | null) {
    super(AssetMessage.ASSET, param1);
    this.className = param2;
  }
}
