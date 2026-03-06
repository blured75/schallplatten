export class TechnicalError extends Error {
  public readonly originalError?: Error;
  public readonly stack?: string;

  constructor(error: Error) {
    super(error.message);
    this.name = 'TechnicalError';
    this.originalError = error;
    this.stack = error.stack;
    
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, TechnicalError);
    }
  }

  static from(error: unknown): TechnicalError {
    return new TechnicalError(error instanceof Error ? error : new Error(String(error)));
  }
}