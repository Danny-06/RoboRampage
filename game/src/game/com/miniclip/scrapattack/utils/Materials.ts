// com.miniclip.scrapattack.utils.Materials
import { Material } from '../../box2dgame/types/Material';

export class Materials {
  static readonly BLIMP: Material = new Material(1, 0.1, 4);

  static readonly BOSS: Material = new Material(1, 0.1, 4);

  static readonly INSANESAW_HEAD: Material = new Material(1, 0, 6);

  static readonly CRAZYGUN_HEAD: Material = new Material(1, 0, 3);

  static readonly INSANESAW_BLADE: Material = new Material(1, 0, 0.001);

  static readonly INSANE_WHEEL: Material = new Material(60, 0, 7);

  static readonly CRAZY_WHEEL: Material = new Material(60, 0, 7);

  static readonly CRATE: Material = new Material(0.5, 0, 1);

  static readonly ROBOT_WHEEL: Material = new Material(2, 0, 7);

  static readonly ROBOT_BODY: Material = new Material(10, 0, 6);

  static readonly ROCKET: Material = new Material(0, 0, 2);

  static readonly GRANADE: Material = new Material(0.75, 0.2, 1);

  static readonly SCRAP_TERRAIN: Material = new Material(5, 0, 0);

  static readonly JUNK: Material = new Material(1, 0.1, 1);
}
