import { ApiError } from '@allez/api-client';
import { MutationCache, QueryClient } from '@tanstack/react-query';

export const queryClient: QueryClient = new QueryClient({
  // Any write can change lists, totals and charts, so refresh whatever is on screen. Simpler and safer than
  // tracking which query depends on what, and cheap at this size.
  mutationCache: new MutationCache({ onSuccess: () => void queryClient.invalidateQueries() }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Repeating a refused request will not help. Network and server errors may pass.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
    },
  },
});
