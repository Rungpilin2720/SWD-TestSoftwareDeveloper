## Question
![](/assets/q_acid.png)
## Response Section

### 1. ความหมายของ A, C, I, D

ACID คือคุณสมบัติ 4 อย่างของ **transaction** (ชุดคำสั่งที่ต้องถือเป็นงานหนึ่งหน่วย) ที่ทำให้ข้อมูลน่าเชื่อถือ

| ตัวอักษร | ชื่อ | ความหมาย | ตัวอย่าง (โอนเงิน A → B 100 บาท) |
| :-: | :-- | :-- | :-- |
| **A** | Atomicity | ทำสำเร็จทั้งหมด หรือไม่ทำเลย (all-or-nothing) ถ้าขั้นตอนใดล้มเหลว ทุกอย่างต้องถูก rollback | หักเงิน A สำเร็จ แต่เพิ่มเงิน B ล้มเหลว → ต้องคืนเงิน A ไม่ให้เงินหาย |
| **C** | Consistency | หลัง transaction จบ ข้อมูลต้องอยู่ในสถานะที่ถูกต้องตามกฎ (constraint, foreign key, unique, business rule) เสมอ จาก state ที่ถูกต้องไปสู่ state ที่ถูกต้อง | ยอดเงินรวมของ A + B ก่อนและหลังโอนต้องเท่าเดิม และยอดเงินห้ามติดลบ |
| **I** | Isolation | transaction ที่ทำงานพร้อมกันต้องไม่รบกวนกัน ผลลัพธ์ต้องเหมือนกับการทำทีละอัน (ตาม isolation level ที่เลือก) | สอง request โอนเงินจากบัญชี A พร้อมกัน ต้องไม่อ่านยอดเก่าซ้ำแล้วเขียนทับกัน (lost update) |
| **D** | Durability | เมื่อ commit แล้ว ข้อมูลต้องคงอยู่แม้ระบบล่ม ไฟดับ หรือ restart | ตอบว่า "โอนสำเร็จ" แล้ว เครื่อง DB ดับ เมื่อเปิดใหม่รายการโอนต้องยังอยู่ |

### 2. ฝั่งฐานข้อมูลรับผิดชอบอะไร / ฝั่งแอปพลิเคชันรับผิดชอบอะไร

**ฝั่งฐานข้อมูล (Database engine) รับผิดชอบ**
- **Atomicity** — จัดการ transaction log / undo เพื่อ rollback เมื่อ `ROLLBACK` หรือเมื่อเกิด error กลางทาง
- **Isolation** — ใช้ locking หรือ MVCC เพื่อแยก transaction ที่ทำพร้อมกัน ตาม isolation level (Read Committed, Repeatable Read, Serializable)
- **Durability** — เขียน Write-Ahead Log (WAL) ลงดิสก์ก่อนตอบ commit และกู้ข้อมูลจาก log เมื่อ crash
- **Consistency (ส่วนที่เป็นกฎของ schema)** — บังคับ `NOT NULL`, `UNIQUE`, `PRIMARY KEY`, `FOREIGN KEY`, `CHECK` ให้ไม่สามารถบันทึกข้อมูลที่ผิดกฎได้

**ฝั่งแอปพลิเคชัน (Developer) รับผิดชอบ**
- **กำหนดขอบเขตของ transaction ให้ถูกต้อง** — DB ไม่รู้ว่า "งานหนึ่งหน่วย" ของธุรกิจคืออะไร แอปต้องครอบคำสั่งที่ต้องสำเร็จพร้อมกันไว้ใน transaction เดียว (เช่น `transaction.atomic()` ใน Django) ถ้าแยก commit ทีละคำสั่ง Atomicity จะไม่เกิดขึ้น
- **Consistency ระดับ business rule** — กฎที่ DB บังคับด้วย constraint ไม่ได้ (เช่น "ลดราคาได้ไม่เกิน 50%", "ยอดคงเหลือต้องพอก่อนโอน") ต้องตรวจสอบและออกแบบ schema/constraint ในแอป
- **เลือกกลยุทธ์ควบคุม concurrency** — เลือก isolation level, ใช้ `select_for_update()` หรือ optimistic locking (version column) เพื่อกัน race condition
- **จัดการ error และ retry** — เมื่อเกิด deadlock / serialization failure ต้อง retry ทั้ง transaction
- **ไม่ทำงานที่ rollback ไม่ได้ใน transaction** — เช่น เรียก API ภายนอก ส่งอีเมล ก่อน commit (ควรทำหลัง commit เช่น `transaction.on_commit`)

ตัวอย่าง (Django)

```python
from django.db import transaction

@transaction.atomic                      # แอปกำหนดขอบเขต -> DB ทำให้ atomic
def transfer(from_id, to_id, amount):
    src = Account.objects.select_for_update().get(pk=from_id)   # แอปเลือก lock -> DB ทำ isolation
    dst = Account.objects.select_for_update().get(pk=to_id)
    if src.balance < amount:             # business rule อยู่ฝั่งแอป
        raise ValueError("insufficient funds")
    src.balance -= amount
    dst.balance += amount
    src.save()
    dst.save()
```

**สรุป:** DB ให้ "เครื่องมือ" (rollback, lock, log, constraint) แต่แอปต้อง "ใช้เครื่องมือเหล่านั้นอย่างถูกต้อง" ACID จึงจะเกิดขึ้นจริง
