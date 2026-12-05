// com.miniclip.scrapattack.actors.ActorBuilder
import type { World } from '../../box2dgame/World';

export class ActorBuilder {
  protected _world: World | null;

  private _scale = 1;

  constructor(param1: World | null, param2 = 1) {
    this._world = param1;
    this._scale = param2;
  }

  destroy(): void {
    this._world = null;
  }

  get scale(): number {
    return this._scale;
  }

  get world(): World | null {
    return this._world;
  }
}
