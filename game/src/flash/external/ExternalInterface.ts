// flash.external.ExternalInterface: the bridge from a SWF to the JavaScript of the page that embeds it. The port
// has no embedding page to talk to, so the bridge reports itself unavailable, as in Flash's standalone player.
// The game checks `available` before every call (MouseScrollDispatcher, MacMouseWheelHandler), so call and
// addCallback are never reached; they log if they are (DV4).
import { stub } from '../../runtime/stub';

export class ExternalInterface {
  static readonly available = false;

  static call(functionName: string, ..._args: unknown[]): unknown {
    stub(`ExternalInterface.call(${functionName.slice(0, 40)})`);
    return null;
  }

  static addCallback(functionName: string, _closure: (...args: never[]) => unknown): void {
    stub(`ExternalInterface.addCallback(${functionName})`);
  }
}
