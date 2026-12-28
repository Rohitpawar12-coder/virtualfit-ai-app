"""SQLite by default; PostgreSQL when DATABASE_URL is set. Write SQL with ? placeholders."""
import os, sqlite3
from contextlib import closing

TABLES = [
    "garments(id {id}, name TEXT, kind TEXT, gender TEXT, color TEXT, description TEXT, image TEXT)",
    "users(id {id}, name TEXT, email TEXT UNIQUE, salt {blob}, hash {blob})",
    "sessions(token TEXT PRIMARY KEY, user_id INTEGER, expires DOUBLE PRECISION)",
    "user_favorites(user_id INTEGER, garment_id INTEGER, PRIMARY KEY(user_id, garment_id))",
    "owners(garment_id INTEGER PRIMARY KEY, user_id INTEGER)",
    "resets(email TEXT PRIMARY KEY, code TEXT, expires DOUBLE PRECISION, tries INTEGER)",
]
duplicate = (sqlite3.IntegrityError,)
ready = set()


def query(sql, args=()) -> list[dict]:
    global duplicate
    url = os.getenv("DATABASE_URL")
    if url:
        import psycopg
        from psycopg.rows import dict_row
        duplicate = (psycopg.IntegrityError,)
        with psycopg.connect(url, row_factory=dict_row) as db:
            if url not in ready:
                for t in TABLES:
                    db.execute("CREATE TABLE IF NOT EXISTS " + t.format(id="SERIAL PRIMARY KEY", blob="BYTEA"))
                ready.add(url)
            cur = db.execute(sql.replace("?", "%s"), args)
            return cur.fetchall() if cur.description else []
    with closing(sqlite3.connect(os.getenv("DB_PATH", "virtualfit.db"))) as db, db:
        db.row_factory = sqlite3.Row
        for t in TABLES:
            db.execute("CREATE TABLE IF NOT EXISTS " + t.format(id="INTEGER PRIMARY KEY AUTOINCREMENT", blob="BLOB"))
        return [dict(r) for r in db.execute(sql, args).fetchall()]
