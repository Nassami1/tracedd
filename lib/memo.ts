import { clip, fmtInt, fmtPlainPct, fmtPct, fmtUsd } from "./format";
import {
  authorityOn,
  candlesFrom,
  changeFromCandles,
  holderIsPool,
  holdersFrom,
  honeypotFlag,
  includesToken,
  insightsFrom,
  median,
  num,
  asObj,
  isSolanaAddress,
  peersFrom,
  poolsFrom,
  tradePressure,
  type Peer,
} from "./parse";
import { confidenceFrom, decide, isStale, LIQUIDITY_FLOOR_USD, MOVE_PCT, riskFrom, stripUncited, TOP10_FLOOR_PCT } from "./rules";
import type { ActionJson, CheckResult, Cite, CompareResult, Fact, Line, Section, SnapCite, ToolEvent, ToolResult } from "./types";

const NA = "data unavailable";

type Bag = Cite[];

function addCite(bag: Bag, tool: ToolResult, label: string, display: string, snippet: unknown): string | null {
  if (tool.data == null) return null;
  const id = `c${bag.length + 1}`;
  bag.push({
    id,
    label,
    display,
    endpoint: tool.meta.endpoint,
    fetchedAt: tool.meta.fetchedAt,
    latencyMs: tool.meta.latencyMs,
    snippet: clip(snippet),
  });
  return id;
}

function line(text: string, cites: (string | null | undefined)[]): Line {
  return { text, cites: cites.filter((id): id is string => !!id) };
}

function fact(key: string, label: string, display: string, cite: string | null): Fact {
  return { key, label, display, cite };
}

function tokenAttrs(tool: ToolResult) {
  return asObj(asObj(asObj(tool.data).data).attributes);
}

function daysSince(iso: string): number | null {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return Math.floor((Date.now() - t) / 86_400_000);
}

function pressureWord(buy: number, sell: number): string {
  if (sell > buy * 1.2) return "sell-heavy";
  if (buy > sell * 1.2) return "buy-heavy";
  return "balanced";
}

export function buildMemo(input: {
  query: string;
  mint: string;
  forceMove: boolean;
  info: ToolResult;
  token: ToolResult;
  pools: ToolResult;
  holders: ToolResult;
  ohlcv: ToolResult;
  trades: ToolResult;
  trending: ToolResult;
  peers: ToolResult;
  insights: ToolResult | null;
  tools: ToolEvent[];
}): CheckResult {
  const sources: Bag = [];
  const infoA = tokenAttrs(input.info);
  const dataA = tokenAttrs(input.token);
  const pools = input.pools.data ? poolsFrom(input.pools.data) : [];
  const top = [...pools].sort((a, b) => (b.reserve ?? -1) - (a.reserve ?? -1))[0] || null;
  const holder = input.holders.data ? holdersFrom(input.holders.data) : { updated: null, list: [] };
  const candles = input.ohlcv.data ? candlesFrom(input.ohlcv.data) : [];
  const week = changeFromCandles(candles);
  const pressure = input.trades.data ? tradePressure(input.trades.data) : null;

  const name = String(infoA.name || dataA.name || "");
  const symbol = String(infoA.symbol || dataA.symbol || "");
  const image = (infoA.image_url || dataA.image_url || null) as string | null;
  const categories = Array.isArray(infoA.categories) ? infoA.categories.map(String) : [];

  const price = num(dataA.price_usd) ?? top?.tokenPrice ?? null;
  const priceTool = num(dataA.price_usd) != null ? input.token : input.pools;
  const liquidity = num(dataA.total_reserve_in_usd) ?? (pools.some((p) => p.reserve != null) ? pools.reduce((s, p) => s + (p.reserve ?? 0), 0) : null);
  const liqTool = num(dataA.total_reserve_in_usd) != null ? input.token : input.pools;
  const volume = num(asObj(dataA.volume_usd).h24) ?? top?.volume24h ?? null;
  const volTool = num(asObj(dataA.volume_usd).h24) != null ? input.token : input.pools;
  const mcap = num(dataA.market_cap_usd) ?? top?.mcap ?? null;
  const mcapTool = num(dataA.market_cap_usd) != null ? input.token : input.pools;
  const fdv = num(dataA.fdv_usd) ?? top?.fdv ?? null;
  const fdvTool = num(dataA.fdv_usd) != null ? input.token : input.pools;
  const change24 = top?.change24h ?? null;
  const dist = asObj(asObj(infoA.holders).distribution_percentage);
  const top10 = num(dist.top_10);
  const holderCount = num(asObj(infoA.holders).count);
  const gt = num(infoA.gt_score);
  const mintOn = authorityOn(infoA.mint_authority);
  const freezeOn = authorityOn(infoA.freeze_authority);
  const honey = honeypotFlag(infoA.is_honeypot);

  const hasCore = input.info.data != null || input.token.data != null;
  let decision: CheckResult["decision"];
  let reasons: string[];
  if (!hasCore) {
    decision = "INSUFFICIENT DATA";
    reasons = ["insufficient_data"];
  } else {
    const ruled = decide({
      honeypot: honey,
      mintActive: mintOn,
      freezeActive: freezeOn,
      lowLiq: liquidity == null ? null : liquidity < LIQUIDITY_FLOOR_USD,
      top10High: top10 == null ? null : top10 > TOP10_FLOOR_PCT,
    });
    decision = ruled.decision;
    reasons = ruled.reasons;
  }
  const risk = { level: riskFrom(decision, reasons) };

  const security: Line[] = [];
  const liquidityLines: Line[] = [];
  const holderLines: Line[] = [];
  const priceLines: Line[] = [];
  const peerLines: Line[] = [];
  const facts: Fact[] = [];

  facts.push(fact("decision", "Decision", decision, null));

  if (gt == null) {
    security.push(line("GeckoTerminal score unavailable.", []));
    facts.push(fact("gt", "GT score", NA, null));
  } else {
    const display = gt.toFixed(1);
    const id = addCite(sources, input.info, "GT score", display, { gt_score: infoA.gt_score, gt_score_details: infoA.gt_score_details });
    security.push(line(`GeckoTerminal score is ${display}.`, [id]));
    facts.push(fact("gt", "GT score", display, id));
  }
  const mintDisplay = mintOn == null ? NA : mintOn ? "active" : "revoked";
  const mintId = input.info.data ? addCite(sources, input.info, "Mint authority", mintDisplay, { mint_authority: infoA.mint_authority }) : null;
  security.push(line(mintOn == null ? "Mint authority unavailable." : `Mint authority is ${mintDisplay}.`, [mintId]));
  facts.push(fact("mint", "Mint authority", mintDisplay, mintId));
  const freezeDisplay = freezeOn == null ? NA : freezeOn ? "active" : "revoked";
  const freezeId = input.info.data ? addCite(sources, input.info, "Freeze authority", freezeDisplay, { freeze_authority: infoA.freeze_authority }) : null;
  security.push(line(freezeOn == null ? "Freeze authority unavailable." : `Freeze authority is ${freezeDisplay}.`, [freezeId]));
  facts.push(fact("freeze", "Freeze authority", freezeDisplay, freezeId));
  const honeyDisplay = honey == null ? (input.info.data ? "unknown" : NA) : honey ? "yes" : "no";
  const honeyId = input.info.data ? addCite(sources, input.info, "Honeypot", honeyDisplay, { is_honeypot: infoA.is_honeypot }) : null;
  security.push(line(input.info.data ? `Honeypot flag is ${honeyDisplay}.` : "Honeypot flag unavailable.", [honeyId]));
  facts.push(fact("honeypot", "Honeypot", honeyDisplay, honeyId));

  if (liquidity == null) {
    liquidityLines.push(line("Insufficient liquidity data.", []));
    facts.push(fact("liquidity", "Liquidity", NA, null));
  } else {
    const display = fmtUsd(liquidity);
    const id = addCite(sources, liqTool, "Liquidity", display, liqTool === input.token ? { total_reserve_in_usd: dataA.total_reserve_in_usd } : pools.map((p) => ({ name: p.name, reserve_in_usd: p.reserve })));
    liquidityLines.push(line(`Aggregated liquidity is ${display}.`, [id]));
    facts.push(fact("liquidity", "Liquidity", display, id));
  }
  if (!top) {
    liquidityLines.push(line("No pool list returned.", []));
    facts.push(fact("pool", "Deepest pool", NA, null), fact("poolAge", "Pool created", NA, null));
  } else {
    const liq = top.reserve == null ? NA : fmtUsd(top.reserve);
    const id = addCite(sources, input.pools, "Deepest pool", `${top.name} ${liq}`, { name: top.name, dex: top.dex, reserve_in_usd: top.reserve, pool_created_at: top.created });
    liquidityLines.push(line(`Deepest pool is ${top.name} on ${top.dex}${top.reserve == null ? "." : `, with ${liq} in the pool.`}`, [id]));
    facts.push(fact("pool", "Deepest pool", top.reserve == null ? top.name : `${top.name} · ${liq}`, id));
    if (top.created) {
      const age = daysSince(top.created);
      const createdId = addCite(sources, input.pools, "Pool created", top.created, { pool_created_at: top.created, name: top.name });
      liquidityLines.push(line(age == null ? `That pool was created at ${top.created}.` : `That pool was created at ${top.created} (${fmtInt(age)} days ago).`, [createdId]));
      facts.push(fact("poolAge", "Pool created", age == null ? top.created : `${fmtInt(age)} days ago`, createdId));
    } else {
      facts.push(fact("poolAge", "Pool created", NA, null));
    }
    if (top.volume24h != null) {
      const display = fmtUsd(top.volume24h);
      const id = addCite(sources, input.pools, "Pool volume", display, { name: top.name, volume_usd_h24: top.volume24h });
      liquidityLines.push(line(`That pool traded ${display} in the last 24 hours.`, [id]));
    }
  }

  if (holderCount == null) {
    holderLines.push(line("Holder count unavailable.", []));
    facts.push(fact("holders", "Holders", NA, null));
  } else {
    const display = fmtInt(holderCount);
    const id = addCite(sources, input.info, "Holders", display, { holders: infoA.holders });
    holderLines.push(line(`Holder count is ${display}.`, [id]));
    facts.push(fact("holders", "Holders", display, id));
  }
  if (top10 == null) {
    holderLines.push(line("Top holder concentration unavailable.", []));
    facts.push(fact("top10", "Top 10", NA, null));
  } else {
    const display = fmtPlainPct(top10);
    const id = addCite(sources, input.info, "Top 10", display, { distribution_percentage: dist });
    holderLines.push(line(`Top 10 wallets hold ${display} of supply.`, [id]));
    facts.push(fact("top10", "Top 10", display, id));
  }
  if (holder.list.length && pools.length) {
    const addrs = new Set(pools.map((p) => p.address));
    let poolPct = 0;
    let otherPct = 0;
    let saw = false;
    let matched = false;
    for (const row of holder.list.slice(0, 10)) {
      if (row.percentage == null) continue;
      saw = true;
      if (holderIsPool(row, addrs)) {
        matched = true;
        poolPct += row.percentage;
      } else otherPct += row.percentage;
    }
    if (saw && matched) {
      const display = `${fmtPlainPct(poolPct)} pool-linked`;
      const id = addCite(sources, input.holders, "Pool vs wallets", display, { last_updated_at: holder.updated, holders: holder.list.slice(0, 10) });
      const poolId = addCite(sources, input.pools, "Pool addresses", String(pools.length), pools.map((p) => p.address));
      holderLines.push(line(`Of the returned top holders, pool-linked addresses are ${fmtPlainPct(poolPct)} and other addresses are ${fmtPlainPct(otherPct)}.`, [id, poolId]));
      facts.push(fact("poolSplit", "Pool vs other", `${fmtPlainPct(poolPct)} / ${fmtPlainPct(otherPct)}`, id));
    } else {
      holderLines.push(line("No returned top holder matched a pool address or pool label.", []));
      facts.push(fact("poolSplit", "Pool vs other", NA, null));
    }
  } else {
    holderLines.push(line("Pool versus wallet split unavailable.", []));
    facts.push(fact("poolSplit", "Pool vs other", NA, null));
  }
  if (holder.updated) {
    const id = addCite(sources, input.holders, "Holders updated", holder.updated, { last_updated_at: holder.updated });
    holderLines.push(line(`Holder figures are in beta and were last updated ${holder.updated}.`, [id]));
  }
  const dev = num(infoA.developer_holding_percentage);
  if (dev != null) {
    const display = fmtPlainPct(dev);
    const id = addCite(sources, input.info, "Developer holding", display, { developer_holding_percentage: infoA.developer_holding_percentage });
    holderLines.push(line(`Developer holding is ${display}.`, [id]));
  }

  if (price == null) {
    priceLines.push(line("Price data unavailable.", []));
    facts.push(fact("price", "Price", NA, null));
  } else {
    const display = fmtUsd(price);
    const id = addCite(sources, priceTool, "Price", display, priceTool === input.token ? { price_usd: dataA.price_usd } : { token_price_usd: top?.tokenPrice, name: top?.name });
    priceLines.push(line(`Price is ${display}.`, [id]));
    facts.push(fact("price", "Price", display, id));
  }
  if (change24 == null) {
    priceLines.push(line("Daily change unavailable.", []));
    facts.push(fact("change24h", "24h change", NA, null));
  } else {
    const display = fmtPct(change24);
    const id = addCite(sources, input.pools, "24h change", display, { name: top?.name, h24: top?.change24h });
    priceLines.push(line(`Price is ${display} over the last day on the deepest pool.`, [id]));
    facts.push(fact("change24h", "24h change", display, id));
  }
  if (!week) {
    priceLines.push(line("Weekly change unavailable.", []));
    facts.push(fact("change7d", "7d change", NA, null));
  } else {
    const display = fmtPct(week.pct);
    const id = addCite(sources, input.ohlcv, "7d change", display, { from: week.from, to: week.to, candles: week.candles });
    priceLines.push(line(`Close moved from ${fmtUsd(week.from)} to ${fmtUsd(week.to)} across the returned daily candles (${display}).`, [id]));
    facts.push(fact("change7d", "7d change", display, id));
  }
  if (volume == null) {
    priceLines.push(line("Daily volume unavailable.", []));
    facts.push(fact("volume", "Volume 24h", NA, null));
  } else {
    const display = fmtUsd(volume);
    const id = addCite(sources, volTool, "Volume", display, volTool === input.token ? { volume_usd: dataA.volume_usd } : { volume_usd_h24: top?.volume24h });
    priceLines.push(line(`Volume over the last day is ${display}.`, [id]));
    facts.push(fact("volume", "Volume 24h", display, id));
  }
  const capDisplay = mcap == null ? NA : fmtUsd(mcap);
  const fdvDisplay = fdv == null ? NA : fmtUsd(fdv);
  const capId = mcap == null ? null : addCite(sources, mcapTool, "Market cap", capDisplay, { market_cap_usd: dataA.market_cap_usd ?? top?.mcap });
  const fdvId = fdv == null ? null : addCite(sources, fdvTool, "FDV", fdvDisplay, { fdv_usd: dataA.fdv_usd ?? top?.fdv });
  priceLines.push(line(mcap == null && fdv == null ? "Market cap and FDV unavailable." : `Market cap is ${capDisplay}. FDV is ${fdvDisplay}.`, [capId, fdvId]));
  facts.push(fact("mcap", "Market cap", capDisplay, capId), fact("fdv", "FDV", fdvDisplay, fdvId));
  if (pressure) {
    const display = `${fmtInt(pressure.sells)} sells`;
    const id = addCite(sources, input.trades, "Trades", display, { buys: pressure.buys, sells: pressure.sells, buyVol: pressure.buyVol, sellVol: pressure.sellVol });
    const bias = pressureWord(pressure.buyVol, pressure.sellVol);
    priceLines.push(line(`Returned recent trades look ${bias}: ${fmtInt(pressure.sells)} sells (${fmtUsd(pressure.sellVol)}) and ${fmtInt(pressure.buys)} buys (${fmtUsd(pressure.buyVol)}).`, [id]));
  } else if (top?.buys != null && top.sells != null) {
    const id = addCite(sources, input.pools, "Pool trades", `${top.buys}/${top.sells}`, { name: top.name, buys: top.buys, sells: top.sells });
    priceLines.push(line(`Deepest pool 24 hour transactions: ${fmtInt(top.buys)} buys and ${fmtInt(top.sells)} sells (${pressureWord(top.buys, top.sells)}).`, [id]));
  } else {
    priceLines.push(line("Recent trade mix unavailable.", []));
  }

  let peerRows: { peer: Peer; tool: ToolResult }[] = input.peers.data ? peersFrom(input.peers.data, input.mint).map((peer) => ({ peer, tool: input.peers })) : [];
  if (peerRows.length < 2 && input.trending.data) {
    for (const peer of peersFrom(input.trending.data, input.mint)) {
      if (peerRows.length >= 3) break;
      if (!peerRows.some((row) => row.peer.address === peer.address)) peerRows.push({ peer, tool: input.trending });
    }
  }
  if (!peerRows.length) {
    peerLines.push(line(categories.length ? "No comparable pools returned for this category." : "No peer pools returned.", []));
    facts.push(fact("peers", "Peers", NA, null));
  } else {
    const bits: string[] = [];
    const ids: (string | null)[] = [];
    for (const row of peerRows) {
      const bitsOne = [
        row.peer.symbol,
        row.peer.mcap == null ? null : `mcap ${fmtUsd(row.peer.mcap)}`,
        row.peer.liq == null ? null : `liq ${fmtUsd(row.peer.liq)}`,
        row.peer.change24h == null ? null : fmtPct(row.peer.change24h),
      ].filter(Boolean).join(" · ");
      const id = addCite(sources, row.tool, row.peer.symbol, bitsOne, row.peer);
      bits.push(bitsOne);
      ids.push(id);
      peerLines.push(line(bitsOne + ".", [id]));
    }
    facts.push(fact("peers", "Peers", bits.join("; "), ids.find(Boolean) || null));
  }

  const moveBullets: Line[] = [];
  const moved = change24 != null && Math.abs(change24) > MOVE_PCT;
  if (moved || input.forceMove) {
    if (change24 == null) moveBullets.push(line("Daily change unavailable, so the move size is unknown.", []));
    else if (!moved) moveBullets.push(line("The daily move is inside the quiet band. Context below is still from CoinGecko.", []));
    if (candles.length) {
      const asc = [...candles].sort((a, b) => a.t - b.t);
      const last = asc[asc.length - 1];
      const id = addCite(sources, input.ohlcv, "Latest candle", fmtUsd(last.c), { t: last.t, o: last.o, h: last.h, l: last.l, c: last.c, v: last.v });
      moveBullets.push(line(`Latest daily candle closed at ${fmtUsd(last.c)} after ranging ${fmtUsd(last.l)} to ${fmtUsd(last.h)}.`, [id]));
      const prev = asc.slice(0, -1).map((c) => c.v);
      const mid = median(prev);
      if (mid != null && mid > 0 && last.v > mid * 3) {
        const volId = addCite(sources, input.ohlcv, "Volume spike", fmtUsd(last.v), { latest: last.v, median: mid });
        moveBullets.push(line(`Latest daily volume ${fmtUsd(last.v)} is more than three times the median of the earlier returned candles (${fmtUsd(mid)}).`, [volId]));
      }
    }
    if (pressure) {
      const id = addCite(sources, input.trades, "Trade mix", pressureWord(pressure.buyVol, pressure.sellVol), pressure);
      moveBullets.push(line(`Trade flow in the returned page is ${pressureWord(pressure.buyVol, pressure.sellVol)}.`, [id]));
    }
    const fresh = pools.find((p) => p.created && (daysSince(p.created) ?? 99) < 2);
    if (fresh?.created) {
      const id = addCite(sources, input.pools, "New pool", fresh.created, { name: fresh.name, pool_created_at: fresh.created });
      moveBullets.push(line(`A pool was created recently: ${fresh.name} at ${fresh.created}.`, [id]));
    }
    if (input.trending.data) {
      const listed = includesToken(input.trending.data, input.mint);
      const id = addCite(sources, input.trending, "Trending", listed ? "listed" : "not listed", { listed });
      moveBullets.push(line(listed ? "This token is on the first page of Solana trending pools." : "This token is not on the first page of Solana trending pools.", [id]));
    }
    const insight = input.insights?.data ? insightsFrom(input.insights.data)[0] : undefined;
    if (insight) {
      const blurb = insight.description.replace(/\s+/g, " ").slice(0, 240);
      const id = addCite(sources, input.insights as ToolResult, "Insight", insight.title, insight);
      moveBullets.push(line(`${insight.title}. ${blurb}`, [id]));
    }
  }

  const known = new Set(sources.map((s) => s.id));
  const candleAsOf = candles.length ? new Date(Math.max(...candles.map((candle) => candle.t)) * 1000).toISOString() : null;
  const confidence = confidenceFrom([
    { field: "Mint authority", present: mintOn != null },
    { field: "Freeze authority", present: freezeOn != null },
    { field: "Honeypot flag", present: honey != null },
    { field: "Top 10 holders", present: top10 != null, stale: holder.updated ? isStale(holder.updated) : false },
    { field: "Liquidity", present: liquidity != null },
    { field: "Price", present: price != null },
    { field: "Pools", present: pools.length > 0 },
    { field: "Daily candles", present: candles.length > 0, stale: candleAsOf ? isStale(candleAsOf) : false },
  ]);
  facts.push(fact("risk", "Risk", risk.level, null));
  facts.push(fact("confidence", "Confidence", confidence.level, null));
  const citeOf = (tool: ToolResult): SnapCite | undefined =>
    tool.data == null ? undefined : { endpoint: tool.meta.endpoint, fetchedAt: tool.meta.fetchedAt };
  const sections: Section[] = [
    { id: "security", title: "Security", lines: stripUncited(security, known) },
    { id: "liquidity", title: "Liquidity", lines: stripUncited(liquidityLines, known) },
    { id: "holders", title: "Holders", lines: stripUncited(holderLines, known) },
    { id: "price", title: "Price action", lines: stripUncited(priceLines, known) },
    { id: "peers", title: "Peers", lines: stripUncited(peerLines, known) },
  ];
  const spark = [...candles].sort((a, b) => a.t - b.t).map((c) => c.c);
  const sparkCite = spark.length ? addCite(sources, input.ohlcv, "OHLCV", `${spark.length} closes`, candles) : null;
  known.add(sparkCite || "");

  const metrics = { price_usd: price, liquidity_usd: liquidity, top10_pct: top10, volume24h_usd: volume, change24h_pct: change24 };
  const thin = [price, liquidity, top10].filter((v) => v == null).length >= 2;
  const action: ActionJson = {
    mint: input.mint,
    decision,
    reasons,
    metrics,
    sources: sources.map((s) => ({ label: s.label, endpoint: s.endpoint, fetched_at: s.fetchedAt })),
    quote_check: null,
    risk: risk.level,
    confidence: confidence.level,
  };

  return {
    query: input.query,
    mint: input.mint,
    name: name || input.mint,
    symbol: symbol || input.mint.slice(0, 4),
    image,
    decision,
    reasons,
    risk,
    confidence,
    snapshot: {
      mint: input.mint,
      symbol: symbol || input.mint.slice(0, 4),
      at: new Date().toISOString(),
      liquidity_usd: liquidity,
      top10_pct: top10,
      mintActive: mintOn,
      freezeActive: freezeOn,
      pools: pools.filter((pool) => pool.address).map((pool) => ({ address: pool.address, volume24h: pool.volume24h })),
      sellShare: pressure && pressure.buys + pressure.sells > 0 ? pressure.sells / (pressure.buys + pressure.sells) : null,
      cites: {
        liquidity: citeOf(liqTool),
        top10: citeOf(input.info),
        mint: citeOf(input.info),
        freeze: citeOf(input.info),
        pools: citeOf(input.pools),
        trades: citeOf(input.trades),
      },
    },
    thin,
    metrics,
    facts,
    sections,
    move: { triggered: moved || input.forceMove, bullets: stripUncited(moveBullets, known) },
    spark,
    sparkCite,
    sources,
    tools: input.tools,
    jupiter: `https://jup.ag/swap/SOL-${input.mint}`,
    addresses: [
      { label: "Mint", address: input.mint, kind: "token" as const },
      ...pools.slice(0, 3).filter((pool) => isSolanaAddress(pool.address)).map((pool) => ({ label: pool.name, address: pool.address, kind: "account" as const })),
      ...holder.list.slice(0, 5).filter((row) => isSolanaAddress(row.address)).map((row) => ({ label: row.label || "Holder", address: row.address, kind: "account" as const })),
    ],
    action,
  };
}

function prefixResult(result: CheckResult, prefix: string): CheckResult {
  const map = new Map(result.sources.map((s) => [s.id, prefix + s.id]));
  const fix = (item: Line): Line => ({ ...item, cites: item.cites.map((id) => map.get(id) || id) });
  return {
    ...result,
    sparkCite: result.sparkCite ? map.get(result.sparkCite) || result.sparkCite : null,
    sources: result.sources.map((s) => ({ ...s, id: map.get(s.id) || s.id })),
    sections: result.sections.map((s) => ({ ...s, lines: s.lines.map(fix) })),
    facts: result.facts.map((f) => ({ ...f, cite: f.cite ? map.get(f.cite) || f.cite : null })),
    move: { ...result.move, bullets: result.move.bullets.map(fix) },
  };
}

export function buildCompare(left: CheckResult, right: CheckResult): CompareResult {
  const a = prefixResult(left, "a");
  const b = prefixResult(right, "b");
  const rows = a.facts.map((factA) => ({
    label: factA.label,
    a: factA,
    b: b.facts.find((factB) => factB.key === factA.key) || { key: factA.key, label: factA.label, display: NA, cite: null },
  }));
  const liqA = a.facts.find((f) => f.key === "liquidity");
  const liqB = b.facts.find((f) => f.key === "liquidity");
  const topA = a.facts.find((f) => f.key === "top10");
  const topB = b.facts.find((f) => f.key === "top10");
  const verdict = line(
    `${a.symbol} is ${a.decision}. ${b.symbol} is ${b.decision}. Liquidity is ${liqA?.display ?? NA} versus ${liqB?.display ?? NA}. Top 10 holders are ${topA?.display ?? NA} versus ${topB?.display ?? NA}.`,
    [liqA?.cite, liqB?.cite, topA?.cite, topB?.cite],
  );
  const sources = [...a.sources, ...b.sources];
  const known = new Set(sources.map((s) => s.id));
  return { a, b, rows, verdict: stripUncited([verdict], known)[0] || line("Comparison unavailable.", []), sources };
}

export function telegramText(result: CheckResult, base: string): string {
  const risk = result.sections.slice(0, 3).map((section) => section.lines[0]?.text).filter(Boolean);
  return [
    `${process.env.BRAND_NAME || "TraceDD"} ${result.symbol}`,
    `Decision: ${result.decision}`,
    result.risk ? `Risk: ${result.risk.level}` : "",
    result.confidence ? `Confidence: ${result.confidence.level} (${result.confidence.pct}%). ${result.confidence.note}` : "",
    ...risk.map((text) => `• ${text}`),
    result.thin ? "Thin data: treat this as incomplete." : "",
    `Price ${result.facts.find((fact) => fact.key === "price")?.display || "data unavailable"}`,
    `Liquidity ${result.facts.find((fact) => fact.key === "liquidity")?.display || "data unavailable"}`,
    `Top 10 ${result.facts.find((fact) => fact.key === "top10")?.display || "data unavailable"}`,
    `Memo: ${base}/app?q=${encodeURIComponent(result.mint)}`,
    "Powered by CoinGecko API",
    "Informational only. Not financial advice.",
  ].filter(Boolean).join("\n").slice(0, 3900);
}
