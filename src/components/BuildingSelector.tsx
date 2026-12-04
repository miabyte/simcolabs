import { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, ChevronDown, Search, X } from 'lucide-react';
import { translateBuildingName } from '../data/buildingTranslations';
import { interpolate, type TranslationStrings } from '../data/translations';
import type { BuildingData, LanguageCode } from '../types/simco';

interface BuildingSelectorProps {
  buildings: BuildingData[];
  selectedBuilding: BuildingData;
  onSelectBuilding: (building: BuildingData) => void;
  language: LanguageCode;
  locale: string;
  t: TranslationStrings;
}

export function BuildingSelector({
  buildings,
  selectedBuilding,
  onSelectBuilding,
  language,
  locale,
  t,
}: BuildingSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [selectedBuilding.name, selectedBuilding.imageUrl]);

  const localizedBuildings = useMemo(() => {
    return buildings
      .map((building) => ({
        building,
        label: translateBuildingName(building.name, language),
      }))
      .sort((a, b) =>
        a.label.localeCompare(b.label, locale, { sensitivity: 'base' })
      );
  }, [buildings, language, locale]);

  const filteredBuildings = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(locale);
    if (!q) return localizedBuildings;
    const qEn = query.trim().toLowerCase();
    return localizedBuildings.filter(
      ({ building, label }) =>
        label.toLocaleLowerCase(locale).includes(q) ||
        building.name.toLowerCase().includes(qEn)
    );
  }, [localizedBuildings, query, locale]);

  const selectedLabel = translateBuildingName(selectedBuilding.name, language);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      // Focus search input cleanly on desktop without jarring mobile scroll
      searchInputRef.current.focus({ preventScroll: true });
    }
  }, [isOpen]);

  const handleChoose = (building: BuildingData) => {
    onSelectBuilding(building);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div className="flex items-center gap-3 lg:flex-col lg:items-stretch lg:gap-4">
      {/* Building Preview Image */}
      <div className="flex h-[78px] w-[78px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 p-1.5 sm:h-[92px] sm:w-[92px] lg:h-[124px] lg:w-full lg:p-3 dark:border-zinc-600/60 dark:bg-[#2F2F36]">
        {selectedBuilding.imageUrl && !imgFailed ? (
          <img
            src={selectedBuilding.imageUrl}
            alt={selectedLabel}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="max-h-[70px] w-auto object-contain sm:max-h-[84px] lg:max-h-[104px]"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500">
            <Building2 className="h-8 w-8 lg:h-10 lg:w-10" />
          </div>
        )}
      </div>

      {/* Searchable A-Z Building Dropdown */}
      <div ref={containerRef} className="relative min-w-0 flex-1">
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <label
            htmlFor="building-selector-trigger"
            className="text-xs font-medium text-zinc-600 dark:text-zinc-300"
          >
            {t.buildingLabel}
          </label>
          <span className="text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {interpolate(t.maxLevelLabel, { max: selectedBuilding.maxLevel })}
          </span>
        </div>

        <button
          id="building-selector-trigger"
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-zinc-300 bg-zinc-50 px-3 text-start text-sm font-semibold text-zinc-900 transition-colors hover:border-[#1aa179] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] sm:h-11 dark:border-zinc-500/70 dark:bg-[#2E2E34] dark:text-white dark:hover:border-[#1aa179]"
        >
          <span className="truncate">{selectedLabel}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 dark:text-zinc-300 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-600 dark:bg-[#33333A]">
            <div className="relative flex items-center border-b border-zinc-200 px-2.5 py-2 dark:border-zinc-600/80">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-4 h-4 w-4 text-zinc-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      Math.min(prev + 1, Math.max(filteredBuildings.length - 1, 0))
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((prev) => Math.max(prev - 1, 0));
                  } else if (e.key === 'Enter' && filteredBuildings[activeIndex]) {
                    e.preventDefault();
                    handleChoose(filteredBuildings[activeIndex].building);
                  }
                }}
                placeholder={t.searchBuildingPlaceholder}
                aria-label={t.searchBuildingPlaceholder}
                className="h-8 w-full rounded-md bg-zinc-100 ps-7 pe-7 text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#1aa179] dark:bg-[#27272A] dark:text-white dark:placeholder:text-zinc-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute end-3.5 inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              role="listbox"
              aria-label={t.buildingLabel}
              className="max-h-60 overflow-y-auto p-1"
            >
              {filteredBuildings.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  {t.noBuildingsFound}
                </div>
              ) : (
                filteredBuildings.map(({ building, label }, index) => {
                  const isSelected = building.name === selectedBuilding.name;
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={building.name}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleChoose(building)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-sm transition-colors ${
                        isSelected
                          ? 'bg-[#1aa179] font-semibold text-white'
                          : isActive
                            ? 'bg-zinc-100 text-zinc-900 dark:bg-[#3F3F47] dark:text-white'
                            : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-[#3F3F47]'
                      }`}
                    >
                      <span className="truncate">{label}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`text-[11px] tabular-nums ${
                            isSelected
                              ? 'text-white/85'
                              : 'text-zinc-400 dark:text-zinc-400'
                          }`}
                        >
                          1–{building.maxLevel}
                        </span>
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
