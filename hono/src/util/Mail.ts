import { env } from '@w0s/env-value-type';
import type { Context } from 'hono';
import type { JSX } from 'hono/jsx/jsx-runtime';
import { type Transporter, createTransport } from 'nodemailer';

export default class Mail {
	readonly #context: Context;

	readonly #transport: Transporter;

	constructor(context: Context) {
		this.#context = context;

		this.#transport = createTransport({
			port: env('MAIL_PORT', 'number'),
			host: env('MAIL_SMTP'),
			auth: {
				user: env('MAIL_USER'),
				pass: env('MAIL_PASSWORD'),
			},
		});
	}

	/**
	 * HTML メールを送信
	 *
	 * @param subject - メールタイトル
	 * @param element - メール本文の 要素
	 */
	async sendHtml(subject: string, element: JSX.Element): Promise<void> {
		const html = `<!DOCTYPE html>${await (await this.#context.html(element)).text()}`;

		await this.#transport.sendMail({
			from: env('MAIL_FROM'),
			to: env('NOTICE_MAIL_TO'),
			subject: subject,
			html: html,
		});
	}
}
