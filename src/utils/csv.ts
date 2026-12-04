import type {
  BuildingData,
  BuildingLevelRow,
  CalculationMode,
  CalculationOutcome,
  MaterialIcons,
  MaterialKey,
  MaterialPriceItem,
  PricesData,
  SimcoDataset,
} from '../types/simco';

export const BUILDINGS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vRXOwpQ6b8_LKWEM9O-Xe07BSTONYi62qr91feV0Rom8f6xSkPtPyFgfxlRiaFZypg9vPpO5JWk63-a/pub?gid=1709961330&single=true&output=csv';

export const IMAGES_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vRXOwpQ6b8_LKWEM9O-Xe07BSTONYi62qr91feV0Rom8f6xSkPtPyFgfxlRiaFZypg9vPpO5JWk63-a/pub?gid=1055338315&single=true&output=csv';

export const PRICES_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vRXOwpQ6b8_LKWEM9O-Xe07BSTONYi62qr91feV0Rom8f6xSkPtPyFgfxlRiaFZypg9vPpO5JWk63-a/pub?gid=159526332&single=true&output=csv';

interface PapaParseGlobal {
  parse: <T = string[]>(
    input: string,
    config?: {
      header?: boolean;
      skipEmptyLines?: boolean | 'greedy';
      dynamicTyping?: boolean;
    }
  ) => {
    data: T[];
    errors: Array<{ message: string }>;
  };
}

declare global {
  interface Window {
    Papa?: PapaParseGlobal;
  }
}

export function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * RFC-4180 compliant CSV parser used as a deterministic fallback in Node unit
 * tests or if the browser CDN script is unavailable. In the browser, PapaParse
 * from CDN is always preferred.
 */
export function fallbackParseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

export function parseCsvMatrix(csvText: string): string[][] {
  if (typeof window !== 'undefined' && window.Papa?.parse) {
    const parsed = window.Papa.parse<string[]>(csvText, {
      header: false,
      skipEmptyLines: false,
    });
    return parsed.data.map((row) =>
      Array.isArray(row) ? row.map((cell) => String(cell ?? '')) : []
    );
  }
  return fallbackParseCsvRows(csvText);
}

export function parseCsvObjects(csvText: string): Record<string, string>[] {
  if (typeof window !== 'undefined' && window.Papa?.parse) {
    const parsed = window.Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
    });
    return parsed.data;
  }

  const rows = fallbackParseCsvRows(csvText).filter((row) =>
    row.some((cell) => cell.trim() !== '')
  );
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  const objects: Record<string, string>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const obj: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j] ?? '';
    }
    objects.push(obj);
  }

  return objects;
}

export function parseSheetNumber(value: string | number | undefined | null): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (!value) return 0;
  const cleaned = String(value).replace(/[$,\s]/g, '').trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function getColumnValue(
  row: Record<string, string>,
  exactHeader: string,
  fallbackPrefix?: string
): string {
  if (exactHeader in row) {
    return row[exactHeader] ?? '';
  }
  const normalizedTarget = normalizeKey(exactHeader);
  for (const key of Object.keys(row)) {
    const nk = normalizeKey(key);
    if (nk === normalizedTarget) {
      return row[key] ?? '';
    }
  }
  if (fallbackPrefix) {
    const normalizedPrefix = normalizeKey(fallbackPrefix);
    for (const key of Object.keys(row)) {
      if (normalizeKey(key).startsWith(normalizedPrefix)) {
        return row[key] ?? '';
      }
    }
  }
  return '';
}

function mapMaterialNameToKey(raw: string): MaterialKey | null {
  const n = normalizeKey(raw);
  if (n === 'reinforced concrete') return 'reinforcedConcrete';
  if (n === 'bricks') return 'bricks';
  if (n === 'planks') return 'planks';
  if (n === 'construction units') return 'constructionUnits';
  return null;
}

export function parseImagesCsv(csvText: string): {
  buildingImages: Record<string, string>;
  materialIcons: MaterialIcons;
} {
  const rows = parseCsvMatrix(csvText);
  const buildingImages: Record<string, string> = {};
  const materialIcons: MaterialIcons = {
    reinforcedConcrete: null,
    bricks: null,
    planks: null,
    constructionUnits: null,
  };

  const assignPair = (name: string, url: string) => {
    const cleanName = name.replace(/,\s*$/, '').replace(/^"+|"+$/g, '').trim();
    const cleanUrl = url.replace(/[",}\]]+$/g, '').trim();
    if (!cleanName || !cleanUrl) return;

    const materialKey = mapMaterialNameToKey(cleanName);
    if (materialKey) {
      materialIcons[materialKey] = cleanUrl;
    } else {
      buildingImages[normalizeKey(cleanName)] = cleanUrl;
    }
  };

  let pendingName: string | null = null;

  for (const row of rows) {
    const nonEmpty = row.map((c) => c.trim()).filter(Boolean);
    if (nonEmpty.length === 0) continue;

    // Case 1: Standard 2+ column format (e.g. "Farm", "https://...")
    if (nonEmpty.length >= 2) {
      const urlCell = nonEmpty.find((c) => /https?:\/\//i.test(c));
      const labelCell = nonEmpty.find((c) => c !== urlCell && !/https?:\/\//i.test(c));
      if (urlCell && labelCell) {
        const urlMatch = urlCell.match(/https?:\/\/[^\s"',}]+/i);
        if (urlMatch) {
          assignPair(labelCell, urlMatch[0]);
          pendingName = null;
          continue;
        }
      }
    }

    // Case 2: Single-column pseudo-JSON / multi-line format used in the published sheet
    const line = nonEmpty[0];
    if (/^[\[\]{},]+$/.test(line)) {
      continue;
    }

    const buildingMatch = line.match(/Building\s*Name\s*:\s*"?([^"]+)"?/i);
    if (buildingMatch) {
      pendingName = buildingMatch[1].replace(/,\s*$/, '').trim();
      const inlineUrl = line.match(/https?:\/\/[^\s"',}]+/i);
      if (inlineUrl && pendingName) {
        assignPair(pendingName, inlineUrl[0]);
        pendingName = null;
      }
      continue;
    }

    const urlMatch = line.match(/https?:\/\/[^\s"',}]+/i);
    if (urlMatch) {
      if (pendingName) {
        assignPair(pendingName, urlMatch[0]);
        pendingName = null;
      }
      continue;
    }

    // Standalone label line (such as material names at bottom of Images sheet)
    const stripped = line.replace(/^"+|"+$/g, '').trim();
    if (stripped && !/^url\s*:/i.test(stripped)) {
      pendingName = stripped;
    }
  }

  return { buildingImages, materialIcons };
}

export function parsePricesCsv(csvText: string): PricesData {
  const rows = parseCsvMatrix(csvText);
  let priceDate = '';
  const priceMap: Partial<Record<MaterialKey, MaterialPriceItem>> = {};

  for (const row of rows) {
    if (row.length < 2) continue;
    const label = (row[0] ?? '').trim();
    const value = (row[1] ?? '').trim();
    if (!label) continue;

    const normalizedLabel = normalizeKey(label);
    if (normalizedLabel === 'price date') {
      priceDate = value;
      continue;
    }

    const materialKey = mapMaterialNameToKey(label);
    if (materialKey && value) {
      priceMap[materialKey] = {
        key: materialKey,
        unitPrice: parseSheetNumber(value),
        rawPrice: value,
      };
    }
  }

  const orderedKeys: MaterialKey[] = [
    'reinforcedConcrete',
    'bricks',
    'planks',
    'constructionUnits',
  ];

  const materials: MaterialPriceItem[] = orderedKeys
    .map((key) => priceMap[key])
    .filter((item): item is MaterialPriceItem => Boolean(item));

  return {
    priceDate,
    materials,
  };
}

export function parseBuildingsCsv(
  csvText: string,
  buildingImages: Record<string, string> = {}
): BuildingData[] {
  const objects = parseCsvObjects(csvText);
  const byName = new Map<string, BuildingData>();

  for (const row of objects) {
    const buildingName = getColumnValue(row, 'Building Name').trim();
    const level = Math.round(parseSheetNumber(getColumnValue(row, 'Level')));

    if (!buildingName || level <= 0) continue;

    const category = getColumnValue(row, 'Building Category').trim();
    const levelRow: BuildingLevelRow = {
      buildingName,
      category,
      level,
      reinforcedConcrete: parseSheetNumber(getColumnValue(row, 'Quantity 1')),
      bricks: parseSheetNumber(getColumnValue(row, 'Quantity 2')),
      planks: parseSheetNumber(getColumnValue(row, 'Quantity 3')),
      constructionUnits: parseSheetNumber(getColumnValue(row, 'Quantity 4')),
      referenceCost: parseSheetNumber(
        getColumnValue(
          row,
          'Reference Cost (USD) - official Encyclopedia value',
          'Reference Cost (USD)'
        )
      ),
      estimatedMarketCost: parseSheetNumber(
        getColumnValue(
          row,
          'Estimated Market Cost (USD) - from Prices sheet',
          'Estimated Market Cost (USD)'
        )
      ),
      constructionTimeLabel: getColumnValue(row, 'Construction Time').trim(),
      timeHours: parseSheetNumber(getColumnValue(row, 'Time (hours)')),
    };

    let existing = byName.get(buildingName);
    if (!existing) {
      existing = {
        name: buildingName,
        category,
        imageUrl: buildingImages[normalizeKey(buildingName)] ?? null,
        minLevel: level,
        maxLevel: level,
        levels: {},
      };
      byName.set(buildingName, existing);
    }

    existing.levels[level] = levelRow;
    if (level < existing.minLevel) existing.minLevel = level;
    if (level > existing.maxLevel) existing.maxLevel = level;
  }

  return Array.from(byName.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  );
}

export function calculateUpgrade(
  building: BuildingData,
  mode: CalculationMode,
  targetLevel: number,
  currentLevel: number,
  desiredLevel: number
): CalculationOutcome {
  let startRowLevel: number;
  let endRowLevel: number;
  let displayFromLevel: number;
  let displayToLevel: number;

  if (mode === 'fromLevel1') {
    if (
      !Number.isInteger(targetLevel) ||
      targetLevel < building.minLevel ||
      targetLevel > building.maxLevel
    ) {
      return { result: null, error: 'INVALID_TARGET_LEVEL' };
    }
    startRowLevel = 1;
    endRowLevel = targetLevel;
    displayFromLevel = 1;
    displayToLevel = targetLevel;
  } else {
    if (
      !Number.isInteger(currentLevel) ||
      currentLevel < 1 ||
      currentLevel >= building.maxLevel
    ) {
      return { result: null, error: 'INVALID_CURRENT_LEVEL' };
    }
    if (
      !Number.isInteger(desiredLevel) ||
      desiredLevel < 1 ||
      desiredLevel > building.maxLevel
    ) {
      return { result: null, error: 'INVALID_DESIRED_LEVEL' };
    }
    if (desiredLevel <= currentLevel) {
      return { result: null, error: 'DESIRED_MUST_EXCEED_CURRENT' };
    }
    startRowLevel = currentLevel + 1;
    endRowLevel = desiredLevel;
    displayFromLevel = currentLevel;
    displayToLevel = desiredLevel;
  }

  let reinforcedConcrete = 0;
  let bricks = 0;
  let planks = 0;
  let constructionUnits = 0;
  let referenceCost = 0;
  let estimatedMarketCost = 0;
  let totalHours = 0;

  for (let lvl = startRowLevel; lvl <= endRowLevel; lvl++) {
    const row = building.levels[lvl];
    if (!row) continue;
    reinforcedConcrete += row.reinforcedConcrete;
    bricks += row.bricks;
    planks += row.planks;
    constructionUnits += row.constructionUnits;
    referenceCost += row.referenceCost;
    estimatedMarketCost += row.estimatedMarketCost;
    totalHours += row.timeHours;
  }

  return {
    error: null,
    result: {
      buildingName: building.name,
      fromLevel: displayFromLevel,
      toLevel: displayToLevel,
      mode,
      materials: {
        reinforcedConcrete,
        bricks,
        planks,
        constructionUnits,
      },
      referenceCost,
      estimatedMarketCost,
      totalHours: Math.round(totalHours * 100) / 100,
    },
  };
}

export interface DurationUnits {
  dayShort: string;
  hourShort: string;
  hoursWord: string;
}

export function formatDuration(
  totalHours: number,
  units: DurationUnits,
  locale = 'en-US'
): string {
  const safeHours = Math.max(0, totalHours);
  const wholeHours = Math.floor(safeHours);
  const days = Math.floor(wholeHours / 24);
  const remHours = Math.round((safeHours - days * 24) * 10) / 10;

  const numLocale = `${locale}-u-nu-latn`;

  const formattedTotal = new Intl.NumberFormat(numLocale, {
    maximumFractionDigits: 1,
  }).format(safeHours);

  const formattedRem = new Intl.NumberFormat(numLocale, {
    maximumFractionDigits: 1,
  }).format(remHours);

  const formattedDays = new Intl.NumberFormat(numLocale).format(days);

  let breakdown: string;
  if (days > 0 && remHours > 0) {
    breakdown = `${formattedDays}${units.dayShort} ${formattedRem}${units.hourShort}`;
  } else if (days > 0) {
    breakdown = `${formattedDays}${units.dayShort}`;
  } else {
    breakdown = `${formattedRem}${units.hourShort}`;
  }

  return `${breakdown} (${formattedTotal} ${units.hoursWord})`;
}

export function formatCurrency(amount: number, _locale = 'en-US'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatUnitPrice(amount: number, _locale = 'en-US'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatQuantity(amount: number, locale = 'en-US'): string {
  return new Intl.NumberFormat(`${locale}-u-nu-latn`, {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export async function fetchSimcoDataset(): Promise<SimcoDataset> {
  const [buildingsRes, imagesRes, pricesRes] = await Promise.all([
    fetch(BUILDINGS_CSV_URL, { cache: 'no-store' }),
    fetch(IMAGES_CSV_URL, { cache: 'no-store' }),
    fetch(PRICES_CSV_URL, { cache: 'no-store' }),
  ]);

  if (!buildingsRes.ok || !imagesRes.ok || !pricesRes.ok) {
    throw new Error('Failed to fetch live spreadsheet data.');
  }

  const [buildingsCsv, imagesCsv, pricesCsv] = await Promise.all([
    buildingsRes.text(),
    imagesRes.text(),
    pricesRes.text(),
  ]);

  const { buildingImages, materialIcons } = parseImagesCsv(imagesCsv);
  const buildings = parseBuildingsCsv(buildingsCsv, buildingImages);
  const prices = parsePricesCsv(pricesCsv);

  if (buildings.length === 0) {
    throw new Error('No building data found in spreadsheet.');
  }

  return {
    buildings,
    materialIcons,
    prices,
  };
}
