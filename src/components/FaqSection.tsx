import { useState } from 'react';
import { ChevronDown, Package } from 'lucide-react';
import type { TranslationStrings } from '../data/translations';
import type { MaterialIcons, PricesData } from '../types/simco';
import { formatUnitPrice } from '../utils/csv';

interface FaqSectionProps {
  prices: PricesData;
  materialIcons: MaterialIcons;
  locale: string;
  t: TranslationStrings;
}

function SmallMaterialIcon({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <Package className="h-4 w-4 shrink-0 text-zinc-400" />;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-5 w-5 shrink-0 object-contain"
    />
  );
}

export function FaqSection({
  prices,
  materialIcons,
  locale,
  t,
}: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleItem = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  const displayDate = prices.priceDate || t.faq2UnavailableDate;

  const items = [
    {
      id: 'faq-how-to',
      question: t.faq1Question,
      content: (
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {t.faq1Answer}
        </p>
      ),
    },
    {
      id: 'faq-prices-updated',
      question: t.faq2Question,
      content: (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            {t.faq2AnswerBeforeDate}
            <strong className="font-semibold text-zinc-900 dark:text-white">
              {displayDate}
            </strong>
            {t.faq2AnswerAfterDate}
          </p>

          {prices.materials.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-600/60">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-600/60 dark:bg-[#323239] dark:text-zinc-300">
                    <th className="px-3 py-2 text-start font-medium">
                      {t.faq2MaterialHeader}
                    </th>
                    <th className="px-3 py-2 text-end font-medium">
                      {t.faq2PriceHeader}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80 dark:divide-zinc-600/40">
                  {prices.materials.map((item) => {
                    const name = t.materials[item.key];
                    return (
                      <tr
                        key={item.key}
                        className="bg-white dark:bg-[#3F3F47]"
                      >
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-100">
                            <SmallMaterialIcon
                              src={materialIcons[item.key]}
                              alt={name}
                            />
                            <span>{name}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2 text-end font-mono font-semibold text-zinc-900 tabular-nums dark:text-white">
                          <span dir="ltr" className="inline-block">
                            {formatUnitPrice(item.unitPrice, locale)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'faq-realm',
      question: t.faq3Question,
      content: (
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {t.faq3AnswerBeforeRealm}
          <strong className="font-semibold text-zinc-900 dark:text-white">
            {t.faq3RealmName}
          </strong>
          {t.faq3AnswerAfterRealm}
        </p>
      ),
    },
  ];

  return (
    <section
      aria-labelledby="faq-heading"
      className="mt-6 sm:mt-8"
    >
      <h2
        id="faq-heading"
        className="mb-3 text-sm font-semibold text-zinc-700 sm:text-base dark:text-zinc-200"
      >
        {t.faqSectionTitle}
      </h2>

      <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-600/60 dark:border-zinc-600/50 dark:bg-[#3F3F47]">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${item.id}-panel`}
                onClick={() => toggleItem(idx)}
                className="flex min-h-[48px] w-full items-center justify-between gap-4 px-4 py-3 text-start text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1aa179] dark:text-zinc-100 dark:hover:bg-white/[0.03]"
              >
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${
                    isOpen ? 'rotate-180 text-[#1aa179]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div
                  id={`${item.id}-panel`}
                  className="px-4 pb-4 pt-1"
                >
                  {item.content}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
