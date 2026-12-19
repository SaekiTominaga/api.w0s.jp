import { env } from '@w0s/env-value-type';
import { Hono } from 'hono';
import type { Variables } from '../app.ts';
import ReportJsDao from '../db/JS.ts';
import Mail from '../util/Mail.ts';
import { json as jsonValidator } from '../validator/js.ts';
import { getElement } from '../views/mail/js.tsx';

/* ===== JavaScript エラー ===== */

export const jsApp = new Hono<{ Variables: Variables }>().post(jsonValidator, async (context) => {
	const { req } = context;
	const logger = context.get('logger');

	const { documentURL, message, jsURL, lineNumber, columnNumber } = req.valid('json');

	const ua = req.header('User-Agent');

	const dao = new ReportJsDao(`${env('ROOT')}/${env('SQLITE_DIR')}/${env('SQLITE_REPORT')}`);

	const existSameData = await dao.same({
		document_url: documentURL,
		message: message,
		js_url: jsURL,
		line_number: lineNumber,
		column_number: columnNumber,
		ua: ua,
	});

	if (!existSameData) {
		/* DB に登録 */
		await dao.insert({
			document_url: documentURL,
			message: message,
			js_url: jsURL,
			line_number: lineNumber,
			column_number: columnNumber,
			ua: ua,
		});

		/* メール通知 */
		await new Mail(context).sendHtml(
			env('JS_MAIL_TITLE'),
			getElement({
				documentURL: documentURL,
				message: message,
				jsURL: jsURL,
				lineNumber: lineNumber,
				columnNumber: columnNumber,
				ua: ua,
			}),
		);
	} else {
		logger.info('重複データにつき DB 登録スルー');
	}

	return new Response(undefined, {
		status: 204,
	});
});
