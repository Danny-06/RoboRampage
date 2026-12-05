// com.miniclip.scrapattack.rendering.NullRenderer
// handleAddedToStage is registered once and removes itself, so it is an arrow field (nothing overrides it).
import { StageQuality } from '../../../../../flash/display/constants';
import { Event } from '../../../../../flash/events/Event';
import type { Actor } from '../../box2dgame/actors/Actor';
import type { GameEvent } from '../../box2dgame/events/GameEvent';
import type { ActorSpriteCtrl } from '../../box2dgame/rendering/ActorSpriteCtrl';
import type { RendererCamera } from '../../box2dgame/rendering/RendererCamera';
import type { World } from '../../box2dgame/World';
import { ScrapAttackRenderer } from './ScrapAttackRenderer';

export class NullRenderer extends ScrapAttackRenderer {
  constructor(param1: World, param2: RendererCamera) {
    super(param1, param2);
    this.addEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
  }

  private handleAddedToStage = (_param1: Event): void => {
    this.removeEventListener(Event.ADDED_TO_STAGE, this.handleAddedToStage);
    this.stage!.quality = StageQuality.LOW;
  };

  override update(): void {
    this._camera.update();
  }

  protected override initControllers(): void {}

  protected override getSpriteController(_param1: Actor): ActorSpriteCtrl | null {
    return null;
  }

  override init(): void {}

  protected override handleAddedActor(_param1: GameEvent): void {}

  protected override handleRemovedActor(_param1: GameEvent): void {}
}
