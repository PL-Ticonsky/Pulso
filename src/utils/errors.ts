export class AppError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly originalCause?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (__DEV__) console.error(error);
  return 'No pudimos completar la operación. Inténtalo de nuevo.';
}
