import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppList } from "@/features/apps-management/components/AppList";
import { CategoryList } from "@/features/apps-management/components/CategoryList";
import { useApps } from "@/features/apps-management/hooks/useApps";
import { useCategories } from "@/features/apps-management/hooks/useCategories";

export function AppsManagementPageComponent() {
  const { t } = useTranslation();
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  const { data: apps, isLoading: appsLoading } = useApps();
  const { data: categories, isLoading: categoriesLoading } = useCategories(
    selectedAppId ?? "",
  );

  const selectedApp = apps?.find((app) => app.id === selectedAppId);

  return (
    <div className="flex h-full">
      <div className="w-1/3 border-r border-white/10">
        <AppList
          apps={apps}
          isLoading={appsLoading}
          selectedAppId={selectedAppId}
          onSelect={setSelectedAppId}
        />
      </div>
      <div className="w-2/3">
        {selectedApp ? (
          <CategoryList
            categories={categories}
            isLoading={categoriesLoading}
            appId={selectedAppId!}
            appName={selectedApp.name}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-brand-muted">{t("manage.noAppSelected")}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AppsManagementPageComponent;
