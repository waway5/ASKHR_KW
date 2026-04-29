import psycopg2

conn = psycopg2.connect("postgresql://askhr:askhr_secret@localhost:5432/askhrdb")
cur = conn.cursor()
cur.execute('SELECT email, name, role FROM "Employee" WHERE role IN (%s, %s) ORDER BY email', ('admin', 'hr_admin'))
rows = cur.fetchall()
for r in rows:
    print(f"{r[0]} | {r[1]} | {r[2]}")
cur.close()
conn.close()
