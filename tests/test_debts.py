import unittest
from scripts import debts

class DebtTest(unittest.TestCase):
    def test_legacy_reordered_signed(self):
        h=','.join(pair[1] for pair in reversed(debts.FIELDS))
        row='-9,0,12,2,8,1,,Act,Dept,A - Write-off,2025/2026'
        self.assertEqual(debts.parse((h+'\n'+row).encode())[0][-6:],[1,8,2,12,0,-9])
        with self.assertRaises(ValueError):
            debts.parse((h+'\n'+row.split(',',1)[1]).encode())
        with self.assertRaises(ValueError):
            debts.build(b'broken')
