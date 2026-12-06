// splashscreen_fla.DropShip_6: the class Flash Professional made for the dropship symbol's timeline (assets.swf,
// symbol 38). Nothing in the game's code names it, but Flash makes an instance of it for every dropship placed on a
// screen, and its constructor gives `mcVersion` (the clip holding the version text) a 3D tilt through an
// AnimatorFactory3D motion: Matrix3D column-major
//   [ 0.951208, -0.300334, -0.070731, 0,   0.145881, 0.235754, 0.960801, 0,
//    -0.271886, -0.92424,   0.268064, 0,  83.552414, 47.281754, 0.040971, 1 ],
// with blend mode multiply and alpha 0.2 (both already on the placement). That puts "v1.0.9" on the ship's hull,
// near the menu's top left, tilted back. Without it the label sits off the stage, where the port showed it.
//
// The port's display list is 2D, so the motion becomes the 2D matrix that best matches how Flash draws it: the 3D
// matrix, then the stage's default perspective (field of view 55°, focal length 576 px, centred on the stage), at
// the menu's dropship position (-20, -33), fitted over the area of the text. It is within 0.5 px of Flash's
// drawing there (tests/unit/dropship.test.ts). The motion's other properties change nothing: cacheAsBitmap false,
// and the blend and alpha the placement sets.
import { MovieClip } from '../../flash/display/MovieClip';
import { Matrix } from '../../flash/geom/Matrix';
import { registerClass } from '../../runtime/registry';

/** The 2D matrix that stands in for the motion's Matrix3D and the stage's perspective (see above). */
export const VERSION_TILT = new Matrix(0.903027, -0.327596, 0.575494, 0.672014, 83.054729, 47.493805);

export class DropShip_6 extends MovieClip {
  /** Named child from the symbol's timeline: no initialiser (docs/port-conventions.md). */
  mcVersion!: MovieClip;

  constructor() {
    super();
    // The original's AnimatorFactory3D applies its one-frame motion to mcVersion (overrideTargetTransform).
    if (this.mcVersion) this.mcVersion.transform.matrix = VERSION_TILT.clone();
  }
}
registerClass('splashscreen_fla.DropShip_6', DropShip_6);
