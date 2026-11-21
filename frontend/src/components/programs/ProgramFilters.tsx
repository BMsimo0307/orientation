"use client";

import { useTranslations } from "next-intl";
import { X, Filter, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

interface ProgramFiltersProps {
  filters: {
    q: string;
    domain: string;
    level: string;
    city: string;
    language: string;
    admission_type: string;
  };
  onChange: (filters: Partial<ProgramFiltersProps["filters"]>) => void;
  onClear: () => void;
  domains: string[];
  levels: string[];
  cities: string[];
  isLoading?: boolean;
}

export function ProgramFilters({
  filters,
  onChange,
  onClear,
  domains,
  levels,
  cities,
  isLoading,
}: ProgramFiltersProps) {
  const t = useTranslations("programs.filters");
  const hasActiveFilters = Object.values(filters).some((v) => v && v !== "");

  return (
    <div className="flex flex-col lg:flex-row gap-4 p-4 bg-white dark:bg-surface-800 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-card-subtle">
      {/* Search input */}
      <div className="flex-1 min-w-[250px]">
        <Input
          placeholder={t("search_placeholder")}
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value })}
          icon={<Filter className="h-4 w-4" />}
          className="max-w-xs"
        />
      </div>

      {/* Domain filter */}
      <Select
        label={t("domain")}
        value={filters.domain}
        onChange={(e) => onChange({ domain: e.target.value })}
        options={[{ value: "", label: t("all") }, ...domains.map((d) => ({ value: d, label: d }))]}
        placeholder={t("all")}
        disabled={isLoading}
      />

      {/* Level filter */}
      <Select
        label={t("level")}
        value={filters.level}
        onChange={(e) => onChange({ level: e.target.value })}
        options={[{ value: "", label: t("all") }, ...levels.map((l) => ({ value: l, label: l }))]}
        placeholder={t("all")}
        disabled={isLoading}
      />

      {/* City filter */}
      <Select
        label={t("city")}
        value={filters.city}
        onChange={(e) => onChange({ city: e.target.value })}
        options={[{ value: "", label: t("all") }, ...cities.map((c) => ({ value: c, label: c }))]}
        placeholder={t("all")}
        disabled={isLoading}
      />

      {/* Language filter */}
      <Select
        label={t("language")}
        value={filters.language}
        onChange={(e) => onChange({ language: e.target.value })}
        options={[
          { value: "", label: t("all") },
          { value: "Français", label: "Français" },
          { value: "Anglais", label: "Anglais" },
          { value: "Arabe", label: "Arabe" },
          { value: "Bilingue", label: "Bilingue" },
        ]}
        placeholder={t("all")}
        disabled={isLoading}
      />

      {/* Admission type filter */}
      <Select
        label={t("admission")}
        value={filters.admission_type}
        onChange={(e) => onChange({ admission_type: e.target.value })}
        options={[
          { value: "", label: t("all") },
          { value: "sur_candidature", label: "Sur candidature" },
          { value: "concours", label: "Concours" },
          { value: "parcours_choisi", label: "Parcours choisi" },
        ]}
        placeholder={t("all")}
        disabled={isLoading}
      />

      {/* Clear filters */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="self-end h-fit gap-1.5 text-surface-500 dark:text-surface-400 hover:text-surface-700 dark:hover:text-surface-200"
        >
          <X className="h-4 w-4" />
          {t("clear")}
        </Button>
      )}
    </div>
  );
}