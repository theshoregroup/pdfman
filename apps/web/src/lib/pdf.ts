import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist";

// Initialize PDF.js worker
// Use local worker file from public directory (more reliable, works offline)
// Falls back to CDN if local file is not available
if (typeof window !== "undefined") {
  // Worker file is copied to public directory during setup
  // This avoids CORS issues and works offline
  GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
}

export interface PDFRenderOptions {
  format: "png" | "jpeg" | "webp";
  quality?: number; // 0-1, only used for JPEG/WebP
  scale: number; // 0.5-3.0
}

/**
 * Load a PDF document from a File
 */
export async function loadPDF(file: File): Promise<PDFDocumentProxy> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = getDocument({
      data: arrayBuffer,
      // Disable worker to avoid permission issues if needed
      // useWorkerFetch: false,
      // isEvalSupported: false,
    });

    const pdf = await loadingTask.promise;
    return pdf;
  } catch (error) {
    // Provide more helpful error messages
    if (error instanceof Error) {
      if (
        error.message.includes("password") ||
        error.message.includes("encrypted")
      ) {
        throw new Error(
          `PDF "${file.name}" is password-protected or encrypted. Please provide an unlocked version.`
        );
      }
      if (
        error.message.includes("Invalid PDF") ||
        error.message.includes("corrupt")
      ) {
        throw new Error(
          `PDF "${file.name}" appears to be corrupted or invalid.`
        );
      }
      if (
        error.message.includes("permission") ||
        error.message.includes("access")
      ) {
        throw new Error(
          `Permission error reading PDF "${file.name}". The file may be restricted or inaccessible.`
        );
      }
      throw new Error(`Failed to load PDF "${file.name}": ${error.message}`);
    }
    throw error;
  }
}

/**
 * Get the number of pages in a PDF
 */
export async function getPDFPageCount(file: File): Promise<number> {
  const pdf = await loadPDF(file);
  const count = pdf.numPages;
  pdf.destroy();
  return count;
}

/**
 * Render a PDF page to a Blob
 */
export async function renderPDFPage(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  options: PDFRenderOptions
): Promise<Blob> {
  const page: PDFPageProxy = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: options.scale });

  // Create canvas
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Failed to get canvas context");
  }

  // Fill white background for formats that don't support transparency
  if (options.format !== "png") {
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Render PDF page to canvas
  const renderContext = {
    canvasContext: context,
    viewport,
    canvas,
  };

  await page.render(renderContext).promise;

  // Convert canvas to blob
  return new Promise((resolve, reject) => {
    const mimeType = `image/${options.format}`;
    const quality = options.quality ?? 0.92;

    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to convert canvas to blob"));
        }
      },
      mimeType,
      options.format === "png" ? undefined : quality
    );
  });
}

/**
 * Get file extension for the given format
 */
export function getFormatExtension(format: PDFRenderOptions["format"]): string {
  return format === "jpeg" ? "jpg" : format;
}
