"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Plus, X, Trash2, Scale, Loader2 } from "lucide-react";
import { usePrograms } from "@/hooks/usePrograms";
import { useComparison } from "@/hooks/useCompatibility";
import { useAuthStore } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { Input } from "@/components/ui/Input";
import { cn, getCompatibilityColor, getCompatibilityLabel } from "@/lib/utils";
import type { ComparisonItem } from "@/lib/api";

const CRITERIA = [
  { key: "name", label: "compare.criteria.name", width: "w-48" },
  { key: "institution", label: "compare.criteria.institution", width: "w-40" },
  { key: "city", label: "compare.criteria.city", width: "w-32" },
  { key: "domain", label: "compare.criteria.domain", width: "w-32" },
  { key: "level", label: "compare.criteria.level", width: "w-28" },
  { key: "degree", label: "compare.criteria.degree", width: "w-36" },
  { key: "duration_years", label: "compare.criteria.duration", width: "w-24" },
  { key: "language", label: "compare.criteria.language", width: "w-28" },
  { key: "admission_type", label: "compare.criteria.admission", width: "w-32" },
  { key: "tuition_fees", label: "compare.criteria.tuition", width: "w-36" },
  { key: "compatibility", label: "compare.criteria.compatibility", width: "w-32" },
  { key: "description", label: "compare.criteria.description", width: "w-64" },
  { key: "career_prospects", label: "compare.criteria.career", width: "w-64" },
  { key: "skills_interest", label: "compare.criteria.skills", width: "w-64" },
  { key: "admission_criteria", label: "compare.criteria.criteria", width: "w-64" },
];

const ADMISSION_LABELS: Record<string, string> = {
  sur_candidature: "Sur candidature",
  concours: "Concours",
  parcours_choisi: "Parcours choisi",
};

const LEVEL_LABELS: Record<string, string> = {
  licence: "Licence",
  master: "Master",
  doctorat: "Doctorat",
  ingenieur: "Ingénieur",
  bts_dut: "BTS/DUT",
};

export function ComparePage() {
  const t = useTranslations("compare");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { user } = useAuthStore();
  const { data: allPrograms = [] } = usePrograms({ limit: 200 });
  const { data: comparison = [], isLoading, error } = useComparison(selectedIds);

  const availablePrograms = allPrograms.filter((p) => !selectedIds.includes(p.id));
  const filteredPrograms = searchQuery
    ? availablePrograms.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.institution_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : availablePrograms.slice(0, 50);

  const addProgram = useCallback((id: number) => {
    if (selectedIds.length >= 5) return;
    setSelectedIds((prev) => [...prev, id]);
    setShowAddModal(false);
    setSearchQuery("");
  }, [selectedIds.length]);

  const removeProgram = useCallback((id: number) => {
    setSelectedIds((prev) => prev.filter((pid) => pid !== id));
  }, []);

  const clearAll = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const getValue = (item: ComparisonItem, key: string): string => {
    switch (key) {
      case "institution":
        return item.institution?.name || "—";
      case "city":
        return item.institution?.city || "—";
      case "duration_years":
        return `${item.duration_years} ${t("criteria.duration").split(" ")[1] || "ans"}`;
      case "admission_type":
        return ADMISSION_LABELS[item.admission_type] || item.admission_type;
      case "level":
        return LEVEL_LABELS[item.level] || item.level;
      case "compatibility":
        const level = item.compatibility?.level || "—";
        const score = item.compatibility?.score
          ? `${Math.round(item.compatibility.score * 100)}%`
          : "—";
        return `${getCompatibilityLabel(level, t)} (${score})`;
      default:
        const value = (item as any)[key];
        return value || "—";
    }
  };

  const getCompatibilityBadge = (item: ComparisonItem) => {
    const level = item.compatibility?.level?.toLowerCase() || "";
    if (!level) return null;
    return (
      <Badge
        variant={level === "high" || level === "élevé" ? "success" : level === "medium" || level === "moyen" ? "warning" : "default"}
        className="whitespace-nowrap"
      >
        {getCompatibilityLabel(level, t)} {item.compatibility?.score ? `(${Math.round(item.compatibility.score * 100)}%)` : ""}
      </Badge>
    );
  };

  if (selectedIds.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">{t("title")}</h1>
            <p className="text-surface-500 dark:text-surface-400 mt-1">{t("subtitle")}</p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {t("add_program")}
          </Button>
        </div>

        <Card className="text-center py-16">
          <Scale className="h-16 w-16 mx-auto text-surface-300 dark:text-surface-600 mb-4" />
          <h3 className="text-lg font-medium text-surface-900 dark:text-surface-100 mb-2">{t("empty")}</h3>
          <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-md mx-auto">{t("empty_hint")}</p>
          <Button onClick={() => setShowAddModal(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            {t("add_program")}
          </Button>
        </Card>

        <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title={t("add_program")} size="lg">
          <div className="space-y-4">
            <Input
              placeholder="Rechercher une filière..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-md"
            />
            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredPrograms.map((program) => (
                <button
                  key={program.id}
                  onClick={() => addProgram(program.id)}
                  className="w-full text-left p-4 rounded-xl border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-surface-900 dark:text-surface-100">{program.name}</p>
                    <p className="text-sm text-surface-500 dark:text-surface-400">{program.institution_name} — {program.institution_city}</p>
                  </div>
                  <Plus className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                </button>
              ))}
              {filteredPrograms.length === 0 && (
                <p className="text-center text-surface-500 dark:text-surface-400 py-8">
                  {searchQuery ? "Aucun résultat" : "Toutes les filières sont déjà sélectionnées"}
                </p>
              )}
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with selected programs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">{t("title")}</h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1">
            {selectedIds.length}/5 {t("subtitle").toLowerCase()}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {selectedIds.map((id) => {
              const program = comparison.find((c) => c.id === id);
              return (
                <span
                  key={id}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 text-sm"
                >
                  <span className="font-medium truncate max-w-[150px]">{program?.name || "Chargement..."}</span>
                  <button
                    onClick={() => removeProgram(id)}
                    className="text-surface-400 hover:text-red-500 transition-colors"
                    aria-label={t("remove")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              );
            })}
          </div>
          {selectedIds.length < 5 && (
            <Button onClick={() => setShowAddModal(true)} variant="outline" size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" />
              {t("add_program")}
            </Button>
          )}
          {selectedIds.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAll} className="text-surface-500 hover:text-red-500">
              <Trash2 className="h-4 w-4" />
              {t("clear_all")}
            </Button>
          )}
        </div>
      </div>

      {/* Comparison table */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-8">
            <div className="flex items-center justify-center gap-2 py-12">
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              <span className="text-surface-500">{t("loading") || "Chargement..."}</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">Erreur de chargement</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px]">
              <thead>
                <tr className="bg-surface-50 dark:bg-surface-800/50 border-b border-surface-200 dark:border-surface-700">
                  <th className="w-48 px-4 py-3 text-left text-sm font-semibold text-surface-700 dark:text-surface-300 sticky left-0 z-10">
                    {t("criteria.name")}
                  </th>
                  {comparison.map((item) => (
                    <th key={item.id} className="px-4 py-3 text-left text-sm font-semibold text-surface-700 dark:text-surface-300 sticky left-0 z-10">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate max-w-[180px]">{item.name}</span>
                        <button
                          onClick={() => removeProgram(item.id)}
                          className="text-surface-400 hover:text-red-500 p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800"
                          aria-label={t("remove")}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                        {item.institution?.name} — {item.institution?.city}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CRITERIA.map((criterion, index) => (
                  <tr
                    key={criterion.key}
                    className={cn(
                      "border-b border-surface-100 dark:border-surface-800",
                      index % 2 === 0 && "bg-surface-50/50 dark:bg-surface-800/50"
                    )}
                  >
                    <td className={cn("px-4 py-3 text-sm font-medium text-surface-700 dark:text-surface-300 sticky left-0 z-10 bg-white dark:bg-surface-900", criterion.width)}>
                      {t(criterion.label)}
                    </td>
                    {comparison.map((item) => (
                      <td key={item.id} className={cn("px-4 py-3 text-sm text-surface-600 dark:text-surface-400 max-w-xs truncate", criterion.width)}>
                        {criterion.key === "compatibility" ? (
                          getCompatibilityBadge(item)
                        ) : (
                          getValue(item, criterion.key)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add program modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title={t("add_program")} size="lg">
        <div className="space-y-4">
          <Input
            placeholder="Rechercher une filière..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-md"
          />
          <div className="max-h-96 overflow-y-auto space-y-2">
            {filteredPrograms.map((program) => (
              <button
                key={program.id}
                onClick={() => addProgram(program.id)}
                className="w-full text-left p-4 rounded-xl border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-medium text-surface-900 dark:text-surface-100">{program.name}</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">{program.institution_name} — {program.institution_city}</p>
                </div>
                <Plus className="h-5 w-5 text-brand-600 dark:text-brand-400" />
              </button>
            ))}
            {filteredPrograms.length === 0 && (
              <p className="text-center text-surface-500 dark:text-surface-400 py-8">
                {searchQuery ? "Aucun résultat" : "Toutes les filières sont déjà sélectionnées"}
              </p>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}