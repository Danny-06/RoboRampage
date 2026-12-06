// flash.net.navigateToURL. The game's links go to the portal (Miniclip's site, more games, the wallpapers, the
// webmaster page). The port opens none of them: a call is reported, not followed. The menu's two portal buttons
// became DEBUG LEVEL and SETTINGS (docs/deviations.md DV7).
import { stub } from '../../runtime/stub';
import type { URLRequest } from './URLRequest';

export function navigateToURL(request: URLRequest, _window: string | null = null): void {
  stub(`navigateToURL ${request.url}`);
}
