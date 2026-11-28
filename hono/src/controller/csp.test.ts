import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { env } from '@w0s/env-value-type';
import app from '../app.ts';
import { cors, filterCspViolation, filterNotice, isReportingApiV1 } from './csp.ts';

const origin = env('CSP_ALLOW_ORIGINS', 'string[]').at(0)!;

await test('isReportingApiV1()', async (t) => {
	await t.test('ReportingApiV1', () => {
		assert.equal(isReportingApiV1([]), true);
	});

	await t.test('ReportingApiSafari', () => {
		assert.equal(
			isReportingApiV1({
				type: `csp-violation`,
				url: '',
				body: {
					documentURL: '',
					effectiveDirective: '',
					originalPolicy: '',
					disposition: 'enforce',
					statusCode: 0,
				},
			}),
			false,
		);
	});

	await t.test('ReportUri', () => {
		assert.equal(
			isReportingApiV1({
				'csp-report': {
					'document-uri': '',
					'violated-directive': '',
					'original-policy': '',
				},
			}),
			false,
		);
	});
});

await test('filterCspViolation()', () => {
	const reportings = filterCspViolation([
		{
			age: 0,
			body: {
				documentURL: 'https://example.com/1',
				referrer: 'referrer',
				blockedURL: 'blockedURL',
				effectiveDirective: 'effectiveDirective',
				originalPolicy: 'originalPolicy',
				sourceFile: 'sourceFile',
				sample: 'sample',
				disposition: 'enforce',
				statusCode: 11,
				lineNumber: 12,
				columnNumber: 13,
			},
			type: 'csp-violation',
			url: 'https://example.com/2',
			user_agent: 'UA1',
		},
		{
			age: 99,
			body: {
				key1: 'foo',
				key2: 'bar',
			},
			type: 'another-type',
			url: 'https://example.com/3',
			user_agent: 'UA2',
		},
	]);

	assert.deepEqual(reportings, [
		{
			age: 0,
			body: {
				documentURL: 'https://example.com/1',
				referrer: 'referrer',
				blockedURL: 'blockedURL',
				effectiveDirective: 'effectiveDirective',
				originalPolicy: 'originalPolicy',
				sourceFile: 'sourceFile',
				sample: 'sample',
				disposition: 'enforce',
				statusCode: 11,
				lineNumber: 12,
				columnNumber: 13,
			},
			type: 'csp-violation',
			url: 'https://example.com/2',
			user_agent: 'UA1',
		},
	]);
});

await test('filterNotice()', async (t) => {
	await t.test('enforce', () => {
		assert.equal(
			filterNotice([
				{
					age: 0,
					body: {
						documentURL: 'http://example.com/documentURL',
						effectiveDirective: 'effectiveDirective',
						originalPolicy: 'originalPolicy',
						disposition: 'enforce',
						statusCode: 11,
					},
					type: 'csp-violation',
					url: 'https://example.com/',
					user_agent: 'Mozilla/5.0...',
				},
			]).length,
			1,
		);
	});

	await t.test('report', () => {
		assert.deepEqual(
			filterNotice([
				{
					age: 0,
					body: {
						documentURL: 'http://example.com/documentURL',
						effectiveDirective: 'effectiveDirective',
						originalPolicy: 'originalPolicy',
						disposition: 'report',
						statusCode: 11,
					},
					type: 'csp-violation',
					url: 'https://example.com/',
					user_agent: 'Mozilla/5.0...',
				},
			]).length,
			0,
		);
	});
});

await test('cors()', async (t) => {
	await t.test('invalid documentURL', () => {
		assert.equal(
			cors(
				[
					{
						age: 0,
						body: {
							documentURL: 'xxx',
							effectiveDirective: 'effectiveDirective',
							originalPolicy: 'originalPolicy',
							disposition: 'enforce',
							statusCode: 11,
						},
						type: 'csp-violation',
						url: 'https://example.com/',
						user_agent: 'Mozilla/5.0...',
					},
				],
				[],
			),
			false,
		);
	});

	await t.test('disallow documentURL origin', () => {
		assert.equal(
			cors(
				[
					{
						age: 0,
						body: {
							documentURL: 'http://example.com/documentURL',
							effectiveDirective: 'effectiveDirective',
							originalPolicy: 'originalPolicy',
							disposition: 'enforce',
							statusCode: 11,
						},
						type: 'csp-violation',
						url: 'https://example.com/',
						user_agent: 'Mozilla/5.0...',
					},
				],
				['http://example.net'],
			),
			false,
		);
	});
});

await test('app()', async (t) => {
	await t.test('old type (no report)', async () => {
		const res = await app.request('/report/csp', {
			method: 'post',
			headers: new Headers({ 'Content-Type': 'application/csp-report' }),
			body: JSON.stringify({
				'csp-report': {
					'document-uri': '',
					'violated-directive': '',
					'original-policy': '',
				},
			}),
		});

		assert.equal(res.status, 204);
		assert.equal(res.headers.get('Content-Type'), null);
		assert.equal(await res.text(), '');
	});

	await t.test('success', async () => {
		const res = await app.request('/report/csp', {
			method: 'post',
			headers: new Headers({ 'Content-Type': 'application/reports+json' }),
			body: JSON.stringify([
				{
					age: 0,
					body: {
						documentURL: `${origin}/documentURL`,
						referrer: 'referrer',
						blockedURL: 'http://example.com/blockedURL',
						effectiveDirective: 'effectiveDirective',
						originalPolicy: 'originalPolicy',
						sourceFile: 'sourceFile',
						sample: 'sample',
						disposition: 'disposition',
						statusCode: 11,
						lineNumber: 12,
						columnNumber: 13,
					},
					type: 'csp-violation',
					url: 'https://example.com/1',
					user_agent: 'Mozilla/5.0...',
				},
			]),
		});

		assert.equal(res.status, 204);
		assert.equal(res.headers.get('Content-Type'), null);
		assert.equal(await res.text(), '');
	});
});
