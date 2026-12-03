import { describe, expect, it } from 'vitest';
import { AS3Object, as, int, pendingPreSuper, preSuper, uint } from '../../../src/flash/as3';

// The shape of BaseActor / LandRobot / CrazyGun: the base constructor calls a method the subclass overrides,
// and the subclasses set fields before super(...).
const log: string[] = [];

class Base extends AS3Object {
  baseField!: number;
  constructor(arg: string) {
    preSuper(new.target, (self) => {
      self.baseField = 1; // an initialiser of Base
      log.push('Base pre');
    });
    super();
    log.push(`Base body ${arg}`);
    this.initialize();
  }
  protected initialize(): void {
    log.push('Base.initialize');
  }
}

class Middle extends Base {
  middleField!: string;
  constructor(arg: string) {
    preSuper(new.target, (self) => {
      self.middleField = 'set before super';
      log.push('Middle pre');
    });
    super(arg);
    log.push('Middle body');
  }
}

class Leaf extends Middle {
  builder!: string;
  seenInInitialize!: string;
  declaredOnly!: number;
  constructor(builder: string) {
    preSuper(new.target, (self) => {
      self.seenInInitialize = ''; // an initialiser of Leaf: in preSuper, not on the field
      self.builder = builder;
      log.push('Leaf pre');
    });
    super(new Helper().name); // a construction inside the super arguments
    log.push('Leaf body');
  }
  protected override initialize(): void {
    log.push('Leaf.initialize');
    this.seenInInitialize = `${this.builder}/${this.middleField}/${this.baseField}`;
    this.declaredOnly = 7;
  }
}

class Helper extends AS3Object {
  name!: string;
  constructor() {
    preSuper(new.target, (self) => {
      self.name = 'helper';
      log.push('Helper pre');
    });
    super();
  }
}

describe('preSuper (trap 20)', () => {
  it('runs pre-super code in ActionScript order, before the base constructor', () => {
    log.length = 0;
    const leaf = new Leaf('b');
    expect(log).toEqual([
      'Helper pre',
      'Leaf pre',
      'Middle pre',
      'Base pre',
      'Base body helper',
      'Leaf.initialize',
      'Middle body',
      'Leaf body',
    ]);
    expect(leaf.seenInInitialize).toBe('b/set before super/1');
    expect(pendingPreSuper()).toBe(0);
  });

  it('keeps a field set by an overridden method called from the base constructor', () => {
    // Needs useDefineForClassFields: false. With [[Define]] semantics the field declaration `declaredOnly!`
    // would reset it to undefined after super() returns.
    expect(new Leaf('x').declaredOnly).toBe(7);
  });

  it('does not let a field initialiser overwrite a value set from the base constructor', () => {
    // A field with an initialiser in a subclass runs after super(): this is the trap. The convention moves
    // such initialisers into preSuper; this test documents what happens without it.
    class B extends AS3Object {
      constructor() {
        super();
        this.init();
      }
      init(): void {}
    }
    class D extends B {
      value = 1;
      override init(): void {
        this.value = 2;
      }
    }
    expect(new D().value).toBe(1);
  });
});

describe('int, uint, as', () => {
  it('truncates and wraps like ActionScript', () => {
    expect([int(2.9), int(-2.9), int(NaN), int(Infinity), int(2 ** 31)]).toEqual([2, -2, 0, 0, -(2 ** 31)]);
    expect([uint(-1), uint(3.7), uint(NaN)]).toEqual([4294967295, 3, 0]);
  });
  it('as gives null on a mismatch', () => {
    expect(as(new Helper(), Helper)).toBeInstanceOf(Helper);
    expect(as(new Helper(), Leaf)).toBeNull();
    expect(as(null, Helper)).toBeNull();
  });
});
