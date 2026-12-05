// com.miniclip.box2dgame.events.TextMessage
import { GameMessage } from './GameMessage';

export class TextMessage extends GameMessage {
  static readonly TEXT = 'text';

  title: string | null = null;

  subtitle: string | null = null;

  constructor(param1: number, param2: string | null, param3: string | null = '') {
    super(TextMessage.TEXT, param1);
    this.title = param2;
    this.subtitle = param3;
  }
}
