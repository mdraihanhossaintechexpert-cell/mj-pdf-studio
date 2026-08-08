import JSZip from "jszip";
import { downloadBlob } from "@/lib/utils/downloadFile";

export interface ZipEntry {
  name: string;
  data: Uint8Array | Blob;
}

export async function downloadAsZip(
  entries: ZipEntry[],
  zipFileName: string
): Promise<void> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.name, entry.data);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, zipFileName);
}
