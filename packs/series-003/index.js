import parts from './catalog.json' with { type: 'json' };

const originalOrder = ['2927T58', '3399N8', '2701T18', '2132A1', '6605T63'];
const packSize = 10;
const id = 'mcmaster-series-003';
const name = 'McMaster-Carr Series 003';
const variant = Object.freeze({
  id,
  name: 'Series 003',
  motif: 'leaf',
  palette: Object.freeze({
    top: '#ffea22',
    mid: '#efd811',
    bottom: '#c3ac0c',
    accent: '#466545',
    glow: '#fff397',
  }),
});

export function productUrl({ partNumber }) {
  return 'https://www.mcmaster.com/' + encodeURIComponent(partNumber.trim().toUpperCase()) + '/';
}

/** Create an edition from the included catalog or the host's own imported records. */
export function createSeries003(records = parts) {
  const byNumber = new Map();
  for (const record of records) {
    const number = record.partNumber?.trim().toUpperCase();
    if (!number || !record.name)
      throw new TypeError('A catalog card needs a part number and a name.');
    if (byNumber.has(number)) throw new RangeError('Duplicate part number ' + number);
    const position = originalOrder.indexOf(number);
    byNumber.set(
      number,
      Object.freeze({
        ...record,
        partNumber: number,
        referenceOrder: position < 0 ? undefined : position + 1,
        specs: Object.freeze({ ...record.specs }),
      }),
    );
  }
  const catalog = Object.freeze([...byNumber.values()]);
  const illustratedCards = Object.freeze(catalog.filter((card) => card.imageSource));
  const referenceCards = Object.freeze(
    originalOrder.map((number) => byNumber.get(number)).filter(Boolean),
  );

  function dealPack(mode = 'random', random = Math.random) {
    if (mode !== 'random' && mode !== 'reference') throw new TypeError('Unknown pack mode ' + mode);
    const reference = mode === 'reference';
    if (
      reference &&
      (referenceCards.length !== originalOrder.length ||
        referenceCards.some((card) => !card.imageSource))
    ) {
      throw new RangeError('A reference pack requires all five illustrated reference cards.');
    }
    const hand = reference ? [...referenceCards] : [];
    const pool = reference
      ? illustratedCards.filter((card) => !card.referenceOrder)
      : [...illustratedCards];
    if (pool.length + hand.length < packSize)
      throw new RangeError('A pack requires ten distinct illustrated parts.');
    // Partial Fisher–Yates only shuffles the portion of the pool we actually deal.
    for (let i = 0; hand.length < packSize; i++) {
      const draw = random();
      if (!(draw >= 0 && draw < 1))
        throw new RangeError('The random source must return a number in [0, 1).');
      const pick = i + Math.floor(draw * (pool.length - i));
      [pool[i], pool[pick]] = [pool[pick], pool[i]];
      hand.push(pool[i]);
    }
    return hand;
  }
  return Object.freeze({
    id,
    name,
    series: '003',
    packSize,
    variant,
    catalog,
    illustratedCards,
    referenceCards,
    dealPack,
  });
}

export const series003 = createSeries003();
