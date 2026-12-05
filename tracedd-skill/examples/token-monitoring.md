# Watch example

Save and check:

```json
{
  "id": "browser-id",
  "chatId": "123456",
  "items": [{
    "query": "BONK",
    "rules": {
      "liquidityDrop": true,
      "liquidityDropPct": 30,
      "top10": true,
      "top10Pct": 40,
      "mintEnabled": true,
      "freezeEnabled": true,
      "newPool": true,
      "sellPressure": true
    },
    "snapshot": null
  }]
}
```

The response snapshot is stored. The next call alerts only when a rule crosses a real previous value. A null liquidity does not count as a 100% drop.

Daily cron uses the same rules with a 24 token budget across every saved list.
