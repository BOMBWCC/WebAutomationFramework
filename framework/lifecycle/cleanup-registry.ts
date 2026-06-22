export interface CleanupFailure {
  name: string;
  error: unknown;
}

export class CleanupRegistryError extends Error {
  constructor(readonly failures: CleanupFailure[]) {
    super(`Cleanup failed: ${failures.map(({ name }) => name).join(', ')}`);
    this.name = 'CleanupRegistryError';
  }
}

export class CleanupRegistry {
  private readonly actions: Array<{ name: string; run: () => Promise<void> }> = [];

  register(name: string, run: () => Promise<void>): void {
    this.actions.push({ name, run });
  }

  async run(): Promise<void> {
    const failures: CleanupFailure[] = [];

    for (const action of [...this.actions].reverse()) {
      try {
        await action.run();
      } catch (error) {
        failures.push({ name: action.name, error });
      }
    }

    if (failures.length > 0) {
      throw new CleanupRegistryError(failures);
    }
  }
}
