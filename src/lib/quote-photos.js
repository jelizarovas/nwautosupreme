export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 180 * 1024;
export const MAX_INPUT_PHOTO_BYTES = 20 * 1024 * 1024;
export const MAX_INPUT_PIXELS = 40_000_000;

export const PHOTO_STEPS = Object.freeze([
  { maxEdge: 1280, quality: 0.82 },
  { maxEdge: 1280, quality: 0.7 },
  { maxEdge: 1280, quality: 0.56 },
  { maxEdge: 960, quality: 0.68 },
  { maxEdge: 960, quality: 0.52 },
  { maxEdge: 760, quality: 0.58 },
  { maxEdge: 760, quality: 0.44 },
  { maxEdge: 600, quality: 0.48 },
  { maxEdge: 480, quality: 0.36 },
]);

const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const JPEG_DATA_URL_RE = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/i;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp)$/i;
const SVG_EXT_RE = /\.svgz?$/i;

export function decodedBase64Bytes(base64) {
  if (typeof base64 !== "string") return 0;
  const clean = base64.trim();
  if (!clean || clean.length % 4 !== 0 || !BASE64_RE.test(clean)) return 0;
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return (clean.length * 3) / 4 - padding;
}

export function stripJpegDataUrl(dataUrl) {
  if (typeof dataUrl !== "string") return "";
  const match = JPEG_DATA_URL_RE.exec(dataUrl.trim());
  if (!match) return "";
  const raw = match[1];
  return decodedBase64Bytes(raw) > 0 ? raw : "";
}

export function fitDimensions(width, height, maxEdge) {
  const w = Number(width);
  const h = Number(height);
  const limit = Number(maxEdge);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new Error("Could not read that photo's dimensions.");
  }
  const longest = Math.max(w, h);
  if (!Number.isFinite(limit) || limit <= 0 || longest <= limit) {
    return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
  }
  const scale = limit / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

export function validatePhotoFile(file) {
  if (!file) return { ok: false, error: "Could not read that photo." };
  const name = String(file.name ?? "").trim();
  const type = String(file.type ?? "").split(";")[0].trim().toLowerCase();
  if (type === "image/svg+xml" || SVG_EXT_RE.test(name)) {
    return { ok: false, error: "SVG files are not supported. Use a JPG, PNG or WebP photo." };
  }
  const isImage = type ? type.startsWith("image/") : IMAGE_EXT_RE.test(name);
  if (!isImage) {
    return { ok: false, error: "Choose a JPG, PNG or WebP photo." };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: "That photo file is empty." };
  }
  if (file.size > MAX_INPUT_PHOTO_BYTES) {
    return { ok: false, error: "Photo is too large to process (max 20 MB per file)." };
  }
  return { ok: true };
}

function defaultCreateCanvas() {
  if (typeof document === "undefined") {
    throw new Error("Photo processing requires a browser.");
  }
  return document.createElement("canvas");
}

export function encodeImageToJpegBase64(image, sourceWidth, sourceHeight, {
  createCanvas = defaultCreateCanvas,
  maxBytes = MAX_PHOTO_BYTES,
  steps = PHOTO_STEPS,
} = {}) {
  if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error("Could not read that photo. Use a JPG, PNG or WebP image.");
  }
  if (sourceWidth * sourceHeight > MAX_INPUT_PIXELS) {
    throw new Error("That photo is too large to process. Try a smaller image.");
  }

  const canvas = createCanvas();
  const context = canvas?.getContext?.("2d");
  if (!context) {
    throw new Error("Photo processing is unavailable in this browser.");
  }

  let drawnWidth = 0;
  let drawnHeight = 0;

  for (const step of steps) {
    const { width, height } = fitDimensions(sourceWidth, sourceHeight, step.maxEdge);
    if (width !== drawnWidth || height !== drawnHeight) {
      canvas.width = width;
      canvas.height = height;
      // Fill white before drawing so transparent images never become black in JPEG,
      // and canvas re-encoding strips camera EXIF metadata for privacy.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      drawnWidth = width;
      drawnHeight = height;
    }

    const dataUrl = canvas.toDataURL("image/jpeg", step.quality);
    const base64 = stripJpegDataUrl(dataUrl);
    const bytes = decodedBase64Bytes(base64);
    if (base64 && bytes > 0 && bytes <= maxBytes) {
      return {
        base64,
        bytes,
        width,
        height,
        previewUrl: `data:image/jpeg;base64,${base64}`,
      };
    }
  }

  throw new Error("That photo could not be compressed under 180 KB. Try a smaller image.");
}

async function decodeWithImageElement(file) {
  if (typeof Image === "undefined" || typeof URL?.createObjectURL !== "function") {
    throw new Error("Could not read that photo. Use a JPG, PNG or WebP image.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const el = new Image();
      el.decoding = "async";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that photo. Use a JPG, PNG or WebP image."));
      el.src = objectUrl;
    });
    return {
      source: image,
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      release: () => {},
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function decodeImageFile(file) {
  if (typeof globalThis.createImageBitmap === "function") {
    try {
      const bitmap = await globalThis.createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => {
          try { bitmap.close?.(); } catch { /* ignore cleanup error */ }
        },
      };
    } catch {
      // Fall back to HTMLImageElement decoding when createImageBitmap cannot decode the file.
    }
  }
  return decodeWithImageElement(file);
}

let photoSeq = 0;

function makePhotoId() {
  photoSeq += 1;
  return globalThis.crypto?.randomUUID?.() ?? `photo-${Date.now().toString(36)}-${photoSeq}`;
}

function normalizedPhotoName(name) {
  const base = String(name ?? "").trim();
  if (!base) return `Photo ${photoSeq + 1}.jpg`;
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  return `${stem}.jpg`;
}

export async function preparePhotoFile(file, {
  decode = decodeImageFile,
  createCanvas = defaultCreateCanvas,
  maxBytes = MAX_PHOTO_BYTES,
  steps = PHOTO_STEPS,
} = {}) {
  const check = validatePhotoFile(file);
  if (!check.ok) throw new Error(check.error);

  const decoded = await decode(file);
  try {
    const encoded = encodeImageToJpegBase64(decoded.source, decoded.width, decoded.height, {
      createCanvas,
      maxBytes,
      steps,
    });
    const id = makePhotoId();
    const name = normalizedPhotoName(file.name);
    return {
      id,
      name,
      base64: encoded.base64,
      bytes: encoded.bytes,
      size: encoded.bytes,
      type: "image/jpeg",
      width: encoded.width,
      height: encoded.height,
      url: encoded.previewUrl,
      previewUrl: encoded.previewUrl,
    };
  } finally {
    decoded.release?.();
  }
}
