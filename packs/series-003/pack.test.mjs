import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeries003, productUrl, series003 } from './index.js';

const originals = ['2927T58', '3399N8', '2701T18', '2132A1', '6605T63'];

test('the shared library lists a complete Series 003 pack', () => {
  assert.equal(series003.id, 'mcmaster-series-003');
  assert.equal(series003.illustratedCards.length, 105);
  for (const card of series003.catalog) {
    assert.match(new URL(card.imageSource).hostname, /(^|\.)mcmaster\.com$/);
    assert.ok(card.sourcePage && Object.keys(card.specs).length > 0);
    assert.equal(card.description, undefined);
  }
});

test('both modes deal distinct hands and preserve the five original slots', () => {
  for (const random of [() => 0, () => 0.999999, Math.random]) {
    for (const mode of ['random', 'reference']) {
      const numbers = series003.dealPack(mode, random).map((card) => card.partNumber);
      assert.equal(numbers.length, series003.packSize);
      assert.equal(new Set(numbers).size, numbers.length);
      if (mode === 'reference') assert.deepEqual(numbers.slice(0, 5), originals);
    }
  }
  assert.equal(productUrl(series003.referenceCards[2]), 'https://www.mcmaster.com/2701T18/');
});

test('custom catalogs keep host fields, reject duplicates, and require illustrated parts', () => {
  const custom = series003.catalog
    .slice(0, 10)
    .map((part) => ({ ...part, image: part.partNumber + '.png' }));
  assert.ok(createSeries003(custom).dealPack('reference')[0].image);
  assert.throws(
    () => createSeries003([...custom, { ...custom[0], partNumber: ' 2927t58 ' }]),
    /Duplicate/,
  );
  assert.throws(
    () => createSeries003(custom.map((card) => ({ ...card, imageSource: undefined }))).dealPack(),
    /illustrated/,
  );
  assert.throws(() => createSeries003(custom.slice(1)).dealPack('reference'), /five/);
  assert.throws(() => series003.dealPack('random', () => 1), /random/);
});
