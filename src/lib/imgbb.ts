/**
 * Minimal ImgBB upload helper for profile photos and menu item images.
 *
 * Create a free API key at https://api.imgbb.com and expose it as
 * `NEXT_PUBLIC_IMGBB_API_KEY` in `.env.local` (see `.env.example`).
 * Uploads happen directly from the browser to ImgBB; the returned URL is
 * stored as the user's Better Auth `image` or a menu item's `image`.
 */

export const IMGBB_API_KEY = (process.env.NEXT_PUBLIC_IMGBB_API_KEY ?? "").trim();
export const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";

/** 5 MB keeps uploads fast and well within ImgBB's limits. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Alias kept for the profile photo upload flow. */
export const MAX_PROFILE_IMAGE_BYTES = MAX_IMAGE_BYTES;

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

/** Returns an error message when `file` is not an acceptable image. */
export function validateImageFile(file: File): string | null {
  if (
    !(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)
  ) {
    return "Please choose a JPG, PNG, WEBP or GIF image.";
  }
  if (file.size <= 0) {
    return "That image appears to be empty. Please choose another file.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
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

export interface ImgBbUploadOptions {
  signal?: AbortSignal;
  /**
   * Called with upload progress from 0 to 100 while the file is sent to
   * ImgBB. Uses XMLHttpRequest so real upload progress events are available.
   */
  onProgress?: (percent: number) => void;
}

interface ImgBbUploadResult {
  status: number;
  responseText: string;
}

function uploadWithProgress(
  body: FormData,
  options: ImgBbUploadOptions
): Promise<ImgBbUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const { signal, onProgress } = options;
    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener("abort", handleAbort);
    };
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const abortError = () =>
      new DOMException("The operation was aborted.", "AbortError");

    const handleAbort = () => {
      xhr.abort();
    };

    xhr.open(
      "POST",
      `${IMGBB_UPLOAD_URL}?key=${encodeURIComponent(IMGBB_API_KEY)}`
    );

    xhr.upload.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable || event.total <= 0) return;
      const percent = Math.round((event.loaded / event.total) * 100);
      onProgress(Math.max(0, Math.min(100, percent)));
    };

    xhr.onload = () => {
      finish(() => {
        onProgress?.(100);
        resolve({ status: xhr.status, responseText: xhr.responseText ?? "" });
      });
    };
    xhr.onerror = () => {
      finish(() =>
        reject(
          new ImgBbError(
            "Couldn't reach ImgBB. Check your internet connection and try again."
          )
        )
      );
    };
    xhr.onabort = () => {
      finish(() => reject(abortError()));
    };

    if (signal?.aborted) {
      finish(() => reject(abortError()));
      return;
    }
    signal?.addEventListener("abort", handleAbort, { once: true });

    try {
      xhr.send(body);
    } catch {
      finish(() =>
        reject(
          new ImgBbError(
            "Couldn't reach ImgBB. Check your internet connection and try again."
          )
        )
      );
    }
  });
}

/**
 * Upload an image file to ImgBB and resolve with the hosted image URL.
 * Throws {@link ImgBbError} with a user-friendly message on failure.
 */
export async function uploadImageToImgBB(
  file: File,
  options: ImgBbUploadOptions = {}
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new ImgBbError(validationError);

  if (!IMGBB_API_KEY) {
    throw new ImgBbError(
      "Image uploads aren't configured yet. Add NEXT_PUBLIC_IMGBB_API_KEY to your environment and try again."
    );
  }

  if (options.signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }

  options.onProgress?.(0);

  const formData = new FormData();
  formData.append("image", file);

  const { status, responseText } = await uploadWithProgress(formData, options);

  let payload: ImgBbUploadResponse | null = null;
  try {
    payload = responseText
      ? (JSON.parse(responseText) as ImgBbUploadResponse)
      : null;
  } catch {
    payload = null;
  }

  const hostedUrl = payload?.data?.url ?? payload?.data?.image?.url;

  if (
    status < 200 ||
    status >= 300 ||
    payload?.success === false ||
    typeof hostedUrl !== "string" ||
    !hostedUrl
  ) {
    const apiMessage =
      typeof payload?.error?.message === "string"
        ? payload.error.message.trim()
        : "";
    throw new ImgBbError(
      apiMessage
        ? `ImgBB couldn't upload that image: ${apiMessage}`
        : "ImgBB couldn't upload that image. Please try again."
    );
  }

  return hostedUrl;
}
