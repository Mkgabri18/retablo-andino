import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, "..");
export const VIDEO_DIR = path.join(ROOT_DIR, "assets", "video");
export const DESIGN_SYSTEM_DIR = path.join(ROOT_DIR, "assets", "design-system");
export const FRAMES_DIR = path.join(ROOT_DIR, "public", "frames");
export const SITE_CONFIG_PATH = path.join(ROOT_DIR, "config", "site.ts");
export const STATUS_FILE_PATH = path.join(VIDEO_DIR, ".frames-status.json");

export const VIDEO_EXTENSIONS = new Set([
  ".mp4",
  ".mov",
  ".webm",
  ".mkv",
  ".avi",
  ".m4v",
]);

const FRAME_EXTENSIONS = new Set([".webp", ".png", ".jpg", ".jpeg"]);

export function isVideoFile(filePath) {
  return VIDEO_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

export function toSlug(value, separator = "_") {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(new RegExp(`^${separator}+|${separator}+$`, "g"), "");
}

export function resolvePrefixFromName(projectName) {
  const slug = toSlug(projectName, "_");
  return slug ? `${slug}_` : "frame_";
}

export function readBrandNameFromSiteConfig(configPath = SITE_CONFIG_PATH) {
  if (!fs.existsSync(configPath)) return null;
  const content = fs.readFileSync(configPath, "utf8");
  const match = content.match(/brand:\s*\{[\s\S]*?name:\s*(["'])(.*?)\1/);
  const name = match?.[2]?.trim();
  if (!name || name === "BRAND NAME") return null;
  return name;
}

export function writeFramesStatus(patch) {
  try {
    fs.mkdirSync(path.dirname(STATUS_FILE_PATH), { recursive: true });
    const current = readFramesStatus();
    const next = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(STATUS_FILE_PATH, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Non-fatal if status file cannot be written.
  }
}

export function readFramesStatus() {
  try {
    if (fs.existsSync(STATUS_FILE_PATH)) {
      return JSON.parse(fs.readFileSync(STATUS_FILE_PATH, "utf8"));
    }
  } catch {
    // Ignore malformed status file.
  }
  return { state: "idle", totalFrames: null, framePrefix: null, message: "" };
}

/**
 * Derive a clean frame filename prefix from FRAME_PREFIX, configured brand.name,
 * or the git repository name as fallback.
 */
export function resolveProjectPrefix() {
  if (process.env.FRAME_PREFIX) {
    return process.env.FRAME_PREFIX;
  }

  const configuredBrand = readBrandNameFromSiteConfig();
  if (configuredBrand) {
    return resolvePrefixFromName(configuredBrand);
  }

  let repoName = "";

  try {
    const remoteUrl = execFileSync(
      "git",
      ["remote", "get-url", "origin"],
      { cwd: ROOT_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();

    if (remoteUrl) {
      const cleaned = remoteUrl.replace(/\.git$/i, "").replace(/\/+$/, "");
      const lastSegment = cleaned.split(/[/:]/).pop();
      if (lastSegment) repoName = lastSegment;
    }
  } catch {
    // Ignore git remote errors and try local repo / directory fallback.
  }

  if (!repoName) {
    try {
      const topLevel = execFileSync(
        "git",
        ["rev-parse", "--show-toplevel"],
        { cwd: ROOT_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
      ).trim();
      if (topLevel) repoName = path.basename(topLevel);
    } catch {
      // Ignore git errors and use root directory name.
    }
  }

  if (!repoName) {
    repoName = path.basename(ROOT_DIR);
  }

  return resolvePrefixFromName(repoName);
}

/**
 * Remove all existing frame image files from public/frames before extracting new ones.
 */
export function clearExistingFrames(framesDir = FRAMES_DIR) {
  fs.mkdirSync(framesDir, { recursive: true });
  const entries = fs.readdirSync(framesDir, { withFileTypes: true });
  let removed = 0;

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (FRAME_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      fs.unlinkSync(path.join(framesDir, entry.name));
      removed += 1;
    }
  }

  return removed;
}

/**
 * Update framePrefix and totalFrames inside config/site.ts.
 */
export function updateSiteConfig(framePrefix, totalFrames, configPath = SITE_CONFIG_PATH) {
  const original = fs.readFileSync(configPath, "utf8");

  const totalFramesRegex = /(totalFrames:\s*)\d+(,)/;
  const framePrefixRegex = /(framePrefix:\s*)(["']).*?\2(,)/;

  if (!totalFramesRegex.test(original)) {
    throw new Error(`Could not find "totalFrames" in ${configPath}`);
  }
  if (!framePrefixRegex.test(original)) {
    throw new Error(`Could not find "framePrefix" in ${configPath}`);
  }

  const updated = original
    .replace(totalFramesRegex, `$1${totalFrames}$2`)
    .replace(framePrefixRegex, `$1"${framePrefix}"$3`);

  fs.writeFileSync(configPath, updated, "utf8");
}

function runFfmpeg(args, onDuration) {
  if (!ffmpegPath) {
    throw new Error("ffmpeg-static binary path could not be resolved.");
  }

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, {
      cwd: ROOT_DIR,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";
    let durationReported = false;
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      if (!durationReported && onDuration) {
        const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
        if (match) {
          durationReported = true;
          const seconds =
            Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
          if (seconds > 0) onDuration(seconds);
        }
      }
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}\n${stderr.slice(-800)}`));
      }
    });
  });
}

/**
 * Extract WebP frames from a video file, clear old frames, and sync config/site.ts.
 */
export async function extractFramesFromVideo(videoPath, options = {}) {
  const resolvedVideo = path.resolve(videoPath);
  if (!fs.existsSync(resolvedVideo)) {
    throw new Error(`Video file not found: ${resolvedVideo}`);
  }

  const fps = Number(options.fps ?? process.env.FRAMES_FPS ?? 30);
  const quality = Number(options.quality ?? process.env.FRAMES_QUALITY ?? 80);
  const padLength = Number(options.padLength ?? 4);
  const framePrefix = options.framePrefix ?? resolveProjectPrefix();

  writeFramesStatus({
    state: "extracting",
    video: path.basename(resolvedVideo),
    framePrefix,
    totalFrames: null,
    estimatedFrames: null,
    message: `Extracting frames from ${path.basename(resolvedVideo)}...`,
  });

  try {
    const removedCount = clearExistingFrames(FRAMES_DIR);
    console.log(`[frames] Cleared ${removedCount} existing frame(s) from public/frames.`);

    const outputPattern = path.join(FRAMES_DIR, `${framePrefix}%0${padLength}d.webp`);
    const vfFilters = [`fps=${fps}`];
    if (process.env.FRAMES_WIDTH) {
      vfFilters.push(`scale=${Number(process.env.FRAMES_WIDTH)}:-1`);
    }

    const args = [
      "-y",
      "-i",
      resolvedVideo,
      "-vf",
      vfFilters.join(","),
      "-c:v",
      "libwebp",
      "-q:v",
      String(quality),
      outputPattern,
    ];

    console.log(`[frames] Extracting frames from ${path.basename(resolvedVideo)} (fps=${fps}, q=${quality}, prefix="${framePrefix}")...`);
    await runFfmpeg(args, (durationSec) => {
      const estimatedFrames = Math.max(1, Math.round(durationSec * fps));
      writeFramesStatus({ estimatedFrames });
    });

    const generatedFiles = fs
      .readdirSync(FRAMES_DIR)
      .filter((name) => name.startsWith(framePrefix) && name.endsWith(".webp"));

    const totalFrames = generatedFiles.length;
    if (totalFrames === 0) {
      throw new Error("No WebP frames were generated by ffmpeg.");
    }

    updateSiteConfig(framePrefix, totalFrames);
    console.log(`[frames] Generated ${totalFrames} WebP frame(s) and updated config/site.ts (framePrefix="${framePrefix}", totalFrames=${totalFrames}).`);

    writeFramesStatus({
      state: "done",
      video: path.basename(resolvedVideo),
      framePrefix,
      totalFrames,
      message: `Generated ${totalFrames} WebP frames (${framePrefix}0001.webp - ${framePrefix}${String(totalFrames).padStart(padLength, "0")}.webp).`,
    });

    return { framePrefix, totalFrames, removedCount };
  } catch (err) {
    writeFramesStatus({
      state: "error",
      video: path.basename(resolvedVideo),
      framePrefix,
      message: err.message,
    });
    throw err;
  }
}

export function findLatestVideo(videoDir = VIDEO_DIR) {
  if (!fs.existsSync(videoDir)) return null;

  const candidates = fs
    .readdirSync(videoDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isVideoFile(entry.name))
    .map((entry) => {
      const fullPath = path.join(videoDir, entry.name);
      return { fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  return candidates[0]?.fullPath ?? null;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const cliInput = process.argv[2];
  const targetVideo = cliInput ? path.resolve(cliInput) : findLatestVideo();

  if (!targetVideo) {
    console.error(`[frames] No video found. Pass a video path or place a video inside ${path.relative(ROOT_DIR, VIDEO_DIR)}.`);
    process.exit(1);
  }

  extractFramesFromVideo(targetVideo).catch((err) => {
    console.error("[frames] Extraction failed:", err.message);
    process.exit(1);
  });
}
