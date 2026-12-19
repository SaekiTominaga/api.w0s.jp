import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { css } from './jsx.ts';

await test('css()', () => {
	assert.equal(css`foo`, 'foo');
});
