import sqlite3
from datetime import datetime, timezone
import psycopg2
from psycopg2.extras import execute_values

SQLITE_PATH = r"D:\AI Generated\ASKHR_KW\apps\api\prisma\dev.db"
PG_DSN = "postgresql://askhr:askhr_secret@localhost:5432/askhrdb"

TABLES_ORDER = [
    "Employee",
    "HRPolicy",
    "Conversation",
    "LeaveRequest",
    "SupportTicket",
    "ActivityLog",
    "JobPosition",
    "CVAnalysis",
]

TIME_COLUMNS = {
    "Employee": {"createdAt"},
    "HRPolicy": {"effectiveDate"},
    "Conversation": {"createdAt"},
    "LeaveRequest": {"startDate", "endDate", "createdAt"},
    "SupportTicket": {"createdAt", "resolvedAt"},
    "ActivityLog": {"createdAt"},
    "JobPosition": {"createdAt", "updatedAt"},
    "CVAnalysis": {"createdAt"},
}

BOOL_COLUMNS = {
    "JobPosition": {"isActive"},
}

def quote_ident(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'

def normalize_datetime(value):
    if value is None:
        return None
    if isinstance(value, (int, float)):
        sec = float(value)
        if sec > 10_000_000_000:
            sec = sec / 1000.0
        return datetime.fromtimestamp(sec, tz=timezone.utc).replace(tzinfo=None)
    if isinstance(value, str):
        s = value.strip()
        if not s:
            return None
        if s.isdigit():
            sec = float(s)
            if sec > 10_000_000_000:
                sec = sec / 1000.0
            return datetime.fromtimestamp(sec, tz=timezone.utc).replace(tzinfo=None)
        s = s.replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(s)
            if dt.tzinfo is not None:
                dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
            return dt
        except Exception:
            return None
    return value

def normalize_bool(value):
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value != 0
    if isinstance(value, str):
        s = value.strip().lower()
        return s in {"1", "true", "t", "yes", "y"}
    return bool(value)

def fetch_sqlite_rows(cur, table):
    cur.execute(f"SELECT * FROM {table}")
    cols = [d[0] for d in cur.description]
    rows = cur.fetchall()
    return cols, rows

def transform_value(table, col, v):
    if col in TIME_COLUMNS.get(table, set()):
        return normalize_datetime(v)
    if col in BOOL_COLUMNS.get(table, set()):
        return normalize_bool(v)
    if isinstance(v, bytes):
        return v.decode("utf-8", errors="ignore")
    return v

def main():
    sqlite_conn = sqlite3.connect(SQLITE_PATH)
    sqlite_conn.row_factory = sqlite3.Row
    s_cur = sqlite_conn.cursor()

    pg_conn = psycopg2.connect(PG_DSN)
    pg_conn.autocommit = False
    p_cur = pg_conn.cursor()

    try:
        for table in TABLES_ORDER:
            cols, rows = fetch_sqlite_rows(s_cur, table)
            q_table = quote_ident(table)

            p_cur.execute(f"TRUNCATE TABLE {q_table} CASCADE")

            if not rows:
                print(f"{table}: no rows")
                continue

            q_cols = [quote_ident(c) for c in cols]
            values = [tuple(transform_value(table, c, r[c]) for c in cols) for r in rows]

            sql = f"INSERT INTO {q_table} ({', '.join(q_cols)}) VALUES %s"
            execute_values(p_cur, sql, values, page_size=200)
            print(f"{table}: inserted {len(values)} rows")

        pg_conn.commit()
        print("Data migration completed successfully")
    except Exception as e:
        pg_conn.rollback()
        print(f"Migration failed: {e}")
        raise
    finally:
        p_cur.close()
        pg_conn.close()
        s_cur.close()
        sqlite_conn.close()

if __name__ == "__main__":
    main()
