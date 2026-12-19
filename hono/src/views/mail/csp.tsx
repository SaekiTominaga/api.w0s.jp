import type { FC } from 'hono/jsx';
import type { JSX } from 'hono/jsx/jsx-runtime';
import type { ReportingApiV1CSP } from '../../controller/csp.ts';
import { css } from '../../util/jsx.ts';

interface ElementParam {
	reportings: ReportingApiV1CSP[];
}

const Page: FC<Readonly<ElementParam>> = async ({ reportings }) => (
	<html lang="ja">
		<head>
			<style>
				{css`
					.disposition {
						display: inline-block;
						border-radius: 0.25em;
						background-color: #767676;
						padding: 0.25em 0.5em;
						line-height: 1;
						color: #fff;
					}

					.disposition.-enforce {
						background-color: #337ab7;
					}

					.disposition.-report {
						background-color: #36c6d3;
					}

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
				`}
			</style>
		</head>
		<body>
			<p>{reportings.length}件のレポート</p>

			{reportings.map(async ({ body, user_agent: userAgent }, index) => (
				<>
					{index > 0 ? <hr /> : undefined}

					<p>
						{body.disposition === 'enforce' ? <span class="disposition -enforce">Enforce</span> : undefined}
						{body.disposition === 'report' ? <span class="disposition -report">Report Only</span> : undefined}
						{!['enforce', 'report'].includes(body.disposition) ? <span class="disposition">Unknown</span> : undefined}
					</p>

					<table>
						<tbody>
							<tr>
								<th scope="row">
									<code>documentURL</code>
								</th>
								<td>
									<a href={body.documentURL}>{body.documentURL}</a>
								</td>
							</tr>
							<tr>
								<th scope="row">
									<code>referrer</code>
								</th>
								<td>{body.referrer}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>blockedURL</code>
								</th>
								<td>{body.blockedURL}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>effectiveDirective</code>
								</th>
								<td>{body.effectiveDirective}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>originalPolicy</code>
								</th>
								<td>{body.originalPolicy}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>sourceFile</code>
								</th>
								<td>{body.sourceFile}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>sample</code>
								</th>
								<td>{body.sample}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>statusCode</code>
								</th>
								<td>{body.statusCode}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>lineNumber</code>
								</th>
								<td>{body.lineNumber}</td>
							</tr>
							<tr>
								<th scope="row">
									<code>columnNumber</code>
								</th>
								<td>{body.columnNumber}</td>
							</tr>
						</tbody>
					</table>

					<p>{userAgent}</p>
				</>
			))}
		</body>
	</html>
);

const getElement = (params: Readonly<ElementParam>): JSX.Element => <Page reportings={params.reportings} />;

export default Page;
export { getElement };
