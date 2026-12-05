# Token example

Request:

```json
{ "q": "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" }
```

Read `decision`, `risk.level`, and `confidence.fields`. A honeypot value of `unknown` makes the decision `INSUFFICIENT DATA` even when mint and freeze are revoked. Say "honeypot is unknown" rather than "honeypot is no".

Price, liquidity, and top 10 are in `facts`. Use the `display` string. Do not reformat a missing fact as zero.
