# Telegram bot

Set `TELEGRAM_BOT_TOKEN` in `.env.local`. Set `TELEGRAM_BOT_USERNAME` without the @ so the landing page can link to `https://t.me/<username>`.

```bash
npm run bot
```

The bot polls Telegram. It uses the same `runCheck` function as `POST /api/check`.

- `/start` explains the bot and gives an example.
- `/check <mint or ticker>` returns the decision, three risk lines, price, liquidity, top-10 share, and a link to `/app`.

Messages are plain text, under Telegram's length limit. The bot does not print the token.
