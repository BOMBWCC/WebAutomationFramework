import type { ConsoleMessage, Page, Request, TestInfo } from '@playwright/test';

import { redact } from './redact';

interface DiagnosticEntry {
  type: 'console' | 'pageerror' | 'requestfailed';
  message: string;
  details?: unknown;
}

export class DiagnosticsCollector {
  private readonly entries: DiagnosticEntry[] = [];

  private readonly onConsole = (message: ConsoleMessage): void => {
    if (message.type() === 'error') {
      this.add({ type: 'console', message: message.text() });
    }
  };

  private readonly onPageError = (error: Error): void => {
    this.add({ type: 'pageerror', message: error.message, details: { stack: error.stack } });
  };

  private readonly onRequestFailed = (request: Request): void => {
    this.add({
      type: 'requestfailed',
      message: `${request.method()} ${request.url()}`,
      details: request.failure(),
    });
  };

  private constructor(
    private readonly page: Page,
    private readonly testInfo: TestInfo,
    private readonly sensitiveKeys: string[],
  ) {
    page.on('console', this.onConsole);
    page.on('pageerror', this.onPageError);
    page.on('requestfailed', this.onRequestFailed);
  }

  static attach(page: Page, testInfo: TestInfo, sensitiveKeys: string[] = []): DiagnosticsCollector {
    return new DiagnosticsCollector(page, testInfo, sensitiveKeys);
  }

  async dispose(): Promise<void> {
    this.page.off('console', this.onConsole);
    this.page.off('pageerror', this.onPageError);
    this.page.off('requestfailed', this.onRequestFailed);

    if (this.entries.length === 0 || this.testInfo.status === this.testInfo.expectedStatus) {
      return;
    }

    const payload = redact(
      {
        url: this.page.url(),
        entries: this.entries,
      },
      this.sensitiveKeys,
    );
    await this.testInfo.attach('diagnostics.json', {
      body: Buffer.from(JSON.stringify(payload, null, 2)),
      contentType: 'application/json',
    });
  }

  private add(entry: DiagnosticEntry): void {
    this.entries.push(entry);
    if (this.entries.length > 100) {
      this.entries.shift();
    }
  }
}
