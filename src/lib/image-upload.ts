/** Must stay under the backend's MAX_IMAGE_SRC_LENGTH (2,000,000 chars). */
const MAX_DATA_URL_LENGTH = 1_900_000;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export const ACCEPTED_IMAGE_TYPES = ACCEPTED_TYPES.join(",");

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That file couldn't be read as an image."));
    image.src = src;
  });
}

/**
 * Downsizes an image in the browser and returns it as a data URL, so phone
 * photos (often 3–8 MB) are stored at a sensible size.
 * - "photo": JPEG, for portraits and pictures.
 * - "logo": PNG, keeps transparency.
 */
export async function readImageAsDataUrl(
  file: File,
  { kind, maxDimension = 800 }: { kind: "photo" | "logo"; maxDimension?: number },
): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error("Use a PNG, JPEG, WebP or GIF image.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser couldn't process this image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const dataUrl = kind === "logo" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.85);
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      throw new Error("This image is still too large after resizing. Try a smaller image.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
