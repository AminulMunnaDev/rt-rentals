import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const nextBin = require.resolve("next/dist/bin/next");

const env = { ...process.env };
const finalArgs = [...args];

// On Windows machines where Application Control blocks native .node SWC addons,
// fall back cleanly to @next/swc-wasm-nodejs + webpack if installed.
if (process.platform === "win32" && !env.NEXT_TEST_WASM_DIR) {
  try {
    const wasmPkg = require.resolve("@next/swc-wasm-nodejs/package.json");
    env.NEXT_TEST_WASM_DIR = path.dirname(wasmPkg);
    if (
      (args[0] === "dev" || args[0] === "build") &&
      !args.includes("--webpack") &&
      !args.includes("--turbopack")
    ) {
      finalArgs.push("--webpack");
    }
  } catch {
    // Native SWC will be used when @next/swc-wasm-nodejs is not installed
  }
}

const child = spawn(process.execPath, [nextBin, ...finalArgs], {
  stdio: "inherit",
  env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
