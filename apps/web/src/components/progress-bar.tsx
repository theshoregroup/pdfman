import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type ProgressBarProps = {
  current: number;
  total: number;
  currentFile?: string;
  currentPage?: number;
  totalPages?: number;
};

export function ProgressBar({
  current,
  total,
  currentFile,
  currentPage,
  totalPages,
}: ProgressBarProps) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Pages processed</span>
            <span>
              {current} / {total}
            </span>
          </div>
          <Progress value={percentage} />
          <p className="text-center text-muted-foreground text-xs">
            {percentage}%
          </p>
        </div>

        {currentFile ? (
          <div className="space-y-1 text-sm">
            <p className="font-medium">Current file:</p>
            <p className="truncate text-muted-foreground">{currentFile}</p>
            {currentPage !== undefined && totalPages !== undefined && (
              <p className="text-muted-foreground text-xs">
                Page {currentPage} of {totalPages}
              </p>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
