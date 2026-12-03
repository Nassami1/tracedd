import { mkdirSync, writeFileSync } from "fs";
import { loadLocalEnv } from "../lib/env";
import { runCheck } from "../lib/check";

loadLocalEnv();
mkdirSync("lib/fixtures", { recursive: true });

const demos = [
  ["bonk", "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"],
  ["wojak", "8J69rbLTzWWgUJziFY8jeu5tDwEPBwUz4pKBMr5rpump"],
];

async function main() {
  for (const [name, mint] of demos) {
    const result = await runCheck(mint);
    writeFileSync(`lib/fixtures/${name}.json`, JSON.stringify(result));
    console.log(name, result.symbol, result.decision, result.tools.map((tool) => `${tool.name}:${tool.ok}`).join(" "));
  }
}

main();
