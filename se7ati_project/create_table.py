import MySQLdb

try:
    db = MySQLdb.connect(host='localhost', user='root', passwd='admin123', db='shiha')
    c = db.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS se7ati_app_message (
            id bigint AUTO_INCREMENT PRIMARY KEY,
            value LONGTEXT,
            date datetime(6),
            user_id bigint,
            room_id bigint
        )
    """)
    db.commit()
    print("Table created successfully")
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()
