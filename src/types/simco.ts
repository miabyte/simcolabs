export type LanguageCode =
  | 'en'
  | 'tr'
  | 'de'
  | 'es'
  | 'pt'
  | 'pl'
  | 'zh'
  | 'fr'
  | 'it'
  | 'cs'
  | 'ja'
  | 'ar'
  | 'ur'
  | 'hi';

export type ThemeMode = 'dark' | 'light';

export type CalculationMode = 'fromLevel1' | 'range';

export type MaterialKey =
  | 'reinforcedConcrete'
  | 'bricks'
  | 'planks'
  | 'constructionUnits';

export interface BuildingLevelRow {
  buildingName: string;
  category: string;
  level: number;
  reinforcedConcrete: number;
  bricks: number;
  planks: number;
  constructionUnits: number;
  referenceCost: number;
  estimatedMarketCost: number;
  constructionTimeLabel: string;
  timeHours: number;
}

export interface BuildingData {
  name: string;
  category: string;
  imageUrl: string | null;
  minLevel: number;
  maxLevel: number;
  levels: Record<number, BuildingLevelRow>;
}

export interface MaterialIcons {
  reinforcedConcrete: string | null;
  bricks: string | null;
  planks: string | null;
  constructionUnits: string | null;
}

export interface MaterialPriceItem {
  key: MaterialKey;
  unitPrice: number;
  rawPrice: string;
}

export interface PricesData {
  priceDate: string;
  materials: MaterialPriceItem[];
}

export interface SimcoDataset {
  buildings: BuildingData[];
  materialIcons: MaterialIcons;
  prices: PricesData;
}

export interface CalculationResult {
  buildingName: string;
  fromLevel: number;
  toLevel: number;
  mode: CalculationMode;
  materials: Record<MaterialKey, number>;
  referenceCost: number;
  estimatedMarketCost: number;
  totalHours: number;
}

export type ValidationErrorCode =
  | 'INVALID_TARGET_LEVEL'
  | 'INVALID_CURRENT_LEVEL'
  | 'INVALID_DESIRED_LEVEL'
  | 'DESIRED_MUST_EXCEED_CURRENT';

export interface CalculationOutcome {
  result: CalculationResult | null;
  error: ValidationErrorCode | null;
}
