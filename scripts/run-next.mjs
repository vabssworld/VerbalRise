import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";

const require = createRequire(import.meta.url);
const [, , subcommand = "dev", ...extraArgs] = process.argv;

function canLoadNativeSwc() {
  if (process.env.VERBALRISE_FORCE_WASM === "1") {
    return false;
  }
  try {
    const pkgPath = require.resolve("@next/swc-win32-x64-msvc");
    require(pkgPath);
    return true;
  } catch {
    return process.platform !== "win32";
  }
}

const useWasmFallback = !canLoadNativeSwc();
const nextBin = require.resolve("next/dist/bin/next");
const args = [nextBin, subcommand, ...extraArgs];

if ((subcommand === "dev" || subcommand === "build") && useWasmFallback && !extraArgs.includes("--webpack")) {
  args.push("--webpack");
}

const env = { ...process.env };
if (useWasmFallback && !env.NEXT_TEST_WASM_DIR) {
  env.NEXT_TEST_WASM_DIR = path.resolve(process.cwd(), "node_modules/@next/swc-wasm-nodejs");
}

const child = spawn(process.execPath, args, {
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
