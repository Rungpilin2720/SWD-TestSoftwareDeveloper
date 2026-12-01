## Question
![](/assets/q_data_format.png)
## Response Section

### เปรียบเทียบ JSON กับ Protocol Buffers (Protobuf)

| หัวข้อ | JSON | Protocol Buffers |
| :-- | :-- | :-- |
| รูปแบบข้อมูล | **Text** (UTF-8) | **Binary** |
| Schema | ไม่บังคับ (schema-less) อาจใช้ JSON Schema / OpenAPI เสริม | **บังคับ** ต้องนิยามใน `.proto` แล้ว generate code |
| ขนาดข้อมูล | ใหญ่กว่า (เก็บชื่อ field ซ้ำทุก record) | เล็กกว่า (ใช้ field number + encoding แบบกระชับ มักเล็กกว่า 3–10 เท่า) |
| ความเร็ว serialize/parse | ช้ากว่า | เร็วกว่า |
| มนุษย์อ่านได้ | ได้ (debug ง่าย ดูด้วย browser/curl ได้) | ไม่ได้โดยตรง ต้องมีเครื่องมือ decode |
| Type | จำกัด (string, number, boolean, null, array, object) ไม่มี int64 / bytes / date โดยตรง | มี type ชัดเจน (int32/int64, bytes, enum, ...) |
| การรองรับ | ทุกภาษา ทุก browser (native ใน JavaScript) | ต้องใช้ library/generated code ของแต่ละภาษา ใน browser ต้องมี gRPC-Web |
| ใช้กับ | REST API, Web/Mobile ทั่วไป | gRPC, microservices ภายใน, ระบบที่ต้องการ performance สูง |
| การพัฒนา Schema | แก้ได้อิสระ แต่ไม่มีใครบังคับให้เข้ากันได้ | ออกแบบให้ backward/forward compatible ได้ (เพิ่ม field ใหม่โดยใช้ field number ใหม่) |

### JSON

**ข้อดี**
- อ่านและเขียนง่าย debug ง่าย เรียนรู้เร็ว
- รองรับทุกภาษาและทุกแพลตฟอร์ม โดยเฉพาะ browser และ JavaScript
- ยืดหยุ่น ไม่ต้อง compile/generate code ทดลองเปลี่ยนโครงสร้างได้ทันที
- เครื่องมือและ ecosystem เยอะ (Postman, curl, browser devtools)

**ข้อเสีย**
- ขนาดใหญ่และ parse ช้ากว่า เมื่อข้อมูลมาก/ถี่ จะกิน bandwidth และ CPU
- ไม่มี schema บังคับ จึงเกิดปัญหา field หาย, type ผิด ได้ง่าย
- type จำกัด (ตัวเลขใหญ่เกิน 2^53 ใน JavaScript เสียความแม่นยำ, ไม่มี binary, ไม่มี date)
- ไม่มี comment, ไม่รองรับ streaming ในตัว

### Protocol Buffers

**ข้อดี**
- ขนาดเล็กและเร็ว เหมาะกับระบบที่ traffic สูงหรือ bandwidth จำกัด
- Schema ชัดเจนและ type-safe: generated code ตรวจสอบ type ตั้งแต่ตอน compile
- รองรับการเปลี่ยนแปลง schema แบบเข้ากันได้ย้อนหลัง/ไปข้างหน้า
- เป็นพื้นฐานของ gRPC ที่รองรับ streaming สองทาง และ generate client/server ได้ทุกภาษา

**ข้อเสีย**
- อ่านไม่ออกด้วยตา debug ยากกว่า ต้องมีเครื่องมือเฉพาะ
- ต้องจัดการไฟล์ `.proto` และขั้นตอน generate code เพิ่ม ทำให้ workflow ซับซ้อนขึ้น
- รองรับ browser ไม่ตรงไปตรงมา (ต้องใช้ gRPC-Web / proxy)
- แก้ schema ต้องระวังกฎ เช่น ห้ามเปลี่ยน field number หรือ type ของ field เดิม

### เลือกใช้เมื่อไหร่

- **JSON**: public API, ระบบที่เชื่อมกับ web/mobile, ทีมเล็กที่ต้องการความเร็วในการพัฒนา, ข้อมูลไม่ใหญ่มาก
- **Protobuf**: การสื่อสารระหว่าง microservice ภายใน, ระบบ real-time / throughput สูง, IoT หรือ mobile ที่ประหยัด bandwidth, ที่ต้องการ contract ที่เข้มงวด

ในทางปฏิบัติมักใช้ร่วมกัน: ภายนอกให้บริการเป็น REST + JSON และภายในระหว่าง service ใช้ gRPC + Protobuf
