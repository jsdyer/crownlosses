import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from collect_claims import parse


class ClaimsTests(unittest.TestCase):
    def test_records_and_checks(self):
        item = dict(year=2027, count=3, total=32, blank_department=1,
                    url="example", sha256="test")
        test = (b"Amount_Montant,Claim-type_Type-reclamation_eng,Payee,"
                b"Fscl-yr_Ex-fin,Dept-name_Nom-min_eng\n"
                b'31,"Example, A",Private,2026/2027,New office\n'
                b'-3,"Example, A",Private,2026/2027,New office\n'
                b"4,B,Private,2026/2027,\n")
        data = parse(test, item)
        self.assertEqual(data["data"], [["New office", "Example, A", 2, 28, [2, 3]],
                                        ["No department listed", "B", 1, 4, [4]]])
        self.assertNotIn("Private", str(data))
        for bad in (test.replace(b"Amount", b"Amt"), test.replace(b"31", b"1"),
                    test.replace(b"2026", b"2025"), test[:-8], test.replace(b",B,", b",,")):
            with self.assertRaises(ValueError):
                parse(bad, item)

    def test_every_csv_row_accounted_for_once(self):
        manifest = json.loads((ROOT / "claims-sources.json").read_text())
        result = json.loads((ROOT / "web/claims.json").read_text())
        self.assertEqual(result["edition"], manifest["edition"])
        self.assertEqual(result["count"], sum(s["count"] for s in manifest["sources"]))
        self.assertEqual(len(result["reports"]), len(manifest["sources"]))
        for report, source in zip(result["reports"], manifest["sources"]):
            self.assertEqual(report["year"], source["year"])
            self.assertEqual(report["url"], source["url"])
            self.assertEqual(report["sha"], source["sha256"])
            data = report["data"]
            lines = [n for *_, refs in data for n in refs]
            self.assertEqual(sorted(lines), list(range(2, source["count"] + 2)))
            self.assertTrue(all(n == len(refs) for _, _, n, _, refs in data))
            self.assertEqual(sum(row[3] for row in data), source["total"])
            self.assertEqual(sum(r[2] for r in data if r[0] == "No department listed"),
                             source["blank_department"])
