import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRightLeft, Calendar } from "lucide-react";
import { ShiftSwapsPanel } from "./ShiftSwapsPanel";
import { TimeOffManagementPanel } from "./TimeOffManagementPanel";
import { useSchedulingRole } from "../hooks/useSchedulingRole";

/**
 * Legacy combined staff management panel for managers.
 * Availability and separate time-off/swap panels are opened contextually.
 */
export function StaffShiftManagement() {
  const { t } = useTranslation();
  const role = useSchedulingRole();

  return (
    <div className="space-y-6" data-testid="team-requests">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("schedule.teamRequests")}</h2>
        <p className="text-muted-foreground">
          {t("schedule.reviewOtherPeopleSShiftSwapsAndTime")}
        </p>
      </div>

      <Tabs defaultValue="timeoff" className="space-y-6">
        <TabsList>
          <TabsTrigger value="swaps" className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            {t("schedule.shiftSwaps")}
          </TabsTrigger>
          <TabsTrigger value="timeoff" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {t("schedule.timeOff")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="swaps" className="space-y-4">
          <ShiftSwapsPanel canApprove={role.canApproveRequests} />
        </TabsContent>

        <TabsContent value="timeoff" className="space-y-4">
          <TimeOffManagementPanel
            canApprove={role.canApproveRequests}
            staffOnly={!role.canApproveRequests}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
