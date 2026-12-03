// flash.geom.Transform: a view of a display object's matrix and colour transform. Reading gives copies; assigning
// sets them on the object (and stops its timeline from moving it, as in Flash).
import type { DisplayObject } from '../display/DisplayObject';
import type { ColorTransform } from './ColorTransform';
import type { Matrix } from './Matrix';

export class Transform {
  constructor(private readonly owner: DisplayObject) {}

  get matrix(): Matrix {
    return this.owner._getMatrix();
  }
  set matrix(m: Matrix) {
    this.owner._setMatrix(m, true);
  }
  get colorTransform(): ColorTransform {
    return this.owner._getColorTransform();
  }
  set colorTransform(c: ColorTransform) {
    this.owner._setColorTransform(c, true);
  }
  get concatenatedMatrix(): Matrix {
    return this.owner._concatenatedMatrix();
  }
}
