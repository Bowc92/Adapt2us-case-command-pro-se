import unittest,tempfile,hashlib
from pathlib import Path
from case_pro_se.core import Cases,evidence_digest

class CaseTests(unittest.TestCase):
    def test_timeline_and_scope(self):
        with tempfile.TemporaryDirectory() as d:
            c=Cases(Path(d)/"cases.db")
            c.create("a","1","Synthetic case")
            c.add("a","1","x","manual_deadline","2027-01-01","User-entered date","Synthetic order")
            self.assertEqual(len(c.timeline("a","1")),1)
            self.assertEqual(c.timeline("b","1"),[])
            with self.assertRaises(ValueError): c.add("b","1","x","event","2027-01-01","Event","Source")
    def test_evidence_hash(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"sample.txt"
            p.write_bytes(b"synthetic")
            self.assertEqual(evidence_digest(p),hashlib.sha256(b"synthetic").hexdigest())
    def test_no_unverified_entry_type(self):
        with tempfile.TemporaryDirectory() as d:
            c=Cases(Path(d)/"cases.db")
            c.create("a","1","Test")
            with self.assertRaises(ValueError): c.add("a","1","x","verified_citation","2027-01-01","Claim","Source")
