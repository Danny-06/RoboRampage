// flash.system.ApplicationDomain: one domain for everything, backed by the class registry. The game asks
// currentDomain for asset classes; the portal's own domains (LoginBoxScreen, YoMe) are not ported.
import { findClass } from '../../runtime/registry';

export class ApplicationDomain {
  private static _current = new ApplicationDomain();
  static get currentDomain(): ApplicationDomain {
    return ApplicationDomain._current;
  }
  constructor(_parent: ApplicationDomain | null = null) {}
  getDefinition(name: string): unknown {
    const cls = findClass(name);
    if (!cls) throw new ReferenceError(`Error #1065: Variable ${name} is not defined.`);
    return cls;
  }
  hasDefinition(name: string): boolean {
    return findClass(name) !== null;
  }
}
