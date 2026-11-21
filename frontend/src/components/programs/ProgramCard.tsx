"use client";

import { useTranslations, useLocale } from "next-intl";
import { MapPin, GraduationCap, Globe, Clock, Heart, HeartOff, Scale, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn, getCompatibilityColor, getCompatibilityLabel } from "@/lib/utils";
import type { ProgramResponse, CompatInfo } from "@/lib/api";

interface ProgramCardProps {
  program: ProgramResponse;
  compatibility?: CompatInfo | null;
  onFavoriteToggle?: (id: number, isFavorite: boolean) => void;
  isFavorite?: boolean;
  onCompare?: (id: number) => void;
  showActions?: boolean;
  variant?: "default" | "compact";
}

export function ProgramCard({
  program,
  compatibility,
  onFavoriteToggle,
  isFavorite = false,
  onCompare,
  showActions = true,
  variant = "default",
}: ProgramCardProps) {
  const t = useTranslations("programs.program_card");
  const locale = useLocale();
  const isRTL = locale === "ar";

  const admissionTypeLabels: Record<string, string> = {
    sur_candidature: t("admission_types.sur_candidature"),
    concours: t("admission_types.concours"),
    parcours_choisi: t("admission_types.parcours_choisi"),
  };

  const levelLabels: Record<string, string> = {
    licence: t("levels.licence"),
    master: t("levels.master"),
    doctorat: t("levels.doctorat"),
    ingenieur: t("levels.ingenieur"),
    bts_dut: t("levels.bts_dut"),
  };

  return (
    <Card
      variant="outlined"
      padding={variant === "compact" ? "sm" : "md"}
      className={cn(
        "flex flex-col h-full transition-all duration-300 hover:shadow-card-elevated",
        variant === "compact" && "min-h-[320px]"
      )}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="flex flex-col flex-1">
        {/* Header: Institution + Level */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <Badge variant="outline" className="mb-2">
              {program.institution_name}
            </Badge>
            <h3 className="font-semibold text-surface-900 dark:text-surface-100 truncate">
              {program.name}
            </h3>
          </div>
          {compatibility && (
            <div className="flex flex-col items-end gap-1">
              <div
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-medium",
                  getCompatibilityColor(compatibility.level)
                )}
              >
                {getCompatibilityLabel(compatibility.level, (key) => {
                  const keys = key.split(".");
                  let obj: any = t;
                  for (const k of keys) obj = obj[k];
                  return obj || key;
                })}
              </div>
              <div className="text-xs text-surface-500 dark:text-surface-400">
                {Math.round(compatibility.score * 100)}%
              </div>
            </div>
          )}
        </div>

        {/* Meta badges */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge variant="default" className="gap-1">
            <GraduationCap className="h-3 w-3" />
            {levelLabels[program.level] || program.level}
          </Badge>
          <Badge variant="default" className="gap-1">
            <Globe className="h-3 w-3" />
            {program.language}
          </Badge>
          <Badge variant="outline" className="gap-1">
            <Clock className="h-3 w-3" />
            {program.duration_years} {t("years")}
          </Badge>
          <Badge variant={program.admission_type === "concours" ? "danger" : "info"} className="gap-1">
            {admissionTypeLabels[program.admission_type] || program.admission_type}
          </Badge>
        </div>

        {/* Location */}
        <div className="flex items-center gap-1 text-sm text-surface-500 dark:text-surface-400 mb-3">
          <MapPin className="h-4 w-4 flex-shrink-0" />
          <span className="truncate">{program.institution_city}</span>
        </div>

        {/* Description */}
        {program.description && (
          <p className="text-sm text-surface-600 dark:text-surface-400 line-clamp-3 mb-4 flex-1">
            {program.description}
          </p>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-200 dark:border-surface-700">
            {onFavoriteToggle && (
              <Button
                variant={isFavorite ? "secondary" : "outline"}
                size="sm"
                className="flex-1 sm:flex-initial"
                onClick={() => onFavoriteToggle(program.id, !isFavorite)}
              >
                {isFavorite ? <Heart className="h-4 w-4 fill-current" /> : <HeartOff className="h-4 w-4" />}
                <span>{isFavorite ? t("remove_favorite") : t("add_favorite")}</span>
              </Button>
            )}
            {onCompare && (
              <Button variant="outline" size="sm" className="flex-1 sm:flex-initial" onClick={() => onCompare(program.id)}>
                <Scale className="h-4 w-4" />
                <span>{t("compare")}</span>
              </Button>
            )}
            {program.website && (
              <a
                href={program.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial text-center text-sm text-brand-600 dark:text-brand-400 hover:underline"
              >
                <ExternalLink className="h-4 w-4 inline-block align-middle mr-1" />
                {t("details")}
              </a>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}