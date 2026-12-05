// com.miniclip.scrapattack.actors.bosses.BossStateMachine
import { uint } from '../../../../../../flash/as3';
import { EnemyStateMachine } from '../../fsm/EnemyStateMachine';
import { BazookaAttackState } from './states/BazookaAttackState';
import { BazookaDeployingState } from './states/BazookaDeployingState';
import { BazookaIdleState } from './states/BazookaIdleState';
import { BazookaRetractingState } from './states/BazookaRetractingState';
import { FlameAttackState } from './states/FlameAttackState';
import { FlameDeployingState } from './states/FlameDeployingState';
import { FlameIdleState } from './states/FlameIdleState';
import { FlameRetractingState } from './states/FlameRetractingState';
import { GunAttackState } from './states/GunAttackState';
import { GunDeployingState } from './states/GunDeployingState';
import { GunIdleState } from './states/GunIdleState';
import { GunRetractingState } from './states/GunRetractingState';
import { NormalState } from './states/NormalState';
import { PoopEnemiesAttackState } from './states/PoopEnemiesAttackState';
import { PoopEnemiesIdleState } from './states/PoopEnemiesIdleState';
import { PoopEnemiesRetractingState } from './states/PoopEnemiesRetractingState';
import { SawAttackState } from './states/SawAttackState';
import { SawDeployingState } from './states/SawDeployingState';
import { SawIdleState } from './states/SawIdleState';
import { SawRetractingState } from './states/SawRetractingState';
import { SawStoppedState } from './states/SawStoppedState';

export class BossStateMachine extends EnemyStateMachine {
  normalState: NormalState | null = null;

  sawDeployingState: SawDeployingState | null = null;

  sawRetractingState: SawRetractingState | null = null;

  sawIdleState: SawIdleState | null = null;

  sawStoppedState: SawStoppedState | null = null;

  sawAttackState: SawAttackState | null = null;

  gunDeployingState: GunDeployingState | null = null;

  gunRetractingState: GunRetractingState | null = null;

  gunIdleState: GunIdleState | null = null;

  gunAttackState: GunAttackState | null = null;

  flameDeployingState: FlameDeployingState | null = null;

  flameRetractingState: FlameRetractingState | null = null;

  flameIdleState: FlameIdleState | null = null;

  flameAttackState: FlameAttackState | null = null;

  bazookaDeployingState: BazookaDeployingState | null = null;

  bazookaRetractingState: BazookaRetractingState | null = null;

  bazookaIdleState: BazookaIdleState | null = null;

  bazookaAttackState: BazookaAttackState | null = null;

  poopEnemiesIdleState: PoopEnemiesIdleState | null = null;

  poopEnemiesAttackState: PoopEnemiesAttackState | null = null;

  poopEnemiesRetractingState: PoopEnemiesRetractingState | null = null;

  private _weaponsBits: number;

  constructor(param1: number) {
    super();
    this._weaponsBits = uint(param1);
  }

  protected override init(): void {
    this.normalState = new NormalState(this.owner!, this._weaponsBits);
    this.sawDeployingState = new SawDeployingState(this.owner!);
    this.sawRetractingState = new SawRetractingState(this.owner!);
    this.sawIdleState = new SawIdleState(this.owner!);
    this.sawStoppedState = new SawStoppedState(this.owner!);
    this.sawAttackState = new SawAttackState(this.owner!);
    this.gunDeployingState = new GunDeployingState(this.owner!);
    this.gunRetractingState = new GunRetractingState(this.owner!);
    this.gunIdleState = new GunIdleState(this.owner!);
    this.gunAttackState = new GunAttackState(this.owner!);
    this.flameDeployingState = new FlameDeployingState(this.owner!);
    this.flameRetractingState = new FlameRetractingState(this.owner!);
    this.flameIdleState = new FlameIdleState(this.owner!);
    this.flameAttackState = new FlameAttackState(this.owner!);
    this.bazookaDeployingState = new BazookaDeployingState(this.owner!);
    this.bazookaRetractingState = new BazookaRetractingState(this.owner!);
    this.bazookaIdleState = new BazookaIdleState(this.owner!);
    this.bazookaAttackState = new BazookaAttackState(this.owner!);
    this.poopEnemiesIdleState = new PoopEnemiesIdleState(this.owner!);
    this.poopEnemiesAttackState = new PoopEnemiesAttackState(this.owner!);
    this.poopEnemiesRetractingState = new PoopEnemiesRetractingState(this.owner!);
  }
}
