import { Hono } from 'hono';
import { env } from '@w0s/env-value-type';
import type { Variables } from '../app.ts';
import Mail from '../util/Mail.ts';
import { json as jsonValidator } from '../validator/domEvent.ts';
import { getElement } from '../views/mail/domEvent.tsx';

/* ===== DOM イベント検知 ===== */

export const domEventApp = new Hono<{ Variables: Variables }>().post(jsonValidator, async (context) => {
	const { req } = context;

	const { documentURL, eventType } = req.valid('json');

	const ua = req.header('User-Agent');

	/* メール通知 */
	await new Mail(context).sendHtml(
		env('DOMEVENT_MAIL_TITLE'),
		getElement({
			documentURL: documentURL,
			eventType: eventType,
			ua: ua,
		}),
	);

	return new Response(undefined, {
		status: 204,
	});
});
