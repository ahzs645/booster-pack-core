export type PackMode = 'random' | 'reference';
export interface CatalogPart {
  partNumber: string;
  name: string;
  category: string;
  specs: Readonly<Record<string, string>>;
  imageSource?: string;
  sourcePage?: string;
  sourceSnapshot?: string;
  referenceOrder?: number;
  description?: string;
}
export interface Series003<T extends CatalogPart = CatalogPart> {
  readonly id: 'mcmaster-series-003';
  readonly name: 'McMaster-Carr Series 003';
  readonly series: '003';
  readonly packSize: 10;
  readonly variant: {
    readonly id: 'mcmaster-series-003';
    readonly name: 'Series 003';
    readonly motif: 'leaf';
    readonly palette: Readonly<Record<'top' | 'mid' | 'bottom' | 'accent' | 'glow', string>>;
  };
  readonly catalog: readonly T[];
  readonly illustratedCards: readonly T[];
  readonly referenceCards: readonly T[];
  dealPack(mode?: PackMode, random?: () => number): T[];
}
export function createSeries003(): Series003;
export function createSeries003<T extends CatalogPart>(records: Iterable<T>): Series003<T>;
export function productUrl(part: Pick<CatalogPart, 'partNumber'>): string;
export const series003: Series003;
