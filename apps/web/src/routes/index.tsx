import { createFileRoute } from "@tanstack/react-router";
import { Download, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ModeToggle } from "@/components/mode-toggle";
import { type ConversionOptions, OptionsForm } from "@/components/options-form";
import { ProgressBar } from "@/components/progress-bar";
import { Button } from "@/components/ui/button";
import { Dropzone } from "@/components/ui/dropzone";
import type { FileWithPath } from "@/lib/files";
import { filterPDFs, getBaseName, getDirectoryPath } from "@/lib/files";
import { getFormatExtension, loadPDF, renderPDFPage } from "@/lib/pdf";
import { blobToUint8Array, createZip, downloadBlob } from "@/lib/zip";

export const Route = createFileRoute("/")({
  component: HomeComponent,
});

const DEFAULT_OPTIONS: ConversionOptions = {
  format: "png",
  quality: 0.92,
  scale: 2.0,
  preserveStructure: true,
};

function HomeComponent() {
  const [files, setFiles] = useState<FileWithPath[]>([]);
  const [options, setOptions] = useState<ConversionOptions>(DEFAULT_OPTIONS);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({
    current: 0,
    total: 0,
    currentFile: undefined as string | undefined,
    currentPage: undefined as number | undefined,
    totalPages: undefined as number | undefined,
  });
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFilesSelected = (selectedFiles: FileWithPath[]) => {
    const pdfFiles = filterPDFs(selectedFiles);
    if (pdfFiles.length === 0) {
      toast.error("No PDF files found", {
        description: "Please select at least one PDF file.",
      });
      return;
    }
    setFiles(pdfFiles);
    toast.success(`Selected ${pdfFiles.length} PDF file(s)`);
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsProcessing(false);
    setProgress({
      current: 0,
      total: 0,
      currentFile: undefined,
      currentPage: undefined,
      totalPages: undefined,
    });
    toast.info("Conversion cancelled");
  };

  const handleReset = () => {
    handleCancel();
    setFiles([]);
    setOptions(DEFAULT_OPTIONS);
  };

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: acceptable complexity for a conversion function
  const handleConvert = async () => {
    if (files.length === 0) {
      toast.error("No files selected");
      return;
    }

    setIsProcessing(true);
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    try {
      // Pre-scan to get total page count
      let totalPages = 0;
      const pageCounts = new Map<File, number>();

      for (const { file } of files) {
        if (signal.aborted) {
          return;
        }
        try {
          const count = await import("@/lib/pdf").then((m) =>
            m.getPDFPageCount(file)
          );
          pageCounts.set(file, count);
          totalPages += count;
        } catch (error) {
          console.error(`Failed to get page count for ${file.name}:`, error);
          toast.error(`Failed to process ${file.name}`, {
            description:
              error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      setProgress({
        current: 0,
        total: totalPages,
        currentFile: undefined,
        currentPage: undefined,
        totalPages: undefined,
      });

      // Process each PDF
      const zipFiles: Array<{ path: string; data: Uint8Array }> = [];
      let pagesProcessed = 0;

      for (const { file, relativePath } of files) {
        if (signal.aborted) {
          return;
        }

        const pageCount = pageCounts.get(file) ?? 0;
        if (pageCount === 0) {
          continue;
        }

        const baseName = getBaseName(relativePath);
        const dirPath = options.preserveStructure
          ? getDirectoryPath(relativePath)
          : "";
        const ext = getFormatExtension(options.format);

        setProgress((prev) => ({
          ...prev,
          currentFile: file.name,
          totalPages: pageCount,
        }));

        try {
          const pdf = await loadPDF(file);

          for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
            if (signal.aborted) {
              pdf.destroy();
              return;
            }

            setProgress((prev) => ({
              ...prev,
              currentPage: pageNum,
            }));

            const blob = await renderPDFPage(pdf, pageNum, options);
            const data = await blobToUint8Array(blob);

            // Generate output path
            const pageSuffix = `_p${String(pageNum).padStart(3, "0")}`;
            const fileName = `${baseName}${pageSuffix}.${ext}`;
            const outputPath = dirPath ? `${dirPath}/${fileName}` : fileName;

            zipFiles.push({ path: outputPath, data });

            pagesProcessed += 1;
            setProgress((prev) => ({
              ...prev,
              current: pagesProcessed,
            }));
          }

          pdf.destroy();
        } catch (error) {
          console.error(`Failed to process ${file.name}:`, error);
          toast.error(`Failed to process ${file.name}`, {
            description:
              error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      if (signal.aborted) {
        return;
      }

      // Create and download zip
      if (zipFiles.length === 0) {
        toast.error("No images were generated");
        setIsProcessing(false);
        return;
      }

      toast.info("Creating zip file...");
      const zipBlob = await createZip(zipFiles);
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, "-")
        .slice(0, -5);
      const zipName = `converted-images-${timestamp}.zip`;
      downloadBlob(zipBlob, zipName);

      toast.success("Conversion complete!", {
        description: `Generated ${zipFiles.length} image(s) from ${files.length} PDF(s)`,
      });

      setIsProcessing(false);
      setProgress({
        current: 0,
        total: 0,
        currentFile: undefined,
        currentPage: undefined,
        totalPages: undefined,
      });
    } catch (error) {
      console.error("Conversion error:", error);
      toast.error("Conversion failed", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
      setIsProcessing(false);
    }
  };

  const pdfFiles = filterPDFs(files);
  const hasFiles = pdfFiles.length > 0;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-2xl">PDFman</h1>
          <ModeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col overflow-auto">
        {hasFiles || isProcessing ? (
          // Content area when files are selected
          <div className="container mx-auto max-w-4xl flex-1 space-y-6 p-8">
            <Dropzone
              disabled={isProcessing}
              onFilesSelected={handleFilesSelected}
            />

            {hasFiles ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-muted-foreground text-sm">
                    {pdfFiles.length} PDF file(s) selected
                  </p>
                  <Button
                    disabled={isProcessing}
                    onClick={handleReset}
                    size="sm"
                    variant="ghost"
                  >
                    <X className="size-4" />
                    Clear
                  </Button>
                </div>

                <OptionsForm
                  disabled={isProcessing}
                  onOptionsChange={setOptions}
                  options={options}
                />

                {isProcessing ? (
                  <ProgressBar
                    current={progress.current}
                    currentFile={progress.currentFile}
                    currentPage={progress.currentPage}
                    total={progress.total}
                    totalPages={progress.totalPages}
                  />
                ) : null}

                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={isProcessing || pdfFiles.length === 0}
                    onClick={handleConvert}
                  >
                    <Download className="size-4" />
                    {isProcessing ? "Converting..." : "Convert to Images"}
                  </Button>
                  {isProcessing ? (
                    <Button onClick={handleCancel} variant="destructive">
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          // Full-screen hero section when no files selected
          <div className="flex flex-1 flex-col items-center justify-center p-8">
            <div className="w-full max-w-4xl space-y-8">
              {/* Hero Section */}
              <div className="space-y-4 text-center">
                <h2 className="font-bold text-5xl tracking-tight">PDFman</h2>
                <h3 className="font-semibold text-2xl text-muted-foreground">
                  Convert PDFs
                </h3>
                <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                  Transform your PDF files into high-quality images (PNG, JPEG,
                  or WebP) directly in your browser. No uploads, no server, no
                  ads, everything happens locally for your privacy and security.
                </p>
              </div>

              {/* Dropzone */}
              <Dropzone
                disabled={isProcessing}
                onFilesSelected={handleFilesSelected}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
