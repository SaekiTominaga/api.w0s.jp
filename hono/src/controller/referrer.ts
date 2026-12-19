import { inspect } from 'node:util';
import { env } from '@w0s/env-value-type';
import { Hono } from 'hono';
import type { Variables } from '../app.ts';
import ReportReferrerDao from '../db/Referrer.ts';
import Mail from '../util/Mail.ts';
import { json as jsonValidator } from '../validator/referrer.ts';
import { getElement } from '../views/mail/referrer.tsx';

/* ===== リファラーエラー ===== */
export const referrerApp = new Hono<{ Variables: Variables }>().post(jsonValidator, async (context) => {
	const { req } = context;
	const logger = context.get('logger');

	const responseBody = req.valid('json');
	const { documentURL, referrer } = responseBody;
	logger.debug(inspect(responseBody));

	const ua = req.header('User-Agent');

	const dao = new ReportReferrerDao(`${env('ROOT')}/${env('SQLITE_DIR')}/${env('SQLITE_REPORT')}`);

	const existSameData = await dao.same({
		document_url: documentURL,
		referrer: referrer,
	});

	if (!existSameData) {
		/* DB に登録 */
		await dao.insert({
			document_url: documentURL,
			referrer: referrer,
		});

		/* メール通知 */
		await new Mail(context).sendHtml(
			env('REFERRER_MAIL_TITLE'),
			getElement({
				documentURL: documentURL,
				referrer: referrer,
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
