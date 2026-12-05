// com.miniclip.gameutils.gamemenus.IScreen (interface)
import { AS3Interface } from '../../../../../flash/as3';

export interface IScreen {
  show(): void;

  hide(): void;
}

export const IScreen = new AS3Interface('IScreen');
