// com.miniclip.gameutils.gamemenus.IGameScreen (interface)
import { AS3Interface } from '../../../../../flash/as3';
import { IScreen } from './IScreen';

export interface IGameScreen extends IScreen {
  startLevel(param1: number): void;

  get currentLevel(): number;

  get totalScore(): number;
}

export const IGameScreen = new AS3Interface('IGameScreen', [IScreen]);
