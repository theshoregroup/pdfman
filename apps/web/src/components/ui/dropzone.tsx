import { File as FileIcon, Folder, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { FileWithPath } from "@/lib/files";
import { cn } from "@/lib/utils";

type DropzoneProps = {
  onFilesSelected: (files: FileWithPath[]) => void;
  disabled?: boolean;
};

export function Dropzone({ onFilesSelected, disabled }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) {
      return;
    }

    const { items } = e.dataTransfer;
    if (items.length > 0) {
      try {
        const { processDataTransferItems } = await import("@/lib/files");
        const files = await processDataTransferItems(items);
        onFilesSelected(files);
      } catch (error) {
        console.error("Error processing dropped files:", error);
        // Fallback to files API
        const files = Array.from(e.dataTransfer.files).map((file) => ({
          file,
          relativePath: file.name,
        }));
        onFilesSelected(files);
      }
    }
  };

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const { processFileList } = await import("@/lib/files");
      const processed = await processFileList(files);
      onFilesSelected(processed);
    }
    e.target.value = ""; // Reset input
  };

  const handleFolderInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const { processFileList } = await import("@/lib/files");
      const processed = await processFileList(files);
      onFilesSelected(processed);
    }
    e.target.value = ""; // Reset input
  };

  const isWebkitDirectorySupported =
    "webkitdirectory" in document.createElement("input");

  return (
    <Card>
      <CardContent className="p-8">
        {/** biome-ignore lint/a11y/noNoninteractiveElementInteractions: We are using the div as a container for the drag and drop functionality */}
        {/** biome-ignore lint/a11y/noStaticElementInteractions: see above */}
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed p-8 transition-colors",
            isDragging === true && disabled !== true
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25",
            disabled === true ? "cursor-not-allowed opacity-50" : ""
          )}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <Upload className="size-12 text-muted-foreground" />
            <div>
              <p className="font-medium text-lg">Drop PDFs here</p>
              <p className="text-muted-foreground text-sm">
                or use the buttons below to select files or folders
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <Button
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              type="button"
              variant="outline"
            >
              <FileIcon className="size-4" />
              Select Files
            </Button>
            {isWebkitDirectorySupported ? (
              <Button
                disabled={disabled}
                onClick={() => folderInputRef.current?.click()}
                type="button"
                variant="outline"
              >
                <Folder className="size-4" />
                Select Folder
              </Button>
            ) : null}
          </div>

          <input
            accept=".pdf,application/pdf"
            className="hidden"
            disabled={disabled}
            multiple
            onChange={handleFileInputChange}
            ref={fileInputRef}
            type="file"
          />
          {isWebkitDirectorySupported ? (
            <input
              accept=".pdf,application/pdf"
              className="hidden"
              disabled={disabled}
              onChange={handleFolderInputChange}
              ref={folderInputRef}
              type="file"
              {...({
                webkitdirectory: "",
              } as React.InputHTMLAttributes<HTMLInputElement>)}
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
