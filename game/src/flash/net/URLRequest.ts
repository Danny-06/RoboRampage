// flash.net.URLRequest: the URL only (the game sets nothing else).
export class URLRequest {
  url: string;
  constructor(url: string | null = null) {
    this.url = url ?? '';
  }
}
