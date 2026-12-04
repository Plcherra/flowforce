import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";
import { Link } from "@/lib/router-adapter";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";

export function FormSubmissionsDialogHeader({
  submissionCount,
  onFill,
  onExport,
}: {
  submissionCount: number;
  onFill: () => void;
  onExport: () => void;
}) {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const showExport = submissionCount > 0;

  return (
    <DialogHeader className="shrink-0 space-y-3 border-b bg-background px-4 pb-3 pt-3 pr-12">
      <DialogTitle className="text-left text-lg leading-tight">
        {t("forms.formSubmissions")}
      </DialogTitle>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onFill}>
          {t("forms.fillForm")}
        </Button>
        {showExport ? (
          <Button
            size="sm"
            variant="outline"
            onClick={onExport}
            data-testid="form-submissions-export"
          >
            <Download className="mr-2 h-4 w-4" />
            {t("forms.exportCsv")}
          </Button>
        ) : null}
      </div>
      <DialogDescription className="text-left text-xs leading-relaxed sm:text-sm">
        {isMobile
          ? t("forms.submissionsDialogHintShort")
          : t("forms.submissionsDialogHintDesktop")}{" "}
        <Link to="/app/analytics" className="underline">
          {t("common.analytics")}
        </Link>
      </DialogDescription>
    </DialogHeader>
  );
}