# REST API: School management (Django REST Framework)

Python 3.10+ (developed on 3.11).

```bash
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser      # the API requires authentication (Basic or Session)
python manage.py runserver
python manage.py test                 # 19 tests
```

Browse `http://localhost:8000/api/v1/` (log in at `/admin/` first), or use Basic auth:

```bash
curl -u admin:password http://localhost:8000/api/v1/schools/
```

## Data model (`apis/models.py`)

```
School 1 ──< Classroom >──< Teacher        (Teacher.classrooms: many-to-many)
                  1
                  └──< Student             (Student.classroom: exactly one)
```

| Model | Fields |
| :-- | :-- |
| School | `name` (unique), `abbreviation`, `address` |
| Classroom | `school`, `grade` (year level), `room`; unique per `(school, grade, room)` |
| Teacher | `first_name`, `last_name`, `gender`, `classrooms` |
| Student | `first_name`, `last_name`, `gender`, `classroom` |

`gender` is `male` / `female` / `other`. The exam text says "ทับ" for the second classroom
field; it is read as the room/section number (`room`), e.g. grade 1, room 2.

## Endpoints (`/api/v1/`)

Each resource has `GET list`, `POST`, `GET {id}`, `PUT/PATCH {id}`, `DELETE {id}`.

| Resource | Filters (query string) | Detail adds |
| :-- | :-- | :-- |
| `schools/` | `name` (contains, case-insensitive) | `classroom_count`, `teacher_count`, `student_count` |
| `classrooms/` | `school` (id) | `teachers[]`, `students[]` |
| `teachers/` | `school`, `classroom`, `first_name`, `last_name`, `gender` | `classrooms[]` (with school name) |
| `students/` | `school`, `classroom`, `first_name`, `last_name`, `gender` | `classroom` (with school name) |

Names are matched with "contains, case-insensitive"; `school`/`classroom`/`gender` match exactly.
Filters can be combined: `/api/v1/teachers/?school=1&gender=female`.

Writing: a teacher's classrooms are sent as ids (`"classrooms": [1, 2]`), a student's
classroom as an id (`"classroom": 1`, required).

## Design notes

- **List and detail use different serializers** (`apis/serializers.py`): lists stay light,
  detail expands the relations the exam asks for. `get_serializer_class` picks by action.
- **School counts are one query**: annotated with `Count(..., distinct=True)`.
  `distinct` matters, the joins multiply rows (a teacher in two classrooms of the same
  school is counted once).
- **Teacher filters by school/classroom** go through the many-to-many (`classrooms__school_id`)
  with `distinct=True`, so a teacher teaching in several matching classrooms appears once.
- Views are `ModelViewSet`s registered on a `DefaultRouter`; filtering is `django_filters`
  `FilterSet`s in `apis/filters.py`.
- Deleting a school deletes its classrooms and students (`CASCADE`); deleting a classroom
  deletes its students (a student cannot exist without a classroom) but only unlinks teachers.
- The project lists `BrowsableAPIRenderer` first, which rewrites `204` to `200` for
  browser-like clients. Clients sending `Accept: application/json` get the real `204`
  (the tests do this explicitly).
