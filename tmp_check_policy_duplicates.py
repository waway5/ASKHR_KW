import psycopg2

conn = psycopg2.connect("postgresql://askhr:askhr_secret@localhost:5432/askhrdb")
cur = conn.cursor()

cur.execute('SELECT title, COUNT(*) FROM "HRPolicy" GROUP BY title HAVING COUNT(*) > 1 ORDER BY COUNT(*) DESC, title')
rows = cur.fetchall()
print('duplicate_titles:', len(rows))
for title, count in rows:
    print(f"{count}x | {title}")

cur.close()
conn.close()
