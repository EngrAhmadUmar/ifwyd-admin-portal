const RASTER_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export const ACCEPTED_IMAGE_TYPES = RASTER_TYPES.join(",");

/** How big each kind of image is stored (longest side, px). */
export const IMAGE_MAX_DIMENSION = { photo: 1000, cover: 1800, logo: 600, library: 2400 } as const;
export type ImageKind = keyof typeof IMAGE_MAX_DIMENSION;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That file couldn't be read as an image."));
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Your browser couldn't process this image."))), type, quality);
  });
}

function renamed(name: string, extension: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "image";
  return `${base}${extension}`;
}

/**
 * Downsizes an image in the browser before upload, so phone photos (often
 * 3–8 MB) are stored at a sensible size. Logos and transparent images stay
 * PNG; photos become JPEG. Small images and GIFs (which may be animated) are
 * uploaded unchanged.
 */
export async function prepareImage(file: File, kind: ImageKind): Promise<File> {
  if (!RASTER_TYPES.includes(file.type)) {
    throw new Error("Use a PNG, JPEG, WebP or GIF image.");
  }
  if (file.type === "image/gif") return file;

  const maxDimension = IMAGE_MAX_DIMENSION[kind];
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    if (longest <= maxDimension && file.size <= 1.5 * 1024 * 1024) return file;

    const scale = Math.min(1, maxDimension / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser couldn't process this image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const keepPng = kind === "logo" || file.type === "image/png";
    const blob = keepPng ? await canvasToBlob(canvas, "image/png") : await canvasToBlob(canvas, "image/jpeg", 0.85);
    return new File([blob], renamed(file.name, keepPng ? ".png" : ".jpg"), { type: blob.type });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
