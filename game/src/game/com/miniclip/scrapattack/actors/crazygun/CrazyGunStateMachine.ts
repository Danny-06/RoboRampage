// com.miniclip.scrapattack.actors.crazygun.CrazyGunStateMachine
//
// The original declares a private `_owner:CrazyGun` that it never uses, beside EnemyStateMachine's own private
// `_owner`. TypeScript refuses the same private name in a subclass (trap 23), so it is `crazyGunStateMachine_owner`.
import { EnemyStateMachine } from '../../fsm/EnemyStateMachine';
import type { CrazyGun } from './CrazyGun';
import { Attacking } from './states/Attacking';
import { Cackling } from './states/Cackling';
import { Cocking } from './states/Cocking';
import { Following } from './states/Following';
import { Throwing } from './states/Throwing';
import { Turning } from './states/Turning';

export class CrazyGunStateMachine extends EnemyStateMachine {
  private crazyGunStateMachine_owner: CrazyGun | null = null;

  followingState: Following | null = null;

  turningState: Turning | null = null;

  cockingState: Cocking | null = null;

  attackingState: Attacking | null = null;

  cacklingState: Cackling | null = null;

  throwingState: Throwing | null = null;

  protected override init(): void {
    this.turningState = new Turning(this.owner!, 0);
    this.followingState = new Following(this.owner!);
    this.cockingState = new Cocking(this.owner!);
    this.attackingState = new Attacking(this.owner!);
    this.cacklingState = new Cackling(this.owner!);
    this.throwingState = new Throwing(this.owner!);
  }
}
