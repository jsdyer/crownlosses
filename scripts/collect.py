"""Re-create a pinned release. Network access is optional with --cache."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def read_source(item, cache):
    if cache:
        content = (cache / item['file']).read_bytes()
    else:
        with urllib.request.urlopen(item['url'], timeout=90) as response:
            content = response.read(50_000_000)
    if hashlib.sha256(content).hexdigest() != item['sha256']:
        raise ValueError(f"Changed source. Review the edition and checksum for {item['url']}")
    return content


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'sources.json').read_text())
    items = manifest['sources']
    results = prepare(items, args.cache)
    results['edition'] = manifest['edition']
    args.output.write_text(json.dumps(results, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')


def prepare(items, cache):
    import io
    import csv
    fields = (3, 5, 11, 13)
    labels = [[] for _ in fields]
    rows = []
    for item in items:
        csvfile = io.StringIO(read_source(item, cache).decode('utf-8-sig'))
        reader = csv.reader(csvfile)
        header = next(reader)
        if len(header) != 21 or not header[1].startswith('Loss-ID') or not header[18].startswith('Loss-amt-recvrd'):
            raise ValueError('Unknown loss layout')
        for number, row in enumerate(reader, 2):
            if len(row) != 21 or not re.fullmatch(r'\d{4}-\d{4}', row[1]):
                raise ValueError(f'Invalid loss at row {number}')
            codes = []
            for idx, values in zip(fields, labels):
                txt = row[idx].strip()
                if txt not in values:
                    values.append(txt)
                codes.append(values.index(txt))
            rows.append([row[1], int(row[0][:4]), int(row[2][:4]) if row[2] else None,
                         *codes, *(int(s) if s else None for s in row[16:21]), number])
    if not rows or len({r[1] for r in rows}) < 21:
        raise ValueError('Incomplete release')
    return dict(rows=rows, labels=labels, source=items[0]['url'])


if __name__ == '__main__':
    main()
