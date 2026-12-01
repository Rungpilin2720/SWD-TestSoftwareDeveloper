## Question
![](/assets/q_idempotency.png)
## Response Section

### Idempotency คืออะไร

**Idempotent** คือ การเรียก operation เดิมด้วย input เดิม **ซ้ำกี่ครั้งก็ตาม ผลลัพธ์ที่เกิดกับระบบ (state ฝั่ง server) ต้องเหมือนกับเรียกครั้งเดียว**

ใน RESTful API สำคัญเพราะเครือข่ายไม่น่าเชื่อถือ: client ส่ง request แล้ว timeout โดยไม่รู้ว่า server ทำสำเร็จหรือยัง จึงต้อง **retry** (หรือผู้ใช้กดปุ่มซ้ำ) ถ้า API ไม่ idempotent จะเกิดผลข้างเคียงซ้ำ เช่น ตัดเงิน 2 ครั้ง สร้างออเดอร์ซ้ำ

#### HTTP methods กับ idempotency

| Method | Safe (ไม่แก้ข้อมูล) | Idempotent | หมายเหตุ |
| :-- | :-: | :-: | :-- |
| GET, HEAD, OPTIONS | ✅ | ✅ | อ่านอย่างเดียว |
| PUT | ❌ | ✅ | แทนที่ resource ด้วยค่าเดิมกี่ครั้งผลก็เท่าเดิม |
| DELETE | ❌ | ✅ | ลบครั้งแรกสำเร็จ ครั้งต่อไป resource ไม่อยู่แล้ว state เหมือนเดิม (status code อาจต่างเป็น 404 ได้) |
| POST | ❌ | ❌ | สร้าง resource ใหม่ทุกครั้งที่เรียก |
| PATCH | ❌ | ขึ้นกับการออกแบบ | `{"name": "x"}` idempotent แต่ `{"balance": "+100"}` ไม่ใช่ |

#### วิธี implement ให้ POST (เช่น จ่ายเงิน) เป็น idempotent: **Idempotency-Key**

1. client สร้าง key ที่ไม่ซ้ำ (เช่น UUID) ต่อ 1 การกระทำ แล้วส่งใน header `Idempotency-Key`
2. server เก็บ `key → response` ที่ประมวลผลแล้ว
3. ถ้า key เดิมมาซ้ำ server **ไม่ประมวลผลใหม่** แต่คืน response เดิม
4. ถ้า key เดิมแต่ body ต่างกัน ให้ตอบ `422/409` (ใช้ key ผิดวัตถุประสงค์)
5. key ควรมีอายุ (TTL) เช่น 24 ชั่วโมง

#### ตัวอย่าง code (Python / Django REST Framework)

```python
import hashlib
import json

from django.db import IntegrityError, transaction
from rest_framework.response import Response
from rest_framework.views import APIView


class IdempotencyRecord(models.Model):
    key = models.CharField(max_length=255, unique=True)   # unique ช่วยกัน race condition
    request_hash = models.CharField(max_length=64)
    response_body = models.JSONField(null=True)
    status_code = models.PositiveSmallIntegerField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)


class PaymentView(APIView):
    def post(self, request):
        key = request.headers.get("Idempotency-Key")
        if not key:
            return Response({"detail": "Idempotency-Key header is required"}, status=400)

        request_hash = hashlib.sha256(
            json.dumps(request.data, sort_keys=True).encode()
        ).hexdigest()

        try:
            with transaction.atomic():
                # unique constraint ทำให้มีเพียง request เดียวที่สร้าง record ได้
                record = IdempotencyRecord.objects.create(key=key, request_hash=request_hash)
                payment = Payment.objects.create(**request.data)   # งานจริง (ทำครั้งเดียว)
                body = {"payment_id": payment.id, "status": "paid"}
                record.response_body, record.status_code = body, 201
                record.save()
                return Response(body, status=201)
        except IntegrityError:
            # key นี้ถูกใช้แล้ว
            record = IdempotencyRecord.objects.get(key=key)
            if record.request_hash != request_hash:
                return Response({"detail": "Key reused with a different payload"}, status=422)
            if record.status_code is None:   # request แรกยังประมวลผลอยู่
                return Response({"detail": "Request in progress"}, status=409)
            return Response(record.response_body, status=record.status_code)  # คืนผลเดิม
```

ตัวอย่างการเรียกซ้ำ

```
POST /payments   Idempotency-Key: 7d1c...   {"amount": 100}   -> 201 {"payment_id": 1}
POST /payments   Idempotency-Key: 7d1c...   {"amount": 100}   -> 201 {"payment_id": 1}  (ไม่ตัดเงินซ้ำ)
```

**แนวทางอื่นที่ช่วยให้ idempotent:** ใช้ `PUT` แทน `POST` เมื่อ client กำหนด id เอง, ใช้ unique constraint ที่ business key (เช่น order number), และออกแบบ operation เป็น "set to value" แทน "increment"
