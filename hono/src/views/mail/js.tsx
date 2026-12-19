import type { FC } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';

interface ElementParam {
	documentURL: string;
	message: string;
	jsURL: string;
	lineNumber: number;
	columnNumber: number;
	ua: string | undefined;
}

const Page: FC<Readonly<ElementParam>> = async ({ documentURL, message, jsURL, lineNumber, columnNumber, ua }) => (
	<html lang="ja">
		<head>
			<style>
				{`
					table {
						border-collapse: collapse;
					}

					th,
					td {
						padding: 0.5em;
						border: 1px solid;
					}

					th {
						background-color: #eee;
						text-align: left;
					}

					dt {
						font-weight: bold;
					}

					dd {
						margin-left: 1em;
					}
				`}
			</style>
		</head>
		<body>
			<table>
				<tbody>
					<tr>
						<th scope="row">ページ URL</th>
						<td>
							<a href={documentURL}>{documentURL}</a>
						</td>
					</tr>
					<tr>
						<th scope="row">JavaScript URL</th>
						<td>
							<a href={jsURL}>{jsURL}</a>
						</td>
					</tr>
					<tr>
						<th scope="row">行数</th>
						<td>{lineNumber}</td>
					</tr>
					<tr>
						<th scope="row">列数</th>
						<td>{columnNumber}</td>
					</tr>
					<tr>
						<th scope="row">メッセージ</th>
						<td>{message}</td>
					</tr>
				</tbody>
			</table>

			<dl>
				<div>
					<dt>ユーザーエージェント</dt>
					<dd>{ua}</dd>
				</div>
			</dl>
		</body>
	</html>
);

const getElement = (params: Readonly<ElementParam>): JSX.Element => (
	<Page
		documentURL={params.documentURL}
		message={params.message}
		jsURL={params.jsURL}
		lineNumber={params.lineNumber}
		columnNumber={params.columnNumber}
		ua={params.ua}
	/>
);

export default Page;
export { getElement };
