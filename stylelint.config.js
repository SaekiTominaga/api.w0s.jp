/** @type {import('stylelint').Config} */
export default {
	rules: {},
	extends: ['@w0s/stylelint-config'],
	overrides: [
		{
			files: ['**/*.tsx'],
			customSyntax: 'postcss-styled-syntax',
		},
		{
			files: ['hono/src/views/mail/**/*.tsx'],
			rules: {
				/**
				 * Enforce conventions
				 */
				/* Layout mappings */
				'property-layout-mappings': 'physical',
				'value-keyword-layout-mappings': 'physical',

				/* Notation */
				'display-notation': 'short',
				'font-weight-notation': 'named-where-possible',

				/* Pattern */
				'selector-class-pattern': '^-?([a-z][a-z0-9]*)(-[a-z0-9]+)*$',
			},
		},
	],
};
