import fs from "node:fs";
import path from "node:path";
import {
  VIDEO_DIR,
  ROOT_DIR,
  isVideoFile,
  resolveProjectPrefix,
  extractFramesFromVideo,
  findLatestVideo,
} from "./extract-frames.mjs";

const DEBOUNCE_MS = 400;
const STABILITY_INTERVAL_MS = 400;
const STABILITY_MAX_WAIT_MS = 30000;

const pendingTimers = new Map();
const processedSignatures = new Map();
const queue = [];
let isProcessing = false;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForFileReady(filePath) {
  const deadline = Date.now() + STABILITY_MAX_WAIT_MS;
  let previousSize = -1;

  while (Date.now() < deadline) {
    if (!fs.existsSync(filePath)) {
      return null;
    }

    try {
      const stat = fs.statSync(filePath);
      if (stat.size > 0 && stat.size === previousSize) {
        // Verify the file is no longer locked by the copy process.
        const fd = fs.openSync(filePath, "r");
        fs.closeSync(fd);
        return stat;
      }
      previousSize = stat.size;
    } catch {
      // File may still be locked while being copied on Windows.
    }

    await sleep(STABILITY_INTERVAL_MS);
  }

  return null;
}

async function processQueue() {
  if (isProcessing) return;
  isProcessing = true;

  try {
    while (queue.length > 0) {
      const filePath = queue.shift();
      const stat = await waitForFileReady(filePath);
      if (!stat) {
        console.warn(`[watch] Skipped ${path.basename(filePath)} (file missing or still locked).`);
        continue;
      }

      const signature = `${stat.size}:${Math.floor(stat.mtimeMs)}`;
      if (processedSignatures.get(filePath) === signature) {
        continue;
      }

      try {
        await extractFramesFromVideo(filePath);
        processedSignatures.set(filePath, signature);
      } catch (err) {
        console.error(`[watch] Failed to process ${path.basename(filePath)}:`, err.message);
      }
    }
  } finally {
    isProcessing = false;
  }
}

function scheduleFile(filePath) {
  if (!isVideoFile(filePath)) return;

  const existingTimer = pendingTimers.get(filePath);
  if (existingTimer) clearTimeout(existingTimer);

  const timer = setTimeout(() => {
    pendingTimers.delete(filePath);
    if (!queue.includes(filePath)) {
      queue.push(filePath);
    }
    processQueue();
  }, DEBOUNCE_MS);

  pendingTimers.set(filePath, timer);
}

fs.mkdirSync(VIDEO_DIR, { recursive: true });

const relativeVideoDir = path.relative(ROOT_DIR, VIDEO_DIR);
const detectedPrefix = resolveProjectPrefix();

console.log(`[watch] Watching "${relativeVideoDir}" for video files...`);
console.log(`[watch] Project framePrefix resolved to "${detectedPrefix}"`);
console.log("[watch] Drop a video (.mp4, .mov, .webm, .mkv, .avi, .m4v) to extract WebP frames.");

if (process.argv.includes("--initial")) {
  const existing = findLatestVideo(VIDEO_DIR);
  if (existing) {
    scheduleFile(existing);
  }
}

const watcher = fs.watch(VIDEO_DIR, (_eventType, filename) => {
  if (!filename) return;
  const fullPath = path.join(VIDEO_DIR, filename.toString());
  scheduleFile(fullPath);
});

function shutdown() {
  console.log("\n[watch] Stopping video watcher.");
  watcher.close();
  for (const timer of pendingTimers.values()) {
    clearTimeout(timer);
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
