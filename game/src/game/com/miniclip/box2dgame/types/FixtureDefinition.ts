// com.miniclip.box2dgame.types.FixtureDefinition
import { runPreSuper } from '../../../../../flash/as3';
import { initBox2DBase } from '../../../../../runtime/box2d';
import Box2D from '../../../../../vendor/box2dweb/box2d.js';
import { Material } from './Material';

/**
 * The root of the game's fixture definitions. RegularPolygonDefinition has pre-super code, so this runs it
 * (docs/port-conventions.md, trap 20); b2FixtureDef's constructor calls nothing of the game's, so running it
 * right after the library's constructor keeps ActionScript's order.
 */
export class FixtureDefinition extends Box2D.Dynamics.b2FixtureDef {
  constructor() {
    super();
    initBox2DBase(this, 'b2FixtureDef');
    runPreSuper(this, new.target);
  }

  set material(param1: Material) {
    this.friction = param1.friction;
    this.density = param1.density;
    this.restitution = param1.restitution;
  }

  get material(): Material {
    // As the original: (friction, density, restitution) into Material(friction, restitution, density).
    return new Material(this.friction, this.density, this.restitution);
  }
}
