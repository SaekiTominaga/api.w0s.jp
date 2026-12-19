import type { FC } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';

interface ElementParam {
	documentURL: string;
	eventType: string;
	ua: string | undefined;
}

const Page: FC<Readonly<ElementParam>> = async ({ documentURL, eventType, ua }) => (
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
						<th scope="row">イベント種別</th>
						<td>{eventType}</td>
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

const getElement = (params: Readonly<ElementParam>): JSX.Element => <Page documentURL={params.documentURL} eventType={params.eventType} ua={params.ua} />;

export default Page;
export { getElement };
