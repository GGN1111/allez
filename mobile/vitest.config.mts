import { defineConfig } from 'vitest/config';

// Tests cover the logic below the screens: storage, sync and sign-in. They need no phone.
export default defineConfig({ test: { include: ['src/**/*.test.ts'] } });
