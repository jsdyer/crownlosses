"""Rebuild the claims snapshot, keeping only reporting fields and row references."""
import argparse
import csv
import io
import json
from collections import defaultdict
from pathlib import Path

from collect import ROOT, read_source


def parse(raw, item):
    year = item["year"]
    data = csv.reader(io.StringIO(raw.decode("utf-8-sig")), strict=True)
    columns = next(data, [])
    names = ["Fscl-yr_Ex-fin", "Dept-name_Nom-min_eng",
             "Claim-type_Type-reclamation_eng", "Amount_Montant"]
    if any(columns.count(key) != 1 for key in names):
        raise ValueError("Review changed columns")
    indices = [columns.index(key) for key in names]
    groups = defaultdict(lambda: [0, 0, []])
    total = count = unknown = 0
    for number, row in enumerate(data, 2):
        if len(row) != len(columns):
            raise ValueError(f"Malformed record {number} in {year}")
        period, department, label, amount = [row[i] for i in indices]
        if period != f"{year - 1}/{year}" or not label.strip():
            raise ValueError(f"Check year and description at {number}")
        dollars = int(amount)
        if not department.strip():
            unknown += 1
            department = "No department listed"
        entry = groups[(department, label)]
        entry[0] += 1
        entry[1] += dollars
        entry[2].append(number)
        total += dollars
        count += 1
    if (count, total, unknown) != (item["count"], item["total"], item["blank_department"]):
        raise ValueError(f"Reconcile rows, amounts and missing departments in {year}")
    return dict(year=year, url=item["url"], sha=item["sha256"],
                data=[[dept, label, *values] for (dept, label), values in groups.items()])


def collect(manifest, cache):
    sources = sorted(manifest["sources"], key=lambda item: item["year"])
    years = [s["year"] for s in sources]
    if not years or len(years) != len(set(years)):
        raise ValueError("Supply one file per year")
    reports = [parse(read_source(item, cache), item) for item in sources]
    return dict(edition=manifest["edition"], reports=reports,
                count=sum(item["count"] for item in sources))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / "claims-sources.json").read_text())
    result = collect(manifest, args.cache)
    temp = args.output.with_suffix(".tmp")
    temp.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
    temp.replace(args.output)
