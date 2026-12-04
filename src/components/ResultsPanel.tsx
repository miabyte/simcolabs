import { useState } from 'react';
import { Clock, Package } from 'lucide-react';
import { translateBuildingName } from '../data/buildingTranslations';
import { interpolate, type TranslationStrings } from '../data/translations';
import type {
  CalculationResult,
  LanguageCode,
  MaterialIcons,
  MaterialKey,
} from '../types/simco';
import { formatCurrency, formatDuration, formatQuantity } from '../utils/csv';

interface ResultsPanelProps {
  result: CalculationResult;
  materialIcons: MaterialIcons;
  language: LanguageCode;
  locale: string;
  t: TranslationStrings;
}

const MATERIAL_ORDER: MaterialKey[] = [
  'reinforcedConcrete',
  'bricks',
  'planks',
  'constructionUnits',
];

function MaterialIcon({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded bg-zinc-200/80 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-300">
        <Package className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-[22px] w-[22px] shrink-0 object-contain"
    />
  );
}

export function ResultsPanel({
  result,
  materialIcons,
  language,
  locale,
  t,
}: ResultsPanelProps) {
  const localizedBuildingName = translateBuildingName(
    result.buildingName,
    language
  );
  const rangeSummary =
    result.mode === 'fromLevel1'
      ? interpolate(t.resultsSummaryFrom1, { to: result.toLevel })
      : interpolate(t.resultsSummaryRange, {
          from: result.fromLevel,
          to: result.toLevel,
        });

  return (
    <div
      data-testid="calculation-results"
      className="flex flex-col gap-2.5 sm:gap-4"
    >
      {/* Clean unboxed summary header */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h2 className="text-xs font-semibold text-zinc-600 sm:text-sm dark:text-zinc-300">
          {t.requiredMaterialsTitle}
        </h2>
        <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          <span>{localizedBuildingName}</span>
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          <span className="font-medium text-[#1aa179]">{rangeSummary}</span>
        </p>
      </div>

      {/* 1. Required Materials */}
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        {MATERIAL_ORDER.map((key) => {
          const label = t.materials[key];
          const qty = result.materials[key];
          return (
            <div
              key={key}
              data-testid={`material-${key}`}
              className="flex items-center gap-2 rounded-lg border border-zinc-200/90 bg-zinc-50 px-2.5 py-2 sm:gap-2.5 sm:px-3.5 sm:py-3 dark:border-zinc-600/50 dark:bg-[#323239]"
            >
              <MaterialIcon src={materialIcons[key]} alt={label} />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium leading-tight text-zinc-500 sm:text-xs dark:text-zinc-300">
                  {label}
                </div>
                <div
                  dir="ltr"
                  className="mt-0.5 text-start font-mono text-sm font-semibold text-zinc-900 tabular-nums sm:text-base dark:text-white rtl:text-end"
                >
                  {formatQuantity(qty, locale)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Cost Comparison (2 Side-by-Side Boxes) */}
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        <div
          data-testid="cost-reference"
          className="rounded-lg border border-zinc-200/90 bg-zinc-50 px-3 py-2.5 sm:px-4 sm:py-3.5 dark:border-zinc-600/50 dark:bg-[#323239]"
        >
          <div className="text-[11px] font-medium leading-tight text-zinc-500 sm:text-xs dark:text-zinc-300">
            {t.officialEncyclopediaCost}
          </div>
          <div
            dir="ltr"
            className="mt-1 text-start font-mono text-base font-bold text-zinc-900 tabular-nums sm:text-xl dark:text-white rtl:text-end"
          >
            {formatCurrency(result.referenceCost, locale)}
          </div>
        </div>

        <div
          data-testid="cost-market"
          className="rounded-lg border border-[#1aa179]/40 bg-[#1aa179]/[0.08] px-3 py-2.5 sm:px-4 sm:py-3.5 dark:border-[#1aa179]/50 dark:bg-[#1aa179]/15"
        >
          <div className="text-[11px] font-medium leading-tight text-[#0b493b] sm:text-xs dark:text-[#6ee7b7]">
            {t.estimatedMarketCost}
          </div>
          <div
            dir="ltr"
            className="mt-1 text-start font-mono text-base font-bold text-zinc-900 tabular-nums sm:text-xl dark:text-white rtl:text-end"
          >
            {formatCurrency(result.estimatedMarketCost, locale)}
          </div>
        </div>
      </div>

      {/* 3. Estimated Construction Time */}
      <div
        data-testid="construction-time"
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-zinc-200/90 bg-zinc-50 px-3 py-2.5 sm:px-4 sm:py-3 dark:border-zinc-600/50 dark:bg-[#323239]"
      >
        <div className="flex items-center gap-2">
          <Clock
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[#1aa179]"
          />
          <span className="text-xs font-medium leading-tight text-zinc-600 sm:text-sm dark:text-zinc-300">
            {t.estimatedConstructionTime}
          </span>
        </div>
        <span className="shrink-0 font-mono text-sm font-semibold text-zinc-900 tabular-nums sm:text-base dark:text-white">
          {formatDuration(result.totalHours, t.durationUnits, locale)}
        </span>
      </div>
    </div>
  );
}
