/**
 * Minimal ImgBB upload helper for profile photos.
 *
 * Create a free API key at https://api.imgbb.com and expose it as
 * `NEXT_PUBLIC_IMGBB_API_KEY` in `.env.local` (see `.env.example`).
 * Uploads happen directly from the browser to ImgBB; the returned URL is
 * stored as the user's Better Auth `image`.
 */

export const IMGBB_API_KEY = (process.env.NEXT_PUBLIC_IMGBB_API_KEY ?? "").trim();
export const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";

/** 5 MB keeps uploads fast and well within ImgBB's limits. */
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ACCEPTED_IMAGE_ACCEPT_ATTR = ACCEPTED_IMAGE_TYPES.join(",");

export class ImgBbError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImgBbError";
  }
}

/** Returns an error message when `file` is not an acceptable profile photo. */
export function validateImageFile(file: File): string | null {
  if (
    !(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)
  ) {
    return "Please choose a JPG, PNG, WEBP or GIF image.";
  }
  if (file.size <= 0) {
    return "That image appears to be empty. Please choose another file.";
  }
  if (file.size > MAX_PROFILE_IMAGE_BYTES) {
    return "That image is too large. Please choose a photo under 5 MB.";
  }
  return null;
}

interface ImgBbUploadResponse {
  success?: boolean;
  data?: {
    url?: unknown;
    display_url?: unknown;
    image?: { url?: unknown };
  };
  error?: {
    message?: unknown;
  };
}

/**
 * Upload an image file to ImgBB and resolve with the hosted image URL.
 * Throws {@link ImgBbError} with a user-friendly message on failure.
 */
export async function uploadImageToImgBB(
  file: File,
  options: { signal?: AbortSignal } = {}
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new ImgBbError(validationError);

  if (!IMGBB_API_KEY) {
    throw new ImgBbError(
      "Image uploads aren't configured yet. Add NEXT_PUBLIC_IMGBB_API_KEY to your environment, or remove the photo to continue."
    );
  }

  const formData = new FormData();
  formData.append("image", file);

  let response: Response;
  try {
    response = await fetch(
      `${IMGBB_UPLOAD_URL}?key=${encodeURIComponent(IMGBB_API_KEY)}`,
      {
        method: "POST",
        body: formData,
        signal: options.signal,
      }
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ImgBbError(
      "Couldn't reach ImgBB. Check your internet connection and try again."
    );
  }

  let payload: ImgBbUploadResponse | null = null;
  try {
    payload = (await response.json()) as ImgBbUploadResponse;
  } catch {
    payload = null;
  }

  const hostedUrl = payload?.data?.url ?? payload?.data?.image?.url;

  if (!response.ok || payload?.success === false || typeof hostedUrl !== "string") {
    const apiMessage =
      typeof payload?.error?.message === "string"
        ? payload.error.message.trim()
        : "";
    throw new ImgBbError(
      apiMessage
        ? `ImgBB couldn't upload that photo: ${apiMessage}`
        : "ImgBB couldn't upload that photo. Please try again or continue without one."
    );
  }

  return hostedUrl;
}
