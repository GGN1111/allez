import { ApiError } from '@allez/api-client';

/** What to tell the user, one line per problem. */
export function errorMessages(error: unknown): string[] {
  if (error instanceof ApiError) {
    const byField = Object.values(error.problem.errors ?? {}).flat();
    if (byField.length > 0) return byField;
    if (error.status === 429) return ['Too many attempts. Wait a minute and try again.'];
    if (error.status >= 500) return ['Something went wrong on the server. Try again in a moment.'];
    return [error.message];
  }
  // fetch throws a TypeError when it gets no response at all.
  if (error instanceof TypeError) return ['The server cannot be reached. Check your connection.'];
  return [error instanceof Error ? error.message : 'Something went wrong.'];
}
