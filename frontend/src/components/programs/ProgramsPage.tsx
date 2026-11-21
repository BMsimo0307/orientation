"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Search, Filter, Heart, Scale, Loader2 } from "lucide-react";
import { usePrograms, useDomains, useLevels, useCities, useFavorites, useAddFavorite, useRemoveFavorite } from "@/hooks/usePrograms";
import { useAuthStore } from "@/hooks/useAuth";
import { ProgramCard } from "./ProgramCard";
import { ProgramFilters } from "./ProgramFilters";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

export function ProgramsPage() {
  const t = useTranslations("programs");
  const [filters, setFilters] = useState({
    q: "",
    domain: "",
    level: "",
    city: "",
    language: "",
    admission_type: "",
  });
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { user } = useAuthStore();
  const { data: favorites = [] } = useFavorites();
  const favoriteIds = new Set(favorites.map((f) => f.program_id));

  const { data: programs = [], isLoading, error, refetch } = usePrograms(filters);
  const { data: domains = [] } = useDomains();
  const { data: levels = [] } = useLevels();
  const { data: cities = [] } = useCities();

  const handleFilterChange = useCallback((newFilters: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({
      q: "",
      domain: "",
      level: "",
      city: "",
      language: "",
      admission_type: "",
    });
  }, []);

  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();

  const handleFavoriteToggle = (id: number, isFav: boolean) => {
    if (!user) {
      // Could redirect to login or show toast
      return;
    }
    if (isFav) {
      removeFavorite.mutate(id);
    } else {
      addFavorite.mutate(id);
    }
  };

  const handleCompare = (id: number) => {
    // This would be handled by a compare store/context
    console.log("Add to compare:", id);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <ProgramFilters
          filters={filters}
          onChange={handleFilterChange}
          onClear={handleClearFilters}
          domains={domains}
          levels={levels}
          cities={cities}
          isLoading={true}
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} variant="rectangular" className="aspect-[4/3]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="text-center py-12">
        <Search className="h-12 w-12 mx-auto text-surface-400 mb-4" />
        <h3 className="text-lg font-medium text-surface-900 dark:text-surface-100 mb-2">
          {t("no_results")}
        </h3>
        <p className="text-surface-500 dark:text-surface-400 mb-4">{t("try_different")}</p>
        <Button variant="outline" onClick={handleClearFilters}>
          <Filter className="h-4 w-4" />
          {t("clear")}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <ProgramFilters
        filters={filters}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
        domains={domains}
        levels={levels}
        cities={cities}
      />

      <div className="flex items-center justify-between">
        <p className="text-sm text-surface-500 dark:text-surface-400">
          {programs.length} {t("program_card").includes("result") ? "résultats" : "filières trouvées"}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "grid" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("grid")}
            aria-label="Vue grille"
          >
            <div className="grid grid-cols-2 gap-1 w-5 h-5">
              <div className="bg-current/50 rounded" />
              <div className="bg-current/50 rounded" />
              <div className="bg-current/50 rounded" />
              <div className="bg-current/50 rounded" />
            </div>
          </Button>
          <Button
            variant={viewMode === "list" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("list")}
            aria-label="Vue liste"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </Button>
        </div>
      </div>

      {viewMode === "grid" ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {programs.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              isFavorite={favoriteIds.has(program.id)}
              onFavoriteToggle={handleFavoriteToggle}
              onCompare={handleCompare}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {programs.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              variant="compact"
              isFavorite={favoriteIds.has(program.id)}
              onFavoriteToggle={handleFavoriteToggle}
              onCompare={handleCompare}
            />
          ))}
        </div>
      )}

      {programs.length === 0 && !isLoading && (
        <Card className="text-center py-12">
          <Search className="h-12 w-12 mx-auto text-surface-400 mb-4" />
          <h3 className="text-lg font-medium text-surface-900 dark:text-surface-100 mb-2">
            {t("no_results")}
          </h3>
          <p className="text-surface-500 dark:text-surface-400 mb-4">{t("try_different")}</p>
          <Button variant="outline" onClick={handleClearFilters}>
            <Filter className="h-4 w-4" />
            {t("clear")}
          </Button>
        </Card>
      )}
    </div>
  );
}