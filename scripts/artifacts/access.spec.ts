import { describe, expect, test } from 'bun:test';
import { accessProblems } from './access';

describe('accessProblems', () => {
	const npmjs = {
		registry: 'https://registry.npmjs.org',
		access: 'restricted',
	};

	test('accepts a package public on npmjs', () => {
		expect(
			accessProblems({ name: '@softistx/drizzle', publishConfig: npmjs }),
		).toEqual([]);
	});

	test('refuses restricted access, another registry, and no publishConfig', () => {
		for (const publishConfig of [
			{ registry: 'https://npm.softistx.com', access: 'restricted' },
			{ registry: 'https://registry.npmjs.org', access: 'public' },
			{ registry: 'https://npm.softistx.com', access: 'restricted' },
			{ registry: 'https://npm.pkg.github.com', access: 'restricted' },
			undefined,
		]) {
			const problems = accessProblems({ name: '@softistx/s3', publishConfig });
			expect(problems).toHaveLength(1);
			expect(problems[0]).toStartWith('@softistx/s3:');
		}
	});

	test('refuses private: true', () => {
		const problems = accessProblems({
			name: '@softistx/s3',
			publishConfig: npmjs,
			private: true,
		});
		expect(problems).toHaveLength(1);
		expect(problems[0]).toContain('private: true');
	});
});
