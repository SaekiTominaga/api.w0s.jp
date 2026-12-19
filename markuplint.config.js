/** @type {import('@markuplint/ml-config').Config} */
export default {
	extends: ['@w0s/markuplint-config'],
	parser: {
		'\\.tsx$': '@markuplint/jsx-parser',
	},
	spec: {
		'\\.tsx$': '@markuplint/react-spec',
	},
	overrideMode: 'merge',
	overrides: {
		'**/*.tsx': {
			rules: {
				'no-empty-palpable-content': false,
			},
			nodeRules: [
				{
					selector: 'head',
					rules: {
						'permitted-contents': false, // HTML メールでは `<title>` 要素は任意
					},
				},
			],
		},
	},
};
