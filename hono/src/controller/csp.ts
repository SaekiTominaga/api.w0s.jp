import { inspect } from 'node:util';
import { SqliteError } from 'better-sqlite3';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { env } from '@w0s/env-value-type';
import type { Variables } from '../app.ts';
import ReportCspDao from '../db/CSP.ts';
import Mail from '../util/Mail.ts';
import { header as headerValidator } from '../validator/csp.ts';
import { getElement } from '../views/mail/csp.tsx';
import type { DCsp } from '../../../@types/dbReport.d.ts';

interface CSPViolationReportBody {
	/* https://www.w3.org/TR/2026/WD-CSP3-20261027/#reporting */
	documentURL: string; // 違反が発生したドキュメントの URL
	referrer?: string | null; // 違反が発生した文書の参照元
	blockedURL?: string; // ブロックされたリソースの URL
	effectiveDirective: string; // 違反が発生したディレクティブ
	originalPolicy: string; // 元のポリシー
	sourceFile?: string | null;
	sample?: string | null; // 違反の原因となったインラインスクリプト、イベントハンドラー、またはスタイルの最初の40文字
	disposition: string; // 本来は 'enforce' | 'report' だが実際はそれ以外の値が来ることもある
	statusCode: number;
	lineNumber?: number | null;
	columnNumber?: number | null;
} // 各プロパティの null は Firefox 149+ のために必要

interface ReportingApiV1 {
	/* https://www.w3.org/TR/2025/WD-reporting-1-20250611/#serialize-reports */
	age: number; // レポートのタイムスタンプと現在時刻の間のミリ秒数
	type: string;
	url: string;
	user_agent: string;
	body: Readonly<Record<string, unknown>>;
}

interface ReportingApiV1CSP {
	age: number; // レポートのタイムスタンプと現在時刻の間のミリ秒数
	type: `csp-violation`;
	url: string;
	user_agent: string;
	body: Readonly<CSPViolationReportBody>;
}

interface ReportingApiSafari {
	/* Safari 18.3-; https://www.w3.org/TR/2025/WD-reporting-1-20250611/#interface-reporting-observer */
	type: `csp-violation`;
	url: string;
	body: Readonly<CSPViolationReportBody>;
}

interface ReportUri {
	/* Firefox 148-; https://www.w3.org/TR/2026/WD-CSP3-20261027/#deprecated-serialize-violation */
	'csp-report': Readonly<{
		'document-uri': string; // 違反が発生したドキュメントの URL
		referrer?: string; // 違反が発生した文書の参照元
		'blocked-uri'?: string; // ブロックされたリソースの URL
		'effective-directive'?: string; // 違反が発生したディレクティブ
		'violated-directive': string; // `effective-directive` の旧名称
		'original-policy': string; // 元のポリシー
		disposition?: 'enforce' | 'report';
		'status-code'?: number; // 古い Firefox は送られない
		'script-sample'?: string; // 違反の原因となったインラインスクリプト、イベントハンドラー、またはスタイルの最初の40文字
		'source-file'?: string;
		'line-number'?: number;
		'column-number'?: number;
	}>;
}

/* ===== CSP エラー ===== */

const isReportingApiV1 = (arg: readonly Readonly<ReportingApiV1>[] | Readonly<ReportingApiSafari> | Readonly<ReportUri>): arg is ReportingApiV1[] =>
	Array.isArray(arg);

const filterCspViolation = (requestJson: readonly Readonly<ReportingApiV1>[]): ReportingApiV1CSP[] =>
	/* Chrome, Safari 18.4+, Firefox 149+ */
	requestJson.filter((data) => data.type === 'csp-violation') as ReportingApiV1CSP[];

const filterNotice = (reportingList: readonly Readonly<ReportingApiV1CSP>[]): ReportingApiV1CSP[] =>
	reportingList.filter(({ body }) => body.disposition !== 'report');

const cors = (reportings: readonly Readonly<ReportingApiV1CSP>[], allowOrigins: readonly string[]): boolean =>
	reportings.some(({ body }) => {
		const url = URL.parse(body.documentURL);
		if (url === null) {
			return false;
		}

		return allowOrigins.includes(url.origin);
	});

const cspApp = new Hono<{ Variables: Variables }>().post(headerValidator, async (context) => {
	const { req } = context;
	const logger = context.get('logger');

	const { contentType } = req.valid('header');
	const ua = req.header('User-Agent');
	const reportingData = await req.json<ReportingApiV1[] | ReportingApiSafari | ReportUri>();

	logger.debug(`${inspect(reportingData)} ${contentType} <${String(ua)}>`);

	if (!isReportingApiV1(reportingData)) {
		/* Safari 18.3-, Firefox 148- */
		return new Response(undefined, {
			status: 204,
		});
	}

	const reportingDataCsp = filterCspViolation(reportingData);

	/* 自ドメイン以外のデータを弾く（実質的な CORS の代替処理） */
	if (!cors(reportingDataCsp, env('CSP_ALLOW_ORIGINS', 'string[]'))) {
		throw new HTTPException(403, { message: 'The violation’s url is not an allowed origin' });
	}

	/* DB に登録 */
	const dao = new ReportCspDao(`${env('ROOT')}/${env('SQLITE_DIR')}/${env('SQLITE_REPORT')}`);

	const dbInsertList: Readonly<Omit<DCsp, 'registered_at'>>[] = reportingDataCsp.map((data) => {
		const { body, user_agent: userAgent } = data;

		return {
			document_url: body.documentURL,
			referrer: body.referrer ?? undefined,
			blocked_url: body.blockedURL,
			effective_directive: body.effectiveDirective,
			original_policy: body.originalPolicy,
			source_file: body.sourceFile ?? undefined,
			sample: body.sample ?? undefined,
			disposition: body.disposition,
			status_code: body.statusCode,
			line_number: body.lineNumber ?? undefined,
			column_number: body.columnNumber ?? undefined,
			ua: userAgent,
		};
	});

	try {
		await dao.insert(dbInsertList);
	} catch (error) {
		if (error instanceof SqliteError) {
			if (error.code === 'SQLITE_BUSY') {
				logger.warn(error.message);
			} else {
				logger.error(error.message);
			}

			return context.json({ message: error.message }, 500);
		}

		throw error;
	}

	const noticeList = filterNotice(reportingDataCsp);
	if (noticeList.length > 0) {
		/* メール通知 */
		await new Mail(context).sendHtml(
			env('CSP_MAIL_TITLE'),
			getElement({
				reportings: noticeList,
			}),
		);
	}

	return new Response(undefined, {
		status: 204,
	});
});

export type { ReportingApiV1CSP };
export { isReportingApiV1, filterCspViolation, filterNotice, cors, cspApp };
