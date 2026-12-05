// com.miniclip.box2dgame.actors.Actor (interface)
import type { Point } from '../../../../../flash/geom/Point';
import type { World } from '../World';

export interface Actor {
  get world(): World;

  get angle(): number;

  get position(): Point;

  get linearVelocity(): Point;

  get angularVelocity(): number;

  get health(): number;

  get symbolID(): string | null;
  set symbolID(param1: string | null);

  get active(): boolean;
  set active(param1: boolean);

  step(param1: number): void;

  sleep(): void;

  applyImpulse(param1: Point, param2: Point): void;

  applyForce(param1: Point, param2: Point): void;

  setPosition(param1: Point): void;

  setAngle(param1: number): void;

  setLinearVelocity(param1: Point): void;

  takeDamage(param1: number): number;

  restoreHealth(param1: number): number;

  get centerOffset(): Point;
  set centerOffset(param1: Point);
}
