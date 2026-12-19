import type { FC } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';
import { css } from '../../util/jsx.ts';

interface ElementParam {
	documentURL: string;
	referrer: string;
	ua: string | undefined;
}

const Page: FC<Readonly<ElementParam>> = async ({ documentURL, referrer, ua }) => (
	<html lang="ja">
		<head>
			<style>
				{css`
					table {
						border-collapse: collapse;
					}

					th,
					td {
						border: 1px solid;
						padding: 0.5em;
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
						<th scope="row">リファラー</th>
						<td>
							<a href={referrer}>{referrer}</a>
						</td>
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

const getElement = (params: Readonly<ElementParam>): JSX.Element => <Page documentURL={params.documentURL} referrer={params.referrer} ua={params.ua} />;

export default Page;
export { getElement };
