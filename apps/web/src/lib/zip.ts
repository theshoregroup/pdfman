import { zip } from "fflate";

export interface ZipFile {
  path: string;
  data: Uint8Array;
}

/**
 * Create a zip file from an array of files
 */
export async function createZip(files: ZipFile[]): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const fileMap: Record<string, Uint8Array> = {};

    for (const file of files) {
      fileMap[file.path] = file.data;
    }

    zip(fileMap, (err, data) => {
      if (err) {
        reject(err);
      } else if (data) {
        resolve(new Blob([data as BlobPart], { type: "application/zip" }));
      } else {
        reject(new Error("Failed to create zip"));
      }
    });
  });
}

/**
 * Convert a Blob to Uint8Array
 */
export async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Download a blob as a file
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
