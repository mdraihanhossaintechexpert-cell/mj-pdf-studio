"use client";

import { useCallback, useState } from "react";
import { useDropzone, Accept, FileRejection } from "react-dropzone";

interface UseDropzoneUploadOptions {
  accept?: Accept;
  multiple?: boolean;
  maxSizeBytes?: number;
  onFilesAccepted: (files: File[]) => void;
}

export function useDropzoneUpload({
  accept,
  multiple = false,
  maxSizeBytes,
  onFilesAccepted,
}: UseDropzoneUploadOptions) {
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (accepted: File[], rejections: FileRejection[]) => {
      setError(null);
      if (rejections.length > 0) {
        const first = rejections[0];
        const message = first.errors[0]?.message ?? "File was rejected.";
        setError(message);
        return;
      }
      if (accepted.length > 0) {
        onFilesAccepted(accepted);
      }
    },
    [onFilesAccepted]
  );

  const dropzone = useDropzone({
    onDrop,
    accept,
    multiple,
    maxSize: maxSizeBytes,
  });

  return { ...dropzone, error };
}
