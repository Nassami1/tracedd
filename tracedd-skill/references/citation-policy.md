# Citations

A memo line that contains a digit and has no citation is dropped before render.

A citation stores the endpoint, fetch time, latency, and a clipped JSON snippet. The chip in the UI opens that snippet. It does not call CoinGecko again.

Wallet balances are not CoinGecko data. Native SOL, SPL, and Token-2022 each get their own RPC citation. Prices and the decision on a holding cite CoinGecko.

A model comment must be a JSON list of `{ "text", "fact" }`. The fact key has to exist on the memo. Every number in the sentence has to appear in that fact's label or display. Other sentences are dropped.

Jupiter quote figures cite the Jupiter lite URL and the raw response. TraceDD does not submit the swap.
