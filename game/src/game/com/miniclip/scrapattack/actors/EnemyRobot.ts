// com.miniclip.scrapattack.actors.EnemyRobot (interface)
//
// GameWrapper, Explosion, Statistics and WaveManager test `x is EnemyRobot`: it has a runtime value, which extends
// Robot's.
import { AS3Interface } from '../../../../../flash/as3';
import type { Actor } from '../../box2dgame/actors/Actor';
import { Robot } from './Robot';

export interface EnemyRobot extends Robot {
  get target(): Actor | null;
  set target(param1: Actor | null);
}

export const EnemyRobot = new AS3Interface('EnemyRobot', [Robot]);
