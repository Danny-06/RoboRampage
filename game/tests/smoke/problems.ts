import type { Page } from '@playwright/test';

/**
 * Headless Chrome has no GPU compositing: it reads each WebGL frame back for its software compositor and its GL
 * driver warns about it. The page itself calls readPixels zero times (checked 3 December 2026 by counting the
 * calls), so this one performance message is the test machine's, not the game's.
 */
const HEADLESS_NOISE = /GL Driver Message \(OpenGL, Performance, [^)]*\): GPU stall due to ReadPixels/;

/**
 * Collects console errors and warnings, uncaught errors and failed requests of a page. A failed request names the
 * browser's reason: a page that navigates away aborts its downloads in progress (`net::ERR_ABORTED`).
 */
export function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return;
    if (HEADLESS_NOISE.test(message.text())) return;
    problems.push(`console ${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`uncaught error: ${error.message}`));
  page.on('requestfailed', (request) =>
    problems.push(`request failed (${request.failure()?.errorText ?? 'unknown'}): ${request.url()}`),
  );
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });
  return problems;
}
