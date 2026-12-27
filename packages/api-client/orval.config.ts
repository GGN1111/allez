import { defineConfig } from 'orval';

export default defineConfig({
  allez: {
    input: './openapi.json',
    output: {
      target: './src/generated/api.ts',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: { path: './src/http.ts', name: 'apiFetch' },
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
});
