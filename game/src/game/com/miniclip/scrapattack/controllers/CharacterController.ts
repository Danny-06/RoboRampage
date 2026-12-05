// com.miniclip.scrapattack.controllers.CharacterController
import type { CharacterActor } from '../../box2dgame/actors/CharacterActor';

export class CharacterController {
  protected _character: CharacterActor | null = null;

  setCharacter(param1: CharacterActor): void {
    this._character = param1;
  }

  step(_param1: number): void {}
}
