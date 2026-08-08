export function isPngByBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  );
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

export interface ResizeOptions {
  width?: number;
  height?: number;
  maintainAspect: boolean;
  format: "image/jpeg" | "image/png" | "image/webp";
  quality: number;
}

export async function resizeImageFile(
  file: File,
  options: ResizeOptions
): Promise<Blob> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(dataUrl);
  const originalWidth = img.naturalWidth;
  const originalHeight = img.naturalHeight;

  let targetWidth = options.width ?? originalWidth;
  let targetHeight = options.height ?? originalHeight;

  if (options.maintainAspect) {
    const aspect = originalWidth / originalHeight;
    if (options.width && !options.height) {
      targetWidth = options.width;
      targetHeight = Math.round(options.width / aspect);
    } else if (options.height && !options.width) {
      targetHeight = options.height;
      targetWidth = Math.round(options.height * aspect);
    } else if (options.width && options.height) {
      const targetAspect = options.width / options.height;
      if (targetAspect > aspect) {
        targetHeight = options.height;
        targetWidth = Math.round(options.height * aspect);
      } else {
        targetWidth = options.width;
        targetHeight = Math.round(options.width / aspect);
      }
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to acquire 2D canvas context");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      options.format,
      options.quality
    );
  });
}

export async function compressImageFile(
  file: File,
  quality: number
): Promise<Blob> {
  return resizeImageFile(file, {
    maintainAspect: true,
    format: file.type === "image/png" ? "image/png" : "image/jpeg",
    quality,
  });
}

export function getImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const img = await loadImageElement(reader.result as string);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
