import { readFileSync } from "fs";

export function loadLocalEnv() {
  try {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match && process.env[match[1].trim()] == null) process.env[match[1].trim()] = match[2].trim();
    }
  } catch {
    /* Next loads this file itself. Scripts call loadLocalEnv. */
  }
}
