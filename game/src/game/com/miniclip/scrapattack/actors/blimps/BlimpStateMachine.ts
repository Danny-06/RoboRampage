// com.miniclip.scrapattack.actors.blimps.BlimpStateMachine
//
// The original declares a private `_owner:Blimp` that it never uses, beside EnemyStateMachine's own private
// `_owner`. TypeScript refuses the same private name in a subclass (trap 23), so it is `blimpStateMachine_owner`.
import type { EnemyRobot } from '../EnemyRobot';
import { EnemyStateMachine } from '../../fsm/EnemyStateMachine';
import type { Blimp } from './Blimp';
import { Attack } from './states/Attack';
import { Bombing } from './states/Bombing';
import { DeployingGun } from './states/DeployingGun';
import { PostBombing } from './states/PostBombing';
import { PreBombing } from './states/PreBombing';
import { RetractingGun } from './states/RetractingGun';
import { Travelling } from './states/Travelling';

export class BlimpStateMachine extends EnemyStateMachine {
  private blimpStateMachine_owner: Blimp | null = null;

  attackState: Attack | null = null;

  bombingState: Bombing | null = null;

  deployingState: DeployingGun | null = null;

  postBombingState: PostBombing | null = null;

  preBombingState: PreBombing | null = null;

  retractingState: RetractingGun | null = null;

  travellingState: Travelling | null = null;

  protected override init(): void {
    const owner: EnemyRobot = this.owner!;
    this.attackState = new Attack(owner);
    this.bombingState = new Bombing(owner);
    this.deployingState = new DeployingGun(owner);
    this.postBombingState = new PostBombing(owner);
    this.preBombingState = new PreBombing(owner);
    this.retractingState = new RetractingGun(owner);
    this.travellingState = new Travelling(owner);
  }
}
