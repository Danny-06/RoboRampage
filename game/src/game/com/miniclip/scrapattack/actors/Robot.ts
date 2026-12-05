// com.miniclip.scrapattack.actors.Robot (interface)
//
// Tested with `is` and `as` through EnemyRobot, which extends it, so it has a runtime value too
// (docs/port-conventions.md, "Interfaces").
import { AS3Interface } from '../../../../../flash/as3';
import type { Action } from '../../box2dgame/actions/Action';
import type { Actor } from '../../box2dgame/actors/Actor';
import type { TerrainActor } from '../../terraingame/actors/TerrainActor';

export interface Robot extends Actor {
  getPose(): string;
  get orientation(): number;
  set orientation(param1: number);
  get terrain(): TerrainActor | null;
  isHit(): boolean;
  performAction(param1: Action): void;
}

export const Robot = new AS3Interface('Robot');
