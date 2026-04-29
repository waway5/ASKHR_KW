import sqlite3

path = r"D:\AI Generated\ASKHR_KW\apps\api\prisma\dev.db"
conn = sqlite3.connect(path)
cur = conn.cursor()

tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'")]
print("tables:", tables)

for t in [
    "JobPosition",
    "CVAnalysis",
    "Employee",
    "LeaveRequest",
    "Conversation",
    "SupportTicket",
    "ActivityLog",
    "HRPolicy",
]:
    try:
        n = cur.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        print(f"{t}: {n}")
    except Exception as e:
        print(f"{t}: error ({e})")

conn.close()
