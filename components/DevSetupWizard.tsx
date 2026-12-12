"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { siteConfig } from "@/config/site";

const SETUP_SERVER_URL =
  process.env.NEXT_PUBLIC_SETUP_SERVER_URL || "http://127.0.0.1:3001";

interface ColorTokens {
  bg: string;
  fg: string;
  accent: string;
  accentLight: string;
  accentDark: string;
  surface: string;
  surfaceElevated: string;
}

interface ExtractionStatus {
  state: "idle" | "extracting" | "done" | "error";
  video?: string;
  framePrefix?: string;
  totalFrames?: number | null;
  estimatedFrames?: number | null;
  extractedCount?: number;
  progressPercent?: number;
  message?: string;
}

type PipelineStep = "idle" | "saving" | "uploading" | "extracting" | "done" | "error";

const DEFAULT_COLORS: ColorTokens = {
  bg: "#121621",
  fg: "#f4f6fa",
  accent: "#508ef2",
  accentLight: "#78abf8",
  accentDark: "#336ad6",
  surface: "#181e2d",
  surfaceElevated: "#21293c",
};

const COLOR_FIELDS: { key: keyof ColorTokens; label: string; cssVar: string }[] = [
  { key: "bg", label: "Background", cssVar: "--color-bg" },
  { key: "fg", label: "Foreground", cssVar: "--color-fg" },
  { key: "accent", label: "Accent", cssVar: "--color-accent" },
  { key: "accentLight", label: "Accent Light", cssVar: "--color-accent-light" },
  { key: "accentDark", label: "Accent Dark", cssVar: "--color-accent-dark" },
  { key: "surface", label: "Surface", cssVar: "--color-surface" },
  { key: "surfaceElevated", label: "Surface Elevated", cssVar: "--color-surface-elevated" },
];

function toSlug(value: string, separator: "-" | "_"): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(new RegExp(`^${separator}+|${separator}+$`, "g"), "");
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
  );
}

function getRelativeLuminance(hex: string): number {
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(cleaned.slice(0, 2), 16));
  const g = toLinear(parseInt(cleaned.slice(2, 4), 16));
  const b = toLinear(parseInt(cleaned.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function ensureContrastingForeground(bgHex: string, fgHex: string): string {
  if (getContrastRatio(bgHex, fgHex) >= 4.5) return fgHex;
  return getRelativeLuminance(bgHex) > 0.35 ? "#141414" : "#f4f6fa";
}

function parseCssColorValue(rawValue: string): string | null {
  const value = rawValue.trim();

  const hexMatch = value.match(/^#([0-9a-fA-F]{6})$/);
  if (hexMatch) {
    return `#${hexMatch[1].toLowerCase()}`;
  }

  const shortHexMatch = value.match(/^#([0-9a-fA-F]{3})$/);
  if (shortHexMatch) {
    const [r, g, b] = shortHexMatch[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }

  const rgbMatch = value.match(
    /^(?:rgba?\(\s*)?(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:\s*[,/]\s*[\d.]+)?\s*\)?$/i
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      return rgbToHex(r, g, b);
    }
  }

  return null;
}

function parseCssTokens(cssText: string): Partial<ColorTokens> {
  const parsed: Partial<ColorTokens> = {};

  for (const { key, cssVar } of COLOR_FIELDS) {
    const regex = new RegExp(`${cssVar}\\s*:\\s*([^;\\n}]+)`, "i");
    const match = cssText.match(regex);
    if (!match) continue;
    const hex = parseCssColorValue(match[1]);
    if (hex) {
      parsed[key] = hex;
    }
  }

  return parsed;
}

function uploadVideoWithProgress(
  file: File,
  onProgress: (pct: number) => void
): Promise<{ ok: boolean; filename?: string; error?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${SETUP_SERVER_URL}/api/upload-video`);
    xhr.setRequestHeader("X-Filename", file.name);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(new Error(parsed.error || "Video upload failed"));
        }
      } catch {
        reject(new Error("Invalid response from setup server"));
      }
    };

    xhr.onerror = () => reject(new Error("Network error uploading video"));
    xhr.send(file);
  });
}

export function DevSetupWizard() {
  const isDefaultTemplate = (siteConfig.brand.name as string) === "BRAND NAME";
  const [isOpen, setIsOpen] = useState(isDefaultTemplate);
  const [projectName, setProjectName] = useState(
    isDefaultTemplate ? "" : siteConfig.brand.name
  );
  const [colors, setColors] = useState<ColorTokens>(DEFAULT_COLORS);
  const [cssInput, setCssInput] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [pipelineStep, setPipelineStep] = useState<PipelineStep>("idle");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [extractionStatus, setExtractionStatus] = useState<ExtractionStatus | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const packageSlug = useMemo(
    () => toSlug(projectName, "-") || "scrollytelling-project",
    [projectName]
  );
  const framePrefix = useMemo(() => {
    const s = toSlug(projectName, "_");
    return s ? `${s}_` : "frame_";
  }, [projectName]);

  const contrastInfo = useMemo(() => {
    const isLightTheme = getRelativeLuminance(colors.bg) > 0.35;
    const ratio = getContrastRatio(colors.bg, colors.fg);
    return {
      isLightTheme,
      ratio: ratio.toFixed(1),
      ok: ratio >= 4.5,
    };
  }, [colors.bg, colors.fg]);

  useEffect(() => {
    let active = true;
    fetch(`${SETUP_SERVER_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setServerOnline(true);
        if (data.colors) setColors(data.colors);
        if (data.brandName && data.brandName !== "BRAND NAME") {
          setProjectName(data.brandName);
        }
      })
      .catch(() => {
        if (active) setServerOnline(false);
      });

    return () => {
      active = false;
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  function handleApplyCssTokens(rawCss: string) {
    setErrorMessage(null);
    const parsed = parseCssTokens(rawCss);
    const count = Object.keys(parsed).length;
    if (count === 0) {
      setErrorMessage(
        "Nessun token riconosciuto. Usa variabili come --color-bg: #E6DCC8; o --color-accent: 184 90 58;"
      );
      return;
    }
    setColors((prev) => {
      const next = { ...prev, ...parsed };
      if (!parsed.fg) {
        next.fg = ensureContrastingForeground(next.bg, next.fg);
      }
      return next;
    });
    setStatusMessage(`Applicati ${count} token CSS dal codice inserito.`);
  }

  function handleCssFileUpload(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      setCssInput(text);
      handleApplyCssTokens(text);
    };
    reader.readAsText(file);
  }

  function startExtractionPolling() {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);

    pollTimerRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${SETUP_SERVER_URL}/api/health`);
        const data = await res.json();
        const ext: ExtractionStatus | undefined = data.extraction;
        if (!ext) return;

        setExtractionStatus(ext);
        if (ext.state === "done") {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          setPipelineStep("done");
          setStatusMessage(
            ext.message ||
              `Estrazione completata: ${ext.totalFrames} frame WebP pronti.`
          );
          setIsSubmitting(false);
        } else if (ext.state === "error") {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          setPipelineStep("error");
          setErrorMessage(ext.message || "Errore durante l'estrazione dei frame.");
          setIsSubmitting(false);
        }
      } catch {
        // Ignore transient polling errors during Next.js HMR reload.
      }
    }, 500);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);
    setPipelineStep("saving");

    try {
      // 1. Save project name and CSS tokens first
      // so watch-frames.mjs picks up the updated framePrefix immediately.
      const setupRes = await fetch(`${SETUP_SERVER_URL}/api/setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: projectName.trim() || undefined,
          colors,
        }),
      });

      const setupData = await setupRes.json();
      if (!setupRes.ok || !setupData.ok) {
        throw new Error(setupData.error || "Errore salvataggio configurazione");
      }

      // 2. If a video was selected, stream it into assets/video/ to trigger watch-frames.mjs
      if (videoFile) {
        setPipelineStep("uploading");
        setUploadProgress(0);
        setStatusMessage("Salvataggio video in assets/video/...");
        await uploadVideoWithProgress(videoFile, setUploadProgress);
        setUploadProgress(100);

        setPipelineStep("extracting");
        setExtractionStatus({
          state: "extracting",
          extractedCount: 0,
          message: "Pulizia frame di default ed estrazione WebP in corso...",
        });
        startExtractionPolling();
      } else {
        setPipelineStep("done");
        setStatusMessage("Configurazione progetto e token CSS salvati!");
        setIsSubmitting(false);
      }
    } catch (err) {
      setPipelineStep("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Errore imprevisto durante il setup"
      );
      setIsSubmitting(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-[100] flex items-center gap-2 rounded-full border border-white/15 bg-black/80 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md transition hover:border-accent/60 hover:bg-black"
      >
        <span className="h-2 w-2 rounded-full bg-accent" />
        Project Setup
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0f131d] p-6 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="inline-block rounded-full bg-accent/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent-light">
              Dev Setup Wizard
            </span>
            <h2 className="mt-1.5 text-xl font-semibold">
              Inizializza Progetto Scrollytelling
            </h2>
            <p className="mt-1 text-xs text-white/60">
              Visibile solo in modalita dev. Configura nome, video e token CSS del progetto.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            Chiudi
          </button>
        </div>

        {serverOnline === false && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            Setup server non raggiungibile su <code>{SETUP_SERVER_URL}</code>. Avvia il
            progetto con <code>npm run dev</code> per abilitare il salvataggio automatico.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Card 1: Project Identity */}
          <section className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/85">
                Card 1 · Identita & Nome Progetto
              </label>
              <span className="text-[11px] text-white/45">package.json + config/site.ts</span>
            </div>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Es. Retablo Andino"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-accent focus:outline-none"
            />
            <div className="flex flex-wrap gap-3 text-[11px] text-white/55">
              <span>
                package.json: <code className="text-white/85">{packageSlug}</code>
              </span>
              <span>
                framePrefix: <code className="text-white/85">{framePrefix}</code>
              </span>
            </div>
          </section>

          {/* Card 2: Video Upload & Extraction Loader */}
          <section className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/85">
                Card 2 · Caricamento Video & Estrazione Frame
              </label>
              <span className="text-[11px] text-white/45">assets/video → public/frames</span>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-4 py-5 text-center transition hover:border-accent/60 hover:bg-white/[0.06]">
              <input
                type="file"
                accept="video/*,.mp4,.mov,.webm,.mkv,.avi,.m4v"
                className="hidden"
                onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
              />
              <span className="text-sm font-medium text-white/90">
                {videoFile
                  ? `${videoFile.name} (${(videoFile.size / (1024 * 1024)).toFixed(1)} MB)`
                  : "Clicca per scegliere un video (.mp4, .mov, .webm)"}
              </span>
              <span className="mt-1 text-xs text-white/50">
                Rimuove i frame di default, estrae i nuovi WebP e aggiorna totalFrames.
              </span>
            </label>

            {/* Step-by-step live loader */}
            {pipelineStep !== "idle" && (
              <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
                <div className="flex items-center justify-between text-white/80">
                  <span>1. Salvataggio configurazione</span>
                  <span className="font-mono text-[11px] text-emerald-300">
                    {pipelineStep === "saving" ? "In corso..." : "OK"}
                  </span>
                </div>

                {videoFile && (
                  <>
                    <div className="flex items-center justify-between text-white/80">
                      <span>2. Upload video in assets/video/</span>
                      <span className="font-mono text-[11px] text-white/70">
                        {uploadProgress !== null ? `${uploadProgress}%` : "In attesa"}
                      </span>
                    </div>
                    {uploadProgress !== null && (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-accent transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-white/80">
                        <span className="flex items-center gap-2">
                          {pipelineStep === "extracting" && (
                            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent" />
                          )}
                          3. Estrazione frame WebP (ffmpeg-static)
                        </span>
                        <span className="font-mono text-[11px] text-accent-light">
                          {pipelineStep === "extracting"
                            ? extractionStatus?.estimatedFrames
                              ? `${extractionStatus.extractedCount ?? 0} / ~${extractionStatus.estimatedFrames} frame (${extractionStatus.progressPercent ?? 0}%)`
                              : `${extractionStatus?.extractedCount ?? 0} frame generati...`
                            : pipelineStep === "done"
                            ? `${extractionStatus?.totalFrames ?? 0} frame completati (100%)`
                            : pipelineStep === "error"
                            ? "Errore"
                            : "In attesa"}
                        </span>
                      </div>
                      {(pipelineStep === "extracting" || pipelineStep === "done") && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full transition-all duration-300 ${
                              pipelineStep === "done" ? "bg-emerald-400" : "bg-accent"
                            }`}
                            style={{
                              width: `${
                                pipelineStep === "done"
                                  ? 100
                                  : extractionStatus?.progressPercent ?? 8
                              }%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Card 3: CSS Code & Color Tokens */}
          <section className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-white/85">
                Card 3 · Stile & Token CSS
              </label>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                    contrastInfo.ok
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {contrastInfo.isLightTheme ? "Tema Chiaro" : "Tema Scuro"} · Contrasto{" "}
                  {contrastInfo.ratio}:1
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setColors(DEFAULT_COLORS);
                    setCssInput("");
                  }}
                  className="text-[11px] text-white/50 underline hover:text-white"
                >
                  Ripristina default
                </button>
              </div>
            </div>

            {/* CSS Code / Token Paste or File Upload */}
            <div className="space-y-2 rounded-xl border border-white/10 bg-black/25 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-white/80">
                  Incolla token CSS (hex o RGB) oppure carica un file .css
                </span>
                <label className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-white/80 transition hover:border-accent/60 hover:text-white">
                  <input
                    type="file"
                    accept=".css,text/css"
                    className="hidden"
                    onChange={(e) => handleCssFileUpload(e.target.files?.[0] ?? null)}
                  />
                  Carica file .css
                </label>
              </div>
              <textarea
                rows={4}
                value={cssInput}
                onChange={(e) => setCssInput(e.target.value)}
                placeholder={`:root {\n  --color-bg: #E6DCC8;\n  --color-fg: #23201E;\n  --color-accent: #B85A3A;\n}`}
                className="w-full rounded-lg border border-white/10 bg-black/40 p-2.5 font-mono text-[11px] text-white placeholder:text-white/30 focus:border-accent focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleApplyCssTokens(cssInput)}
                  disabled={!cssInput.trim()}
                  className="rounded-lg border border-accent/40 bg-accent/15 px-3 py-1 text-[11px] font-medium text-accent-light transition hover:bg-accent/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Applica Token CSS ai Picker
                </button>
              </div>
            </div>

            {/* 7 Color Pickers */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {COLOR_FIELDS.map(({ key, label, cssVar }) => (
                <div
                  key={key}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-white/80">{label}</span>
                    <input
                      type="color"
                      value={colors[key]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setColors((prev) => {
                          const next = { ...prev, [key]: val };
                          if (key === "bg") {
                            next.fg = ensureContrastingForeground(val, next.fg);
                          }
                          return next;
                        });
                      }}
                      className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </div>
                  <input
                    type="text"
                    value={colors[key]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setColors((prev) => {
                        const next = { ...prev, [key]: val };
                        if (key === "bg" && /^#[0-9a-fA-F]{6}$/.test(val)) {
                          next.fg = ensureContrastingForeground(val, next.fg);
                        }
                        return next;
                      });
                    }}
                    className="mt-1.5 w-full rounded bg-black/40 px-2 py-1 font-mono text-[11px] text-white/85 focus:outline-none"
                  />
                  <div className="mt-1 truncate text-[10px] text-white/40">{cssVar}</div>
                </div>
              ))}
            </div>
          </section>

          {statusMessage && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-white/75 transition hover:bg-white/10"
            >
              Salta per ora
            </button>
            {pipelineStep === "done" && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
              >
                Ricarica e apri il sito
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting || serverOnline === false}
              className="rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-white transition hover:bg-accent-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Elaborazione in corso..." : "Salva & Estrai Frame"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
