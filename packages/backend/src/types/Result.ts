export type Success<T> = {
  success: true;
  data: T;
};

export type Failure = {
  success: false;
  error: Error;
};

export type Result<T> = Success<T> | Failure;

export function success<T>(data: T): Success<T> {
  return { success: true, data };
}

export function failure(error: Error): Failure {
  return { success: false, error };
}
