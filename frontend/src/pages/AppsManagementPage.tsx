import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AppList } from "@/features/apps-management/components/AppList";
import { CategoryList } from "@/features/apps-management/components/CategoryList";
import { UserList } from "@/features/apps-management/components/UserList";
import { useApps } from "@/features/apps-management/hooks/useApps";
import { useCategories } from "@/features/apps-management/hooks/useCategories";

export function AppsManagementPageComponent() {
  const { t } = useTranslation();
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"categories" | "users">("categories");

  const { data: apps, isLoading: appsLoading } = useApps();
  const { data: categories, isLoading: categoriesLoading } = useCategories(
    selectedAppId ?? "",
  );

  const selectedApp = apps?.find((app) => app.id === selectedAppId);

  // Reset tab when app changes
  useEffect(() => {
    setActiveTab("categories");
  }, [selectedAppId]);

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
      <div className="w-2/3 flex flex-col">
        {selectedApp ? (
          <>
            {/* Tab switcher */}
            <div className="flex border-b border-white/10 px-4">
              <button
                onClick={() => setActiveTab("categories")}
                className={`px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === "categories"
                    ? "border-b-2 border-brand-cyan text-brand-cyan"
                    : "text-brand-muted hover:text-white"
                }`}
              >
                {t("manage.category.tabTitle", "Categories")}
              </button>
              <button
                onClick={() => setActiveTab("users")}
                className={`px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === "users"
                    ? "border-b-2 border-brand-cyan text-brand-cyan"
                    : "text-brand-muted hover:text-white"
                }`}
              >
                {t("manage.users.title")}
              </button>
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === "categories" ? (
                <CategoryList
                  categories={categories}
                  isLoading={categoriesLoading}
                  appId={selectedAppId!}
                  appName={selectedApp.name}
                />
              ) : (
                <UserList appId={selectedAppId!} />
              )}
            </div>
          </>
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
