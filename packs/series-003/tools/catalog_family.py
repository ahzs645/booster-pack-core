"""Match visible catalog table rows to McMaster-Carr illustrations by part number."""
import argparse
import json
from pathlib import PurePosixPath
import re
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen

ARCHIVE = re.compile(r'https://web\.archive\.org/web/\d{14}/(https://(?:www\.)?mcmaster\.com/products/[^?#]+)')
IMAGE_NUMBER = re.compile(r'(\d+[A-Z]+\d+)', re.I)


def public_url(url):
    parsed = urlsplit(url)
    return parsed.scheme == 'https' and parsed.hostname in {
        'www.mcmaster.com', 'mcmaster.com', 'images1.mcmaster.com'
    }


def words(element):
    text = ' '.join(' '.join(element.itertext()).split())
    return re.sub(r'\s+([,.;:%"])', r'\1', text)


def columns(table):
    """Expand the catalog's grouped headers to a label per data column."""
    rows = []
    for row in table.xpath('./thead/tr'):
        expanded = []
        for cell in row.xpath('./th|./td'):
            if int(cell.get('rowspan', 1)) != 1:
                return []
            expanded.extend([words(cell)] * int(cell.get('colspan', 1)))
        rows.append(expanded)
    if not rows or len({len(row) for row in rows}) != 1:
        return []
    return [' '.join(dict.fromkeys(s for s in labels if s)) for labels in zip(*rows)]


def product_images(doc, original, numbers):
    images = {}
    for tag in doc.xpath('//img[@alt][@src]'):
        alt = tag.get('alt')
        if not alt.startswith('Image of Product.') or any(mark in alt for mark in ('ZoomedIn', 'Annotated', 'Back orientation.')):
            continue
        src = re.sub(r'^/web/\d+(?:im_|id_)?/', '', tag.get('src'))
        url = urljoin(original, src)
        if not public_url(url):
            continue
        name = PurePosixPath(urlsplit(url).path).name
        match = IMAGE_NUMBER.match(name)
        if match:
            number = match[1].upper()
            if numbers is None or number in numbers:
                images.setdefault(number, url.replace('@halfx_', '@1x_'))
    return images


def details(row, labels, part_column):
    cells = row.xpath('./td')
    if len(cells) != len(labels) or any(cell.get('colspan', '1') != '1' for cell in cells):
        return {}
    specs = {}
    for cell, label in zip(cells, labels):
        value = words(cell)
        if ('partNumber' in cell.get('class', '') or 'priceCell' in cell.get('class', '')
                or 'sku' in label.lower() or not value or not label):
            continue
        specs[label] = value
    if labels[part_column]:
        specs['Configuration'] = labels[part_column]
    return specs


def product_copy(table, section, specs):
    local = table.xpath('ancestor::div[@class="org2-presentation"][1]')
    copy = './/*[contains(@class, "_presentationCopy_")]'
    candidates = local[0].xpath(copy) if local else []
    # Introductory text can be shared by every variant in this product family.
    candidates += section.xpath(copy + '[not(ancestor::div[@class="org2-presentation"])]')
    for element in candidates:
        text = words(element)
        if 30 <= len(text) <= 240:
            return text
    return '\n'.join(f'{label} · {value}' for label, value in list(specs.items())[:3])


def family_records(url, numbers=None):
    try:
        from lxml import html
    except ImportError as error:
        raise ValueError('Catalog page import needs lxml. Install the catalog importer requirements.txt.') from error
    snapshot = ARCHIVE.fullmatch(url)
    original = snapshot[1] if snapshot else url
    if not public_url(original) or not urlsplit(original).path.startswith('/products/'):
        raise ValueError('Provide a public McMaster-Carr product-family page or its dated Internet Archive snapshot.')
    with urlopen(url, timeout=45) as response:
        doc = html.fromstring(response.read())
    images = product_images(doc, original, numbers)
    result = {}
    for table in doc.xpath('//table[thead and tbody]'):
        labels = columns(table)
        sections = table.xpath('ancestor::*[.//h2][1]')
        if not sections or not labels:
            continue
        heading = words(sections[0].xpath('.//h2')[0])
        local = table.xpath('ancestor::div[@class="org2-presentation"][1]//*[contains(@class, "_subtableHeader_")]')
        name = words(local[0]) if local else heading
        for row in table.xpath('./tbody/tr'):
            for col, cell in enumerate(row.xpath('./td')):
                sku = words(cell)
                if sku not in images or sku in result or not cell.xpath('.//a'):
                    continue
                specs = details(row, labels, col)
                if not specs:
                    continue
                part = {'partNumber': sku, 'name': name, 'category': heading,
                        'description': product_copy(table, sections[0], specs), 'textSource': 'catalog', 'specs': specs,
                        'sourcePage': original, 'imageSource': images[sku]}
                if snapshot:
                    part['sourceSnapshot'] = url
                result[sku] = part
    if not result:
        raise ValueError(f'No matching illustrated products and specifications on {url}')
    return list(result.values())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url', help='Public McMaster-Carr family page or dated Internet Archive snapshot')
    try:
        print(json.dumps(family_records(parser.parse_args().url), indent=2, ensure_ascii=False))
    except (ValueError, OSError) as error:
        parser.exit(1, str(error) + '\n')
