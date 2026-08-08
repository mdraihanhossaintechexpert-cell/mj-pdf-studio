export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadUint8Array(
  data: Uint8Array,
  fileName: string,
  mimeType = "application/pdf"
): void {
  const blob = new Blob([data.buffer.slice(0) as ArrayBuffer], { type: mimeType });
  downloadBlob(blob, fileName);
}
