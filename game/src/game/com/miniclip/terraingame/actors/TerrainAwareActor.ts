// com.miniclip.terraingame.actors.TerrainAwareActor (interface)
//
// TerrainActor tests `actorB is TerrainAwareActor`, so the interface has a runtime value too (BaseRobot, Debris and
// JunkRobot call implement()). Actor, its base, is never tested at run time and has no value.
import { AS3Interface } from '../../../../../flash/as3';
import type { Actor } from '../../box2dgame/actors/Actor';

export interface TerrainAwareActor extends Actor {
  preventTerrainTunneling(param1: number): void;
}

export const TerrainAwareActor = new AS3Interface('TerrainAwareActor');
