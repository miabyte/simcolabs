import { Globe, Moon, Sun } from 'lucide-react';
import { LANGUAGES, type TranslationStrings } from '../data/translations';
import type { LanguageCode, ThemeMode } from '../types/simco';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  t: TranslationStrings;
}

export function Header({
  theme,
  onToggleTheme,
  language,
  onChangeLanguage,
  t,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur-md dark:border-zinc-700/60 dark:bg-[#27272A]/95">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-4 px-3 sm:h-14 sm:px-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] rounded sm:text-xl dark:text-white"
        >
          Simco<span className="text-[#1aa179]">Labs</span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            title={theme === 'dark' ? t.switchToLight : t.switchToDark}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:border-[#1aa179]/50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] sm:h-10 sm:w-10 dark:border-zinc-600/70 dark:bg-[#3F3F47] dark:text-zinc-200 dark:hover:border-[#1aa179] dark:hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="relative flex items-center">
            <Globe
              aria-hidden="true"
              className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-300"
            />
            <select
              aria-label={t.languageLabel}
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
              className="h-9 cursor-pointer appearance-none rounded-lg border border-zinc-200 bg-zinc-50 ps-8 pe-7 text-xs font-medium text-zinc-800 transition-colors hover:border-[#1aa179]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1aa179] sm:h-10 sm:text-sm dark:border-zinc-600/70 dark:bg-[#3F3F47] dark:text-zinc-100 dark:hover:border-[#1aa179]"
            >
              {LANGUAGES.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-white text-zinc-900 dark:bg-[#3F3F47] dark:text-zinc-100"
                >
                  {lang.code.toUpperCase()} · {lang.nativeName}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="pointer-events-none absolute end-2 h-3.5 w-3.5 text-zinc-500 dark:text-zinc-300"
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </header>
  );
}
