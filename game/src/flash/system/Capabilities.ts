// flash.system.Capabilities. The port runs the game's standalone path (no portal, no YoMe avatar), which the
// game takes when playerType is "StandAlone" (Main: `Capabilities.playerType != "StandAlone"` loads the avatar).
export class Capabilities {
  static readonly playerType = 'StandAlone';
}
