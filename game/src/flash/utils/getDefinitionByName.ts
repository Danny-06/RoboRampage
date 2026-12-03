// flash.utils.getDefinitionByName: the class registered under an ActionScript name (runtime/registry.ts).
// Flash throws ReferenceError #1065 for a name it does not know.
import { findClass } from '../../runtime/registry';

export function getDefinitionByName(name: string): unknown {
  const cls = findClass(name);
  if (!cls) throw new ReferenceError(`Error #1065: Variable ${name} is not defined.`);
  return cls;
}
