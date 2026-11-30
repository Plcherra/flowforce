import { ReactNode, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "@/lib/router-adapter";
import { BottomIconNav } from "@/app-shell/navigation/bottomNav/BottomIconNav";
import { TopNavbar } from "@/app-shell/layout/TopNavbar";
import { LoadingSpinner } from "@/components/ui/loading-states";
import ErrorBoundary from "@/components/ui/error-boundary";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { appEnv } from "@/lib/env";
import { TenantSetupRequired } from "@/app-shell/tenant/TenantSetupRequired";
import { useMobilePushNotifications } from "@/hooks/useMobilePushNotifications";
import { MobileOfflineQueueStatus } from "@/app-shell/mobile/MobileOfflineQueueStatus";
import { MobilePushPermissionPrompt } from "@/app-shell/mobile/MobilePushPermissionPrompt";
import { CompanyThemeSync } from "@/app-shell/theme/CompanyThemeSync";
import { IdleSessionGuard } from "@/app-shell/auth/IdleSessionGuard";
import { EmployeeAvailabilityOnboarding } from "@/features/onboarding/components/EmployeeAvailabilityOnboarding";
import { PackRouteGuard } from "@/app-shell/guards/PackRouteGuard";

interface AppShellProps {
  children?: ReactNode;
}

function WorkspaceLoadingState({ text }: { text: string }) {
  return (
    <div className="app-viewport flex w-full flex-col overflow-hidden bg-background">
      <div className="flex flex-1 min-h-0 items-center justify-center overflow-y-auto">
        <LoadingSpinner text={text} />
      </div>
    </div>
  );
}

export default function AppShell({ children }: AppShellProps) {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const profileState = useProfile();
  const resolvedProfile = profileState.profile;
  const companyId =
    resolvedProfile?.companyId ?? resolvedProfile?.company_id ?? null;

  useMobilePushNotifications({
    userId: user?.id,
    companyId: companyId ?? undefined,
  });

  if (authLoading || !user) {
    return <WorkspaceLoadingState text={t("shell.preparingWorkspace")} />;
  }

  if (!profileState.isReady || profileState.loading) {
    return <WorkspaceLoadingState text={t("shell.loadingProfile")} />;
  }

  if (!companyId || resolvedProfile?.isPlaceholder) {
    return <TenantSetupRequired profileState={profileState} />;
  }

  return (
    <div className="app-viewport flex min-h-0 w-full flex-col overflow-hidden">
      <CompanyThemeSync />
      <IdleSessionGuard />

      <header className="flex h-12 shrink-0 items-center border-b border-primary/20 bg-background/95 px-2 backdrop-blur-sm md:px-4">
        <TopNavbar />
      </header>

      <main className="bottom-icon-nav-pad min-h-0 flex-1 overflow-y-auto">
        <MobilePushPermissionPrompt userId={user.id} />
        <div className="px-4 pt-4">
          <EmployeeAvailabilityOnboarding />
        </div>
        <MobileOfflineQueueStatus />
        <ErrorBoundary showDetails={appEnv.DEV}>
          <Suspense
            fallback={
              <div className="p-6">
                <LoadingSpinner text={t("shell.loadingPage")} />
              </div>
            }
          >
            <PackRouteGuard>{children || <Outlet />}</PackRouteGuard>
          </Suspense>
        </ErrorBoundary>
      </main>
      <BottomIconNav />
    </div>
  );
}
