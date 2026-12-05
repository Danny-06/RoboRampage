// com.miniclip.scrapattack.utils.ExplosionResult
export class ExplosionResult {
  body: Box2D.Dynamics.b2Body | null;

  force: Box2D.Common.Math.b2Vec2 | null;

  location: Box2D.Common.Math.b2Vec2 | null;

  constructor(
    param1: Box2D.Dynamics.b2Body | null,
    param2: Box2D.Common.Math.b2Vec2 | null,
    param3: Box2D.Common.Math.b2Vec2 | null,
  ) {
    this.body = param1;
    this.force = param2;
    this.location = param3;
  }
}
