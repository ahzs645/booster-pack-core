import type { CatalogPart } from './index.js';

type Artwork = HTMLImageElement | HTMLCanvasElement | ImageBitmap;
interface Panel {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface WrapperLayout {
  width: number;
  height: number;
  front: Panel;
  back: readonly Panel[];
}
export function renderCardFaces(
  card: CatalogPart,
  assets?: { image?: Artwork; logo?: Artwork },
): { front: string; back: string };
export function drawWrapper(canvas: HTMLCanvasElement, logo?: Artwork): void;
export function drawWrapperSheet(layout: WrapperLayout, logo?: Artwork): HTMLCanvasElement;
