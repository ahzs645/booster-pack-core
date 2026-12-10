# Series 003

A ten-card McMaster-Carr catalog pack with 105 illustrated parts. Shuffle the entire catalog, or open the five photographed cards in order and draw five more. The browser templates print the product artwork, specification reverse, QR code and yellow wrapper.

## Install

The GitHub release tag contains this standalone package at its root. npm can install its source archive directly.

```sh
npm install https://github.com/ahzs645/booster-pack-core/archive/refs/tags/series-003-v1.0.0.tar.gz
```

From a repository checkout, run `npm install ./packs/series-003`. Hosts already using `@tcg/pack-core` can enumerate the available packs through `@tcg/pack-core/packs`.

## Open a pack

```js
import { series003, productUrl } from '@ahzs645/series-003';

const cards = series003.dealPack();
const reference = series003.dealPack('reference');
console.log(cards[0].name, productUrl(cards[0]));
console.log(reference.map((card) => card.partNumber));
```

Each hand contains ten different illustrated parts. `dealPack(mode, random)` accepts a seeded random function for replay. The deck and catalog work in Node.js and browsers without a network request.

## Render a card

```js
import { series003 } from '@ahzs645/series-003';
import { renderCardFaces } from '@ahzs645/series-003/browser';

const [card] = series003.dealPack('reference');
const image = new Image();
image.src = '/catalog/art/' + card.partNumber + '.png';
await image.decode();
const { front, back } = renderCardFaces(card, { image });
document.querySelector('#card').src = front;
```

Supply a decoded product image from the host's asset cache. Each record includes its original `imageSource` and `sourcePage`. Pass a decoded wordmark as `logo` to print it on the reverse and wrapper. With no wordmark the template prints the series title. Both faces are 630 × 880 PNG data URLs. In the shared 3D scene, pass them as `imageUrl` and `backImageUrl`. Call `drawWrapperSheet(layout, logo)` with the mesh's UV layout to create the cover at runtime.

## Add catalog records

```js
import { createSeries003, series003 } from '@ahzs645/series-003';

const newParts = await fetch('/my-catalog-additions.json').then((response) => response.json());
const edition = createSeries003([...series003.catalog, ...newParts]);
const hand = edition.dealPack();
```

A record contains `partNumber`, `name`, `category`, `specs`, and an `imageSource` URL for illustrated draws. A host can add its own `description`. The reference opening recognizes the five original part numbers. Duplicate part numbers are rejected when constructing an edition.

The optional Python importer reads a public product-family table or a dated public snapshot and matches illustration filenames to part numbers. From the package directory:

```sh
python3 -m pip install -r tools/requirements.txt
python3 tools/catalog_family.py 'https://web.archive.org/web/20260713032641/https://www.mcmaster.com/products/tricycles/' > cycles.json
```

The original library code is MIT-licensed. Supplier art, identity and catalog content retain their existing rights. [License](LICENSE) · [Attribution](NOTICE.md)
