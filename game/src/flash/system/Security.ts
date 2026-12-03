// flash.system.Security, SecurityDomain and LoaderContext: the parts the game reads. The sandbox is reported as
// a local trusted one, as for the projector (assumed: not read from the projector); absoluteURI only compares it
// with REMOTE.
export class Security {
  static readonly REMOTE = 'remote';
  static readonly LOCAL_TRUSTED = 'localTrusted';
  static readonly sandboxType: string = Security.LOCAL_TRUSTED;
}

export class SecurityDomain {
  private static _current = new SecurityDomain();
  static get currentDomain(): SecurityDomain {
    return SecurityDomain._current;
  }
}

export class LoaderContext {
  constructor(
    public checkPolicyFile = false,
    public applicationDomain: unknown = null,
    public securityDomain: SecurityDomain | null = null,
  ) {}
}
