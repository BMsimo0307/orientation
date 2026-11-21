"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { GraduationCap, Scale, MessageSquareText, Search, Sparkles, BookOpen } from "lucide-react";

export default function HomePage() {
  const t = useTranslations("home");

  return (
    <div className="space-y-12 py-6">
      {/* Hero Section */}
      <section className="text-center space-y-6 max-w-3xl mx-auto pt-8 pb-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 text-sm font-medium">
          <Sparkles className="h-4 w-4" />
          <span>Plateforme intelligente d'orientation</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-surface-900 dark:text-surface-100">
          {t("hero_title")}
        </h1>
        <p className="text-lg text-surface-600 dark:text-surface-300 leading-relaxed">
          {t("hero_subtitle")}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Link href="/programs">
            <Button size="lg" className="w-full sm:w-auto gap-2">
              <Search className="h-5 w-5" />
              {t("cta_search")}
            </Button>
          </Link>
          <Link href="/chat">
            <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2">
              <MessageSquareText className="h-5 w-5" />
              {t("cta_chat")}
            </Button>
          </Link>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
        <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-2xl bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center text-brand-600 dark:text-brand-400">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100">Catalogue de Filières</h2>
          <p className="text-surface-600 dark:text-surface-400 text-sm leading-relaxed">
            Explorez plus de 30 filières universitaires détaillées : débouchés, critères d'admission, villes et universités.
          </p>
          <Link href="/programs" className="text-brand-600 dark:text-brand-400 text-sm font-medium inline-flex items-center hover:underline pt-2">
            Voir les filières &rarr;
          </Link>
        </Card>

        <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-2xl bg-accent-100 dark:bg-accent-900/40 flex items-center justify-center text-accent-600 dark:text-accent-400">
            <Scale className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100">Comparateur Intelligent</h2>
          <p className="text-surface-600 dark:text-surface-400 text-sm leading-relaxed">
            Comparez jusqu'à 5 formations côte à côte selon vos critères : diplôme, ville, débouchés et score de compatibilité.
          </p>
          <Link href="/compare" className="text-brand-600 dark:text-brand-400 text-sm font-medium inline-flex items-center hover:underline pt-2">
            Comparer des filières &rarr;
          </Link>
        </Card>

        <Card className="p-6 space-y-4 hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <MessageSquareText className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100">Chatbot RAG</h2>
          <p className="text-surface-600 dark:text-surface-400 text-sm leading-relaxed">
            Posez vos questions en français, arabe ou anglais. L'assistant répond avec des sources précises et vérifiées.
          </p>
          <Link href="/chat" className="text-brand-600 dark:text-brand-400 text-sm font-medium inline-flex items-center hover:underline pt-2">
            Poser une question &rarr;
          </Link>
        </Card>
      </section>
    </div>
  );
}
