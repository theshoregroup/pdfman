export interface FileWithPath {
  file: File;
  relativePath: string;
}

/**
 * Process files from a FileList, preserving directory structure when possible
 */
export async function processFileList(
  files: FileList
): Promise<FileWithPath[]> {
  const result: FileWithPath[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    // For webkitdirectory, the file.webkitRelativePath is available
    const relativePath =
      "webkitRelativePath" in file && file.webkitRelativePath
        ? file.webkitRelativePath
        : file.name;
    result.push({ file, relativePath });
  }

  return result;
}

/**
 * Process DataTransferItemList from drag and drop, traversing directories
 */
export async function processDataTransferItems(
  items: DataTransferItemList
): Promise<FileWithPath[]> {
  const result: FileWithPath[] = [];
  const entries: FileSystemEntry[] = [];

  // Collect all entries
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === "file") {
      const entry = item.webkitGetAsEntry();
      if (entry) {
        entries.push(entry);
      }
    }
  }

  // Process entries recursively
  for (const entry of entries) {
    await processEntry(entry, "", result);
  }

  return result;
}

async function processEntry(
  entry: FileSystemEntry,
  basePath: string,
  result: FileWithPath[]
): Promise<void> {
  const fullPath = basePath ? `${basePath}/${entry.name}` : entry.name;

  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    const file = await new Promise<File>((resolve, reject) => {
      fileEntry.file(resolve, reject);
    });
    result.push({ file, relativePath: fullPath });
  } else if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const reader = dirEntry.createReader();
    const entries: FileSystemEntry[] = [];

    // Read directory entries (may need multiple reads)
    const readEntries = (): Promise<void> =>
      new Promise((resolve, reject) => {
        reader.readEntries((newEntries) => {
          if (newEntries.length === 0) {
            resolve();
          } else {
            entries.push(...newEntries);
            readEntries().then(resolve).catch(reject);
          }
        }, reject);
      });

    await readEntries();

    // Process all entries in this directory
    for (const subEntry of entries) {
      await processEntry(subEntry, fullPath, result);
    }
  }
}

/**
 * Filter files to only PDFs
 */
export function filterPDFs(files: FileWithPath[]): FileWithPath[] {
  return files.filter(
    ({ file }) =>
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
  );
}

/**
 * Get the base name of a file (without extension)
 */
export function getBaseName(filePath: string): string {
  const fileName = filePath.split("/").pop() || filePath;
  return fileName.replace(/\.[^/.]+$/, "");
}

/**
 * Get the directory path from a file path
 */
export function getDirectoryPath(filePath: string): string {
  const parts = filePath.split("/");
  parts.pop(); // Remove filename
  return parts.join("/");
}
