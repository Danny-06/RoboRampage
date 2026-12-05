// com.miniclip.scrapattack.configs.MotionConfig
export class MotionConfig {
  walkSpeed = 0.2;

  runSpeed = 0.3;

  wheelRatio = 10;

  speedLimit = 5;

  toString(): string {
    let _loc1_ = '';
    _loc1_ += '{ MotionConfig ( ';
    _loc1_ += String(this.walkSpeed) + ', ';
    _loc1_ += String(this.runSpeed) + ', ';
    _loc1_ += String(this.wheelRatio) + ', ';
    return _loc1_ + (String(this.speedLimit) + ' ) }');
  }
}
