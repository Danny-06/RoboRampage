// com.miniclip.box2dgame.actors.CharacterActor
import type { Action } from '../actions/Action';
import type { World } from '../World';
import { BaseActor } from './BaseActor';

export class CharacterActor extends BaseActor {
  constructor(
    param1: World | null,
    param2: Box2D.Dynamics.b2FilterData | null = null,
    param3: string | null = null,
  ) {
    super(param1, param2, param3);
  }

  performAction(_param1: Action): void {}
}
