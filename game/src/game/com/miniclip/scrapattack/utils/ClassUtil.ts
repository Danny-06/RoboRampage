// com.miniclip.scrapattack.utils.ClassUtil
import { asClass, type Class } from '../../../../../flash/as3';
import { getDefinitionByName } from '../../../../../flash/utils/getDefinitionByName';

export class ClassUtil {
  static getInstance(param1: string): unknown {
    const _loc2_ = ClassUtil.getClass(param1);
    if (_loc2_ == null) {
      return null;
    }
    return new _loc2_();
  }

  private static getClass(param1: string): Class | null {
    const className = param1;
    let definition: Class | null = null;
    try {
      definition = asClass(getDefinitionByName(className));
    } catch {
      // As the original: an unknown name gives null.
    }
    return definition;
  }
}
