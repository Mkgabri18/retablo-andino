import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DESIGN_SYSTEM_DIR,
  FRAMES_DIR,
  ROOT_DIR,
  SITE_CONFIG_PATH,
  VIDEO_DIR,
  VIDEO_EXTENSIONS,
  readFramesStatus,
  resolvePrefixFromName,
  toSlug,
} from "./extract-frames.mjs";

const GLOBALS_CSS_PATH = path.join(ROOT_DIR, "app", "globals.css");
const PACKAGE_JSON_PATH = path.join(ROOT_DIR, "package.json");
const PORT = Number(process.env.SETUP_SERVER_PORT || 3001);
const HOST = "127.0.0.1";

const COLOR_VAR_MAP = {
  bg: "--color-bg",
  fg: "--color-fg",
  accent: "--color-accent",
  accentLight: "--color-accent-light",
  accentDark: "--color-accent-dark",
  surface: "--color-surface",
  surfaceElevated: "--color-surface-elevated",
};

function hexToRgbTriplet(hex) {
  const cleaned = String(hex || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

function getRelativeLuminance(hex) {
  const cleaned = String(hex || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return 0;
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(cleaned.slice(0, 2), 16));
  const g = toLinear(parseInt(cleaned.slice(2, 4), 16));
  const b = toLinear(parseInt(cleaned.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexA, hexB) {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function ensureContrastingForeground(bgHex, fgHex) {
  if (fgHex && getContrastRatio(bgHex, fgHex) >= 4.5) {
    return fgHex;
  }
  return getRelativeLuminance(bgHex) > 0.35 ? "#141414" : "#f4f6fa";
}

function rgbTripletToHex(triplet) {
  const parts = String(triplet || "")
    .trim()
    .split(/\s+/)
    .map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return "#121621";
  }
  return (
    "#" +
    parts
      .map((n) => Math.round(n).toString(16).padStart(2, "0"))
      .join("")
  );
}

function escapeStringLiteral(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function readCurrentState() {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  const siteTs = fs.readFileSync(SITE_CONFIG_PATH, "utf8");
  const globalsCss = fs.readFileSync(GLOBALS_CSS_PATH, "utf8");

  const brandName = siteTs.match(/brand:\s*\{[\s\S]*?name:\s*(["'])(.*?)\1/)?.[2] ?? "BRAND NAME";
  const framePrefix = siteTs.match(/framePrefix:\s*(["'])(.*?)\1/)?.[2] ?? "frame_";
  const totalFrames = Number(siteTs.match(/totalFrames:\s*(\d+)/)?.[1] ?? 30);

  const colors = {};
  for (const [key, cssVar] of Object.entries(COLOR_VAR_MAP)) {
    const match = globalsCss.match(new RegExp(`${cssVar}:\\s*([^;]+);`));
    colors[key] = match ? rgbTripletToHex(match[1]) : "#121621";
  }

  const extraction = readFramesStatus();
  let extractedCount = extraction.totalFrames ?? 0;
  let progressPercent = extraction.state === "done" ? 100 : 0;

  if (extraction.state === "extracting" && fs.existsSync(FRAMES_DIR)) {
    const prefix = extraction.framePrefix || framePrefix;
    extractedCount = fs
      .readdirSync(FRAMES_DIR)
      .filter((name) => name.startsWith(prefix) && name.endsWith(".webp")).length;

    if (extraction.estimatedFrames && extraction.estimatedFrames > 0) {
      progressPercent = Math.min(
        99,
        Math.round((extractedCount / extraction.estimatedFrames) * 100)
      );
    }
  }

  return {
    ok: true,
    brandName,
    packageName: pkg.name,
    framePrefix,
    totalFrames,
    colors,
    extraction: {
      ...extraction,
      extractedCount,
      progressPercent,
    },
  };
}

function applyProjectName(projectName) {
  const cleanName = String(projectName || "").trim();
  if (!cleanName) return;

  const pkgSlug = toSlug(cleanName, "-") || "scrollytelling-project";
  const framePrefix = resolvePrefixFromName(cleanName);
  const spacedName = cleanName.toUpperCase().split("").join(" ");
  const monogram = cleanName.charAt(0).toUpperCase() || "B";
  const escaped = escapeStringLiteral(cleanName);

  // 1. Update package.json
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  pkg.name = pkgSlug;
  fs.writeFileSync(PACKAGE_JSON_PATH, JSON.stringify(pkg, null, 2) + "\n", "utf8");

  // 2. Update config/site.ts
  let siteTs = fs.readFileSync(SITE_CONFIG_PATH, "utf8");

  siteTs = siteTs
    .replace(
      /(brand:\s*\{[\s\S]*?name:\s*)(["']).*?\2(,)/,
      `$1"${escaped}"$3`
    )
    .replace(
      /(brand:\s*\{[\s\S]*?spacedName:\s*)(["']).*?\2(,)/,
      `$1"${escapeStringLiteral(spacedName)}"$3`
    )
    .replace(
      /(brand:\s*\{[\s\S]*?monogram:\s*)(["']).*?\2(,)/,
      `$1"${escapeStringLiteral(monogram)}"$3`
    )
    .replace(
      /(brand:\s*\{[\s\S]*?copyrightHolder:\s*)(["']).*?\2(,)/,
      `$1"${escaped}"$3`
    )
    .replace(
      /(seo:\s*\{[\s\S]*?title:\s*)(["']).*?\2(,)/,
      `$1"${escaped} | Interactive Scrollytelling Experience"$3`
    )
    .replace(
      /(seo:\s*\{[\s\S]*?author:\s*)(["']).*?\2(,)/,
      `$1"${escaped}"$3`
    )
    .replace(
      /(openGraph:\s*\{[\s\S]*?title:\s*)(["']).*?\2(,)/,
      `$1"${escaped} | Interactive Scrollytelling"$3`
    )
    .replace(
      /(hero:\s*\{[\s\S]*?headline:\s*)(["']).*?\2(,)/,
      `$1"${escaped}"$3`
    )
    .replace(
      /(overlayHero:\s*\{[\s\S]*?headline:\s*)(["']).*?\2(,)/,
      `$1"${escaped}"$3`
    )
    .replace(
      /(framePrefix:\s*)(["']).*?\2(,)/,
      `$1"${framePrefix}"$3`
    );

  fs.writeFileSync(SITE_CONFIG_PATH, siteTs, "utf8");
}

function applyColors(colors) {
  if (!colors || typeof colors !== "object") return;

  const resolvedColors = { ...colors };
  if (resolvedColors.bg) {
    resolvedColors.fg = ensureContrastingForeground(
      resolvedColors.bg,
      resolvedColors.fg
    );
  }

  let globalsCss = fs.readFileSync(GLOBALS_CSS_PATH, "utf8");

  for (const [key, cssVar] of Object.entries(COLOR_VAR_MAP)) {
    if (!resolvedColors[key]) continue;
    const triplet = hexToRgbTriplet(resolvedColors[key]);
    globalsCss = globalsCss.replace(
      new RegExp(`(${cssVar}:\\s*)[^;]+(;)`),
      `$1${triplet}$2`
    );
  }

  fs.writeFileSync(GLOBALS_CSS_PATH, globalsCss, "utf8");

  if (resolvedColors.bg) {
    const bgHex = String(resolvedColors.bg).trim();
    let siteTs = fs.readFileSync(SITE_CONFIG_PATH, "utf8");
    siteTs = siteTs
      .replace(/(themeColor:\s*)(["']).*?\2(,)/, `$1"${bgHex}"$3`)
      .replace(/(canvasBackground:\s*)(["']).*?\2(,)/, `$1"${bgHex}"$3`);
    fs.writeFileSync(SITE_CONFIG_PATH, siteTs, "utf8");
  }
}

function saveDesignSystemImage(imagePayload) {
  if (!imagePayload?.dataUrl || !imagePayload?.filename) return null;

  const match = String(imagePayload.dataUrl).match(
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    throw new Error("Unsupported design system image format.");
  }

  const ext = match[1] === "svg+xml" ? "svg" : match[1] === "jpeg" ? "jpg" : match[1];
  const baseSlug = toSlug(path.parse(imagePayload.filename).name, "-") || "design-system";
  const targetName = `${baseSlug}.${ext}`;

  fs.mkdirSync(DESIGN_SYSTEM_DIR, { recursive: true });
  const targetPath = path.join(DESIGN_SYSTEM_DIR, targetName);
  fs.writeFileSync(targetPath, Buffer.from(match[2], "base64"));

  return path.relative(ROOT_DIR, targetPath);
}

function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Request payload too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });

    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Filename",
  });
  res.end(JSON.stringify(payload));
}

export function createSetupServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-Filename",
      });
      res.end();
      return;
    }

    try {
      if (req.method === "GET" && url.pathname === "/api/health") {
        sendJson(res, 200, readCurrentState());
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/setup") {
        const body = await readJsonBody(req);
        if (body.projectName) {
          applyProjectName(body.projectName);
        }
        if (body.colors) {
          applyColors(body.colors);
        }
        let savedDesignImage = null;
        if (body.designSystemImage) {
          savedDesignImage = saveDesignSystemImage(body.designSystemImage);
        }

        sendJson(res, 200, {
          ...readCurrentState(),
          savedDesignImage,
        });
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/upload-video") {
        const rawFilename = String(req.headers["x-filename"] || "source.mp4");
        const parsed = path.parse(path.basename(rawFilename));
        const ext = VIDEO_EXTENSIONS.has(parsed.ext.toLowerCase())
          ? parsed.ext.toLowerCase()
          : ".mp4";
        const safeName = `${toSlug(parsed.name, "-") || "source"}${ext}`;

        fs.mkdirSync(VIDEO_DIR, { recursive: true });
        const targetPath = path.join(VIDEO_DIR, safeName);
        const writeStream = fs.createWriteStream(targetPath);

        await new Promise((resolve, reject) => {
          req.pipe(writeStream);
          writeStream.on("finish", resolve);
          writeStream.on("error", reject);
          req.on("error", reject);
        });

        sendJson(res, 200, {
          ok: true,
          filename: safeName,
          relativePath: path.relative(ROOT_DIR, targetPath),
        });
        return;
      }

      sendJson(res, 404, { ok: false, error: "Not found" });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const server = createSetupServer();
  server.listen(PORT, HOST, () => {
    console.log(`[setup] Setup server listening on http://${HOST}:${PORT}`);
  });
}
