import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const nextBin = path.join(
  ROOT_DIR,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next"
);

const processes = [
  {
    name: "next",
    cmd: process.execPath,
    args: [nextBin, "dev", ...process.argv.slice(2)],
  },
  {
    name: "watch-frames",
    cmd: process.execPath,
    args: [path.join(__dirname, "watch-frames.mjs")],
  },
  {
    name: "setup-server",
    cmd: process.execPath,
    args: [path.join(__dirname, "setup-server.mjs")],
  },
];

const children = processes.map(({ name, cmd, args }) => {
  const child = spawn(cmd, args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env: process.env,
  });

  child.on("exit", (code) => {
    if (name === "next" && code !== null && code !== 0) {
      shutdown(code);
    }
  });

  return child;
});

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill("SIGTERM");
    }
  }
  process.exit(exitCode);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
