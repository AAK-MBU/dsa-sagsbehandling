import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit()],
	// Vitest (npm run test): the helpers in src/lib, run in Node. A test file
	// sits next to what it tests, as foo.test.ts beside foo.ts.
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
