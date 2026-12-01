## Question
![](/assets/q_indexing.png)
## Response Section

### Database index คืออะไร

Index คือโครงสร้างข้อมูลแยกอีกชุด (ส่วนใหญ่เป็น **B-Tree**, บางกรณีเป็น Hash, GIN, GiST) ที่เก็บค่าของคอลัมน์ที่เลือกแบบเรียงลำดับ พร้อมตัวชี้ไปยังแถวจริง เหมือน "ดัชนีท้ายเล่มหนังสือ" ทำให้ DB ไม่ต้องอ่านทั้งตาราง (full table scan) เพื่อหาข้อมูล

```sql
CREATE INDEX idx_student_last_name ON student (last_name);
-- Django: models.Index(fields=['last_name'])  หรือ  db_index=True
```

### ข้อดี

1. **อ่าน/ค้นหาเร็วขึ้นมาก** — การค้นด้วย `WHERE` เปลี่ยนจาก O(n) เป็นประมาณ O(log n)
2. **เร่ง `JOIN`** — index บน foreign key ช่วยให้ join ไม่ต้อง scan ทั้งตาราง
3. **เร่ง `ORDER BY` / `GROUP BY` / `MIN` / `MAX`** — ข้อมูลใน index เรียงอยู่แล้ว ไม่ต้อง sort ใหม่
4. **บังคับความไม่ซ้ำ** — `UNIQUE INDEX` ใช้ตรวจ unique constraint ได้อย่างมีประสิทธิภาพ
5. **Covering index** — ถ้า index มีคอลัมน์ที่ query ต้องการครบ DB อ่านจาก index อย่างเดียวได้ (index-only scan)
6. **Composite index** — ครอบคลุมหลายเงื่อนไขในครั้งเดียว เช่น `(school_id, grade)`

### ข้อจำกัด / ข้อเสีย

1. **เขียนช้าลง** — ทุก `INSERT` / `UPDATE` / `DELETE` ต้องอัปเดต index ทุกตัวที่เกี่ยวข้องด้วย ยิ่งมี index มาก write ยิ่งช้า
2. **ใช้พื้นที่เพิ่ม** — index เป็นข้อมูลอีกชุดที่ต้องเก็บใน disk และ memory (buffer cache)
3. **ไม่ได้ช่วยทุก query**
   - ตารางเล็ก หรือ query ที่ดึงข้อมูลเกือบทั้งตาราง optimizer จะเลือก full scan เองซึ่งเร็วกว่า
   - คอลัมน์ที่ **cardinality ต่ำ** (เช่น เพศ, สถานะ true/false) index แทบไม่ช่วย
   - เงื่อนไขที่ทำให้ใช้ index ไม่ได้ เช่น `WHERE LOWER(name) = ...` (ไม่มี functional index), `LIKE '%abc'` (wildcard นำหน้า), การ cast type
4. **Composite index มีกฎ leftmost prefix** — index `(a, b, c)` ช่วยเฉพาะ query ที่ใช้ `a`, `a,b`, `a,b,c` ไม่ช่วยถ้าใช้ `b` อย่างเดียว ลำดับคอลัมน์จึงสำคัญ
5. **ต้องดูแลรักษา** — index อาจบวม (bloat/fragmentation) ต้อง rebuild/vacuum เป็นระยะ และ index ที่ไม่ได้ใช้ควรถูกลบ
6. **สร้างบนตารางใหญ่ใช้เวลาและอาจ lock ตาราง** — ต้องวางแผน (เช่น `CREATE INDEX CONCURRENTLY` ใน PostgreSQL)

### แนวทางปฏิบัติ

- สร้าง index จากคอลัมน์ที่ใช้ใน `WHERE`, `JOIN`, `ORDER BY` บ่อยๆ และมี cardinality สูง
- ตรวจด้วย `EXPLAIN` / `EXPLAIN ANALYZE` ว่า query ใช้ index จริงหรือไม่ ก่อนและหลังสร้าง
- ตารางที่เน้นเขียนมาก ให้มี index เท่าที่จำเป็น
