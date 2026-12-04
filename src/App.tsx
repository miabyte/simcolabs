import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Calculator, Loader2, RefreshCw } from 'lucide-react';
import { BuildingSelector } from './components/BuildingSelector';
import { FaqSection } from './components/FaqSection';
import { Header } from './components/Header';
import { ResultsPanel } from './components/ResultsPanel';
import {
  detectBrowserLanguage,
  getLanguageMeta,
  interpolate,
  TRANSLATIONS,
} from './data/translations';
import type {
  BuildingData,
  CalculationMode,
  CalculationResult,
  LanguageCode,
  SimcoDataset,
  ThemeMode,
  ValidationErrorCode,
} from './types/simco';
import { calculateUpgrade, fetchSimcoDataset } from './utils/csv';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('simcolabs_theme');
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function getInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem('simcolabs_lang');
    if (saved && saved in TRANSLATIONS) {
      return saved as LanguageCode;
    }
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined') {
    return detectBrowserLanguage(navigator.languages, navigator.language);
  }
  return 'en';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [language, setLanguage] = useState<LanguageCode>(getInitialLanguage);

  const [dataset, setDataset] = useState<SimcoDataset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedBuildingName, setSelectedBuildingName] = useState<string>('');
  const [mode, setMode] = useState<CalculationMode>('fromLevel1');

  const [targetLevelInput, setTargetLevelInput] = useState<string>('5');
  const [currentLevelInput, setCurrentLevelInput] = useState<string>('1');
  const [desiredLevelInput, setDesiredLevelInput] = useState<string>('5');

  const [result, setResult] = useState<CalculationResult | null>(null);
  const [validationError, setValidationError] =
    useState<ValidationErrorCode | null>(null);

  const langMeta = getLanguageMeta(language);
  const t = TRANSLATIONS[language];

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('simcolabs_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Sync language, RTL direction, and document title
  useEffect(() => {
    const root = document.documentElement;
    root.lang = langMeta.code;
    root.dir = langMeta.dir;
    document.title = t.pageTitle;
  }, [langMeta, t.pageTitle]);

  const handleChangeLanguage = (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem('simcolabs_lang', nextLang);
    } catch {
      // ignore storage errors
    }
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchSimcoDataset();
      setDataset(data);

      const initialBuilding = data.buildings[0];
      setSelectedBuildingName(initialBuilding.name);

      const defaultTarget = Math.min(5, initialBuilding.maxLevel);
      const defaultCurrent = 1;
      const defaultDesired = Math.min(5, initialBuilding.maxLevel);

      setTargetLevelInput(String(defaultTarget));
      setCurrentLevelInput(String(defaultCurrent));
      setDesiredLevelInput(String(defaultDesired));

      const initialOutcome = calculateUpgrade(
        initialBuilding,
        'fromLevel1',
        defaultTarget,
        defaultCurrent,
        defaultDesired
      );
      setResult(initialOutcome.result);
      setValidationError(initialOutcome.error);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedBuilding: BuildingData | null = dataset
    ? (dataset.buildings.find((b) => b.name === selectedBuildingName) ??
      dataset.buildings[0] ??
      null)
    : null;

  const handleSelectBuilding = (building: BuildingData) => {
    setSelectedBuildingName(building.name);
    setValidationError(null);

    const parsedTarget = Number(targetLevelInput);
    const nextTarget =
      Number.isInteger(parsedTarget) &&
      parsedTarget >= 1 &&
      parsedTarget <= building.maxLevel
        ? parsedTarget
        : Math.min(5, building.maxLevel);

    const parsedCurrent = Number(currentLevelInput);
    const nextCurrent =
      Number.isInteger(parsedCurrent) &&
      parsedCurrent >= 1 &&
      parsedCurrent < building.maxLevel
        ? parsedCurrent
        : 1;

    const parsedDesired = Number(desiredLevelInput);
    const nextDesired =
      Number.isInteger(parsedDesired) &&
      parsedDesired > nextCurrent &&
      parsedDesired <= building.maxLevel
        ? parsedDesired
        : Math.min(Math.max(nextCurrent + 1, 5), building.maxLevel);

    setTargetLevelInput(String(nextTarget));
    setCurrentLevelInput(String(nextCurrent));
    setDesiredLevelInput(String(nextDesired));

    const outcome = calculateUpgrade(
      building,
      mode,
      nextTarget,
      nextCurrent,
      nextDesired
    );
    if (outcome.result) {
      setResult(outcome.result);
    }
  };

  const handleModeChange = (nextMode: CalculationMode) => {
    setMode(nextMode);
    setValidationError(null);
    if (!selectedBuilding) return;

    const parsedTarget = Number(targetLevelInput);
    const parsedCurrent = Number(currentLevelInput);
    const parsedDesired = Number(desiredLevelInput);

    const outcome = calculateUpgrade(
      selectedBuilding,
      nextMode,
      parsedTarget,
      parsedCurrent,
      parsedDesired
    );
    if (outcome.result) {
      setResult(outcome.result);
    }
  };

  const handleCalculate = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedBuilding) return;

    const parsedTarget =
      targetLevelInput.trim() === '' ? NaN : Number(targetLevelInput);
    const parsedCurrent =
      currentLevelInput.trim() === '' ? NaN : Number(currentLevelInput);
    const parsedDesired =
      desiredLevelInput.trim() === '' ? NaN : Number(desiredLevelInput);

    const outcome = calculateUpgrade(
      selectedBuilding,
      mode,
      parsedTarget,
      parsedCurrent,
      parsedDesired
    );

    if (outcome.error) {
      setValidationError(outcome.error);
      return;
    }

    setValidationError(null);
    setResult(outcome.result);
  };

  const validationMessage =
    validationError && selectedBuilding
      ? interpolate(t.validation[validationError], {
          max: selectedBuilding.maxLevel,
          maxMinus1: Math.max(1, selectedBuilding.maxLevel - 1),
        })
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F4F5] text-zinc-900 dark:bg-[#27272A] dark:text-zinc-100">
      <Header
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        language={language}
        onChangeLanguage={handleChangeLanguage}
        t={t}
      />

     <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-3 sm:px-6 sm:py-6 lg:py-8">
        <div className="mb-4 text-center sm:mb-6">
          <h1 className="text-lg font-bold tracking-tight text-zinc-900 sm:text-2xl dark:text-white">
            Sim Companies Building Level &amp; Cost Calculator
          </h1>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Calculate required construction materials, Encyclopedia value, live market costs, and build times.
          </p>
        </div>

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-600/50 dark:bg-[#3F3F47]"
          >
            <Loader2 className="h-8 w-8 animate-spin text-[#1aa179]" />
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
              {t.loadingData}
            </p>
          </div>
        )}

        {!isLoading && loadError && (
          <div
            role="alert"
            className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-500/30 dark:bg-[#3F3F47]"
          >
            <AlertCircle className="h-9 w-9 text-red-500" />
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-zinc-900 dark:text-white">
                {t.errorTitle}
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-300">
                {t.errorBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-2 inline-flex h-10 items-center gap-2 rounded-lg bg-[#1aa179] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0b493b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>{t.retryButton}</span>
            </button>
          </div>
        )}

        {!isLoading && !loadError && dataset && selectedBuilding && (
          <>
            {/* Main Calculator Surface (Zero-scroll compact on mobile, balanced 2-column on desktop) */}
            <section
              aria-label="Sim Companies Building Upgrade Calculator"
              className="rounded-2xl border border-zinc-200 bg-white p-3 sm:p-5 lg:p-6 dark:border-zinc-600/50 dark:bg-[#3F3F47]"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-12 lg:gap-7">
                {/* Left Column: Building Selector + Mode + Level Inputs */}
                <form
                  onSubmit={handleCalculate}
                  noValidate
                  className="flex flex-col gap-3 sm:gap-4 lg:col-span-5"
                >
                  <BuildingSelector
                    buildings={dataset.buildings}
                    selectedBuilding={selectedBuilding}
                    onSelectBuilding={handleSelectBuilding}
                    language={language}
                    locale={langMeta.locale}
                    t={t}
                  />

                  {/* Mode Segmented Toggle */}
                  <div
                    role="tablist"
                    aria-label="Calculation mode"
                    className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-[#2C2C32]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'fromLevel1'}
                      onClick={() => handleModeChange('fromLevel1')}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold leading-tight text-balance transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] sm:min-h-[40px] sm:px-3 ${
                        mode === 'fromLevel1'
                          ? 'bg-[#1aa179] text-white shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
                      }`}
                    >
                      {t.modeFromLevel1}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'range'}
                      onClick={() => handleModeChange('range')}
                      className={`min-h-[38px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold leading-tight text-balance transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] sm:min-h-[40px] sm:px-3 ${
                        mode === 'range'
                          ? 'bg-[#1aa179] text-white shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white'
                      }`}
                    >
                      {t.modeSpecificRange}
                    </button>
                  </div>

                  {/* Level Inputs & Primary CTA */}
                  {mode === 'fromLevel1' ? (
                    <div className="flex items-end gap-2 sm:gap-2.5">
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor="target-level-input"
                          className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300"
                        >
                          {interpolate(t.targetLevelLabel, {
                            max: selectedBuilding.maxLevel,
                          })}
                        </label>
                        <input
                          id="target-level-input"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={selectedBuilding.maxLevel}
                          step={1}
                          value={targetLevelInput}
                          onChange={(e) => {
                            setTargetLevelInput(e.target.value);
                            setValidationError(null);
                          }}
                          className="h-10 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 font-mono text-sm font-semibold text-zinc-900 tabular-nums focus:border-[#1aa179] focus:outline-none focus:ring-2 focus:ring-[#1aa179]/30 sm:h-11 dark:border-zinc-500/70 dark:bg-[#2E2E34] dark:text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#1aa179] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0b493b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] focus-visible:ring-offset-2 sm:h-11 sm:px-5 dark:focus-visible:ring-offset-[#3F3F47]"
                      >
                        <Calculator aria-hidden="true" className="h-4 w-4" />
                        <span className="whitespace-nowrap">
                          {t.calculateButton}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:gap-2.5">
                      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                        <div>
                          <label
                            htmlFor="current-level-input"
                            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300"
                          >
                            {t.currentLevelLabel}
                          </label>
                          <input
                            id="current-level-input"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={Math.max(1, selectedBuilding.maxLevel - 1)}
                            step={1}
                            value={currentLevelInput}
                            onChange={(e) => {
                              setCurrentLevelInput(e.target.value);
                              setValidationError(null);
                            }}
                            className="h-10 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 font-mono text-sm font-semibold text-zinc-900 tabular-nums focus:border-[#1aa179] focus:outline-none focus:ring-2 focus:ring-[#1aa179]/30 sm:h-11 dark:border-zinc-500/70 dark:bg-[#2E2E34] dark:text-white"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="desired-level-input"
                            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300"
                          >
                            {t.desiredLevelLabel}
                          </label>
                          <input
                            id="desired-level-input"
                            type="number"
                            inputMode="numeric"
                            min={2}
                            max={selectedBuilding.maxLevel}
                            step={1}
                            value={desiredLevelInput}
                            onChange={(e) => {
                              setDesiredLevelInput(e.target.value);
                              setValidationError(null);
                            }}
                            className="h-10 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 font-mono text-sm font-semibold text-zinc-900 tabular-nums focus:border-[#1aa179] focus:outline-none focus:ring-2 focus:ring-[#1aa179]/30 sm:h-11 dark:border-zinc-500/70 dark:bg-[#2E2E34] dark:text-white"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#1aa179] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0b493b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] focus-visible:ring-offset-2 sm:h-11 dark:focus-visible:ring-offset-[#3F3F47]"
                      >
                        <Calculator aria-hidden="true" className="h-4 w-4" />
                        <span className="whitespace-nowrap">
                          {t.calculateButton}
                        </span>
                      </button>
                    </div>
                  )}

                  {validationMessage && (
                    <div
                      role="alert"
                      data-testid="validation-error"
                      className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{validationMessage}</span>
                    </div>
                  )}
                </form>

                {/* Right Column: Live Calculation Results */}
                <div className="border-t border-zinc-200 pt-3.5 sm:pt-5 lg:col-span-7 lg:border-s lg:border-t-0 lg:ps-7 lg:pt-0 dark:border-zinc-600/60">
                  {result && (
                    <ResultsPanel
                      result={result}
                      materialIcons={dataset.materialIcons}
                      language={language}
                      locale={langMeta.locale}
                      t={t}
                    />
                  )}
                </div>
              </div>
            </section>

            {/* SEO-Friendly Collapsible FAQ */}
            <FaqSection
              prices={dataset.prices}
              materialIcons={dataset.materialIcons}
              locale={langMeta.locale}
              t={t}
            />
          </>
        )}
      </main>

      <footer className="py-5 text-center text-xs text-zinc-500 dark:text-zinc-400">
        made with ❤️
      </footer>
    </div>
  );
}
