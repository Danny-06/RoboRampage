// flash.net.navigateToURL. The game's links go to the portal (Miniclip's site, more games, the webmaster page);
// whether the port opens them is decided with the menus in Phase 5. Until then a call is reported, not followed.
import { stub } from '../../runtime/stub';
import type { URLRequest } from './URLRequest';

export function navigateToURL(request: URLRequest, _window: string | null = null): void {
  stub(`navigateToURL ${request.url}`);
}
