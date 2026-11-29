// Plan 5.8: logs only the error message, never the input (names, BP values, endpoints).
export function logUnexpected(where: string, error: unknown) {
  console.error({
    event: "unexpected_error",
    where,
    message: error instanceof Error ? error.message : String(error),
  });
}

// For Server Actions: log, then hand the UI its Indonesian message.
export function unexpected(where: string, error: unknown, message: string) {
  logUnexpected(where, error);
  return { error: message };
}
