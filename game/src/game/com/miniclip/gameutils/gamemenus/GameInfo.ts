// com.miniclip.gameutils.gamemenus.GameInfo
export class GameInfo {
  id: string | null = null;

  shortName: string | null = null;

  longName: string | null = null;

  version: string | null = null;

  constructor(
    param1: string | null = '',
    param2: string | null = '',
    param3: string | null = '',
    param4: string | null = '',
  ) {
    this.id = param1;
    this.shortName = param2;
    this.longName = param3;
    this.version = param4;
  }
}
