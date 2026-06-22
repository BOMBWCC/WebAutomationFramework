export function shouldRethrowCleanupFailure(
  status: string | undefined,
  expectedStatus: string,
): boolean {
  return status === expectedStatus;
}
