# Telegram bot

The default setup runs inside the Vercel deployment. No separate server is needed.

Set `TELEGRAM_BOT_TOKEN` in the Vercel environment variables. The webhook route is `POST /api/telegram/webhook`. It uses the same `runCheck` function as `POST /api/check`.

- `/start` explains the bot and gives an example.
- `/check <mint or ticker>` returns the decision, three risk lines, price, liquidity, top-10 share, and a link to `/app`.

Messages are plain text, under Telegram's length limit. The bot does not print the token.

The landing page links to `https://t.me/<username>`. The default username is `TraceDDRadarBot`. Set `TELEGRAM_BOT_USERNAME` without the @ to change it.

## Connect Telegram to Vercel

After the Vercel deploy, register the webhook with Telegram. Replace `<BOT_TOKEN>`, `<APP_URL>`, and `<SECRET>`:

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<APP_URL>/api/telegram/webhook&secret_token=<SECRET>"
```

The secret is optional but recommended. When set, it must match `TELEGRAM_WEBHOOK_SECRET` in Vercel.

## Local development

```bash
npm run bot
```

The bot polls Telegram when `TELEGRAM_BOT_TOKEN` is set. Stop the webhook first with `deleteWebhook`, and do not run polling and the webhook at the same time.
