# Decision

`decide()` in `lib/rules.ts`.

| Result | When |
| --- | --- |
| FAIL | Honeypot is yes, or mint authority is on and liquidity is under $10,000 and top 10 hold over 50%. |
| INSUFFICIENT DATA | Mint authority, freeze authority, honeypot, or top-10 share is null, and the row is not already FAIL. |
| CAUTION | One or two of mint-on, thin liquidity, concentrated top 10, or freeze authority is on, and the essential fields are known. |
| PASS | Those essential fields are known and none of the rules fire. |

Null means the API omitted the field or returned `unknown`. It is not treated as revoked or as not-a-honeypot.

Risk:

- FAIL → Critical
- PASS → Low
- INSUFFICIENT DATA or CAUTION with two or more known flags → High
- otherwise Medium

INSUFFICIENT DATA is never Low.
