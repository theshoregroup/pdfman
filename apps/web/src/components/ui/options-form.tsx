import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PDFRenderOptions } from "@/lib/pdf";

export interface ConversionOptions extends PDFRenderOptions {
  preserveStructure: boolean;
}

interface OptionsFormProps {
  options: ConversionOptions;
  onOptionsChange: (options: ConversionOptions) => void;
  disabled?: boolean;
}

export function OptionsForm({
  options,
  onOptionsChange,
  disabled,
}: OptionsFormProps) {
  const updateOption = <K extends keyof ConversionOptions>(
    key: K,
    value: ConversionOptions[K]
  ) => {
    onOptionsChange({ ...options, [key]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Conversion Options</CardTitle>
        <CardDescription>
          Configure how PDFs are converted to images
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="format">Image Format</Label>
          <Select
            disabled={disabled}
            onValueChange={(value: ConversionOptions["format"]) =>
              updateOption("format", value)
            }
            value={options.format}
          >
            <SelectTrigger className="w-full" id="format">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="png">PNG</SelectItem>
              <SelectItem value="jpeg">JPEG</SelectItem>
              <SelectItem value="webp">WebP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {options.format !== "png" && (
          <div className="space-y-2">
            <Label htmlFor="quality">
              Quality: {Math.round((options.quality ?? 0.92) * 100)}%
            </Label>
            <Input
              disabled={disabled}
              id="quality"
              max="1"
              min="0.1"
              onChange={(e) =>
                updateOption("quality", Number.parseFloat(e.target.value))
              }
              step="0.01"
              type="range"
              value={options.quality ?? 0.92}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="scale">Scale: {options.scale}x</Label>
          <Input
            disabled={disabled}
            id="scale"
            max="3"
            min="0.5"
            onChange={(e) =>
              updateOption("scale", Number.parseFloat(e.target.value))
            }
            step="0.1"
            type="range"
            value={options.scale}
          />
          <p className="text-muted-foreground text-xs">
            Higher scale produces better quality but larger files
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
