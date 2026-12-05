// flash.system.Capabilities. The port runs the game's standalone path (no portal, no YoMe avatar), which the
// game takes when playerType is "StandAlone" (Main: `Capabilities.playerType != "StandAlone"` loads the avatar).
//
// os: Flash's "Windows 10", "Mac OS 10.15.7", "Linux ..."; here the family from the browser. The game only reads
// its first three letters ("Mac", MouseScrollDispatcher), and takes the Mac path only together with
// ExternalInterface, which the port does not offer (DV4).
function browserOs(): string {
  const p = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  if (/Mac/.test(p)) return 'Mac OS';
  if (/Linux|X11|CrOS/.test(p)) return 'Linux';
  return 'Windows';
}

export class Capabilities {
  static readonly playerType = 'StandAlone';

  static readonly os = browserOs();
}
