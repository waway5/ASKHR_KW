import psycopg2

conn = psycopg2.connect("postgresql://askhr:askhr_secret@localhost:5432/askhrdb")
cur = conn.cursor()

cur.execute('''
WITH ranked AS (
  SELECT id, title, "effectiveDate",
         ROW_NUMBER() OVER (
           PARTITION BY title
           ORDER BY "effectiveDate" DESC, id DESC
         ) AS rn
  FROM "HRPolicy"
)
DELETE FROM "HRPolicy" p
USING ranked r
WHERE p.id = r.id
  AND r.rn > 1
RETURNING p.id, p.title;
''')

deleted = cur.fetchall()
conn.commit()

print(f"deleted_duplicates: {len(deleted)}")
for row in deleted:
    print(f"deleted | {row[0]} | {row[1]}")

cur.execute('SELECT title, COUNT(*) FROM "HRPolicy" GROUP BY title ORDER BY title')
print('\nremaining_counts:')
for t, c in cur.fetchall():
    print(f"{c}x | {t}")

cur.close()
conn.close()
