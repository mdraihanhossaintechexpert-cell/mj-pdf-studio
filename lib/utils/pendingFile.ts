let pendingFile: File | null = null;

export function setPendingFile(file: File): void {
  pendingFile = file;
}

export function consumePendingFile(): File | null {
  const file = pendingFile;
  pendingFile = null;
  return file;
}
