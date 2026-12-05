// com.miniclip.box2dgame.gadgets.Weapon (interface)
import type { Point } from '../../../../../flash/geom/Point';
import type { Gadget } from './Gadget';

export interface Weapon extends Gadget {
  activate(param1: Point): boolean;

  get ammunition(): number;
  set ammunition(param1: number);

  get ammunitionSpeed(): number;
  set ammunitionSpeed(param1: number);

  get reloadTime(): number;
  set reloadTime(param1: number);

  get position(): Point;
  set position(param1: Point);

  get ready(): boolean;

  get automaticRepetition(): boolean;
  set automaticRepetition(param1: boolean);

  get length(): number;
  set length(param1: number);

  get isShooting(): boolean;
}
