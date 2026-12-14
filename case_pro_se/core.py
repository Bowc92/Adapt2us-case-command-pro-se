"""Local case chronology and evidence metadata. No legal advice or filing."""
import sqlite3,hashlib
from pathlib import Path
from datetime import date
from contextlib import closing

class Cases:
    def __init__(self,path):
        self.path=path
        with closing(sqlite3.connect(path)) as db,db:
            db.executescript("CREATE TABLE IF NOT EXISTS cases(workspace TEXT,id TEXT,title TEXT,PRIMARY KEY(workspace,id)); CREATE TABLE IF NOT EXISTS entries(workspace TEXT,case_id TEXT,id TEXT,kind TEXT,day TEXT,description TEXT,source TEXT,PRIMARY KEY(workspace,case_id,id));")
    def create(self,workspace,id,title):
        if not all(isinstance(x,str) and 0<len(x)<=256 for x in (workspace,id,title)):
            raise ValueError("Invalid case")
        with closing(sqlite3.connect(self.path)) as db,db:
            db.execute("INSERT INTO cases VALUES(?,?,?)",(workspace,id,title))
    def add(self,workspace,case_id,id,kind,day,description,source):
        if kind not in ("event","manual_deadline","evidence","citation_candidate"):
            raise ValueError("Invalid entry type")
        if date.fromisoformat(day).isoformat()!=day or not description or not source:
            raise ValueError("Date, description and provenance required")
        with closing(sqlite3.connect(self.path)) as db,db:
            if not db.execute("SELECT 1 FROM cases WHERE workspace=? AND id=?",(workspace,case_id)).fetchone():
                raise ValueError("Case not found")
            db.execute("INSERT INTO entries VALUES(?,?,?,?,?,?,?)",(workspace,case_id,id,kind,day,description,source))
    def timeline(self,workspace,case_id):
        with closing(sqlite3.connect(self.path)) as db:
            return db.execute("SELECT id,kind,day,description,source FROM entries WHERE workspace=? AND case_id=? ORDER BY day,id",(workspace,case_id)).fetchall()

def evidence_digest(path):
    h=hashlib.sha256()
    with Path(path).open("rb") as f:
        for block in iter(lambda:f.read(65536),b""): h.update(block)
    return h.hexdigest()
