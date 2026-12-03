// Errors that the release Flash Player would swallow (trap 13): one per event handler, timer or frame step.
// They are logged, kept for the development overlay, and never stop the game loop.

export interface ReportedError {
  where: string;
  error: unknown;
  /** Game clock tick when it happened (set by the loop), or -1 outside it. */
  tick: number;
}

const reported: ReportedError[] = [];
const MAX_KEPT = 50;
let currentTick = -1;
type Handler = (e: ReportedError) => void;
let handler: Handler | null = null;
let total = 0;

/** Logs an error caught at a boundary where Flash would carry on. */
export function reportError(error: unknown, where: string): void {
  const e: ReportedError = { where, error, tick: currentTick };
  reported.push(e);
  total++;
  if (reported.length > MAX_KEPT) reported.shift();
  console.error(`[${where}]`, error);
  handler?.(e);
}

/** Tests: be told about every reported error (for example to fail the test). Null removes it. */
export function onReportedError(h: Handler | null): void {
  handler = h;
}

export function reportedErrors(): readonly ReportedError[] {
  return reported;
}

/** Errors reported since the start (or the last clear), including those no longer kept. */
export function reportedErrorCount(): number {
  return total;
}

export function clearReportedErrors(): void {
  reported.length = 0;
  total = 0;
}

export function setErrorTick(tick: number): void {
  currentTick = tick;
}

/** Text of an error for display. */
export function errorText(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}
