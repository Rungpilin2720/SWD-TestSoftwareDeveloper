from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Classroom, School, Student, Teacher


class BaseAPITestCase(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user('tester', password='pass')

        cls.school_a = School.objects.create(
            name='Alpha Wittaya School', abbreviation='AWS', address='1 Alpha Rd'
        )
        cls.school_b = School.objects.create(
            name='Beta School', abbreviation='BS', address='2 Beta Rd'
        )
        cls.a_1_1 = Classroom.objects.create(school=cls.school_a, grade=1, room=1)
        cls.a_1_2 = Classroom.objects.create(school=cls.school_a, grade=1, room=2)
        cls.b_2_1 = Classroom.objects.create(school=cls.school_b, grade=2, room=1)

        cls.t_anna = Teacher.objects.create(
            first_name='Anna', last_name='Smith', gender='female'
        )
        cls.t_anna.classrooms.set([cls.a_1_1, cls.a_1_2])  # teaches 2 classrooms
        cls.t_bob = Teacher.objects.create(
            first_name='Bob', last_name='Jones', gender='male'
        )
        cls.t_bob.classrooms.set([cls.a_1_1, cls.b_2_1])  # teaches in 2 schools

        cls.s_cat = Student.objects.create(
            first_name='Cat', last_name='Lee', gender='female', classroom=cls.a_1_1
        )
        cls.s_dan = Student.objects.create(
            first_name='Dan', last_name='Kim', gender='male', classroom=cls.a_1_1
        )
        cls.s_eve = Student.objects.create(
            first_name='Eve', last_name='Poe', gender='female', classroom=cls.b_2_1
        )

    def setUp(self):
        self.client.force_authenticate(self.user)
        # The project lists BrowsableAPIRenderer first, which rewrites 204 to 200
        # for browsers. Ask for JSON explicitly like a real API client would.
        self.client.defaults['HTTP_ACCEPT'] = 'application/json'


class AuthTests(APITestCase):
    def test_requires_authentication(self):
        self.assertIn(self.client.get('/api/v1/schools/').status_code, (401, 403))


class SchoolAPITests(BaseAPITestCase):
    def test_crud(self):
        payload = {'name': 'Gamma', 'abbreviation': 'G', 'address': '3 Gamma Rd'}
        created = self.client.post('/api/v1/schools/', payload, format='json')
        self.assertEqual(created.status_code, 201)
        pk = created.data['id']

        updated = self.client.patch(
            f'/api/v1/schools/{pk}/', {'abbreviation': 'GG'}, format='json'
        )
        self.assertEqual(updated.data['abbreviation'], 'GG')

        self.assertEqual(self.client.delete(f'/api/v1/schools/{pk}/').status_code, 204)
        self.assertFalse(School.objects.filter(pk=pk).exists())

    def test_create_requires_name(self):
        response = self.client.post(
            '/api/v1/schools/', {'abbreviation': 'X', 'address': 'y'}, format='json'
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('name', response.data)

    def test_filter_by_name(self):
        response = self.client.get('/api/v1/schools/', {'name': 'alpha'})
        self.assertEqual([s['id'] for s in response.data], [self.school_a.id])

    def test_detail_counts(self):
        response = self.client.get(f'/api/v1/schools/{self.school_a.id}/')
        self.assertEqual(response.data['classroom_count'], 2)
        self.assertEqual(response.data['teacher_count'], 2)  # Anna + Bob, no double count
        self.assertEqual(response.data['student_count'], 2)

    def test_list_has_no_counts(self):
        response = self.client.get('/api/v1/schools/')
        self.assertNotIn('classroom_count', response.data[0])


class ClassroomAPITests(BaseAPITestCase):
    def test_create_and_duplicate_rejected(self):
        payload = {'school': self.school_a.id, 'grade': 3, 'room': 1}
        self.assertEqual(
            self.client.post('/api/v1/classrooms/', payload, format='json').status_code,
            201,
        )
        duplicate = self.client.post('/api/v1/classrooms/', payload, format='json')
        self.assertEqual(duplicate.status_code, 400)

    def test_filter_by_school(self):
        response = self.client.get('/api/v1/classrooms/', {'school': self.school_b.id})
        self.assertEqual([c['id'] for c in response.data], [self.b_2_1.id])

    def test_detail_lists_teachers_and_students(self):
        response = self.client.get(f'/api/v1/classrooms/{self.a_1_1.id}/')
        self.assertEqual(
            sorted(t['first_name'] for t in response.data['teachers']), ['Anna', 'Bob']
        )
        self.assertEqual(
            sorted(s['first_name'] for s in response.data['students']), ['Cat', 'Dan']
        )

    def test_update_and_delete(self):
        url = f'/api/v1/classrooms/{self.a_1_2.id}/'
        self.assertEqual(
            self.client.patch(url, {'room': 9}, format='json').data['room'], 9
        )
        self.assertEqual(self.client.delete(url).status_code, 204)


class TeacherAPITests(BaseAPITestCase):
    def test_create_with_many_classrooms(self):
        payload = {
            'first_name': 'Zed',
            'last_name': 'Ng',
            'gender': 'other',
            'classrooms': [self.a_1_1.id, self.b_2_1.id],
        }
        response = self.client.post('/api/v1/teachers/', payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Teacher.objects.get(pk=response.data['id']).classrooms.count(), 2
        )

    def test_invalid_gender(self):
        payload = {'first_name': 'A', 'last_name': 'B', 'gender': 'x'}
        response = self.client.post('/api/v1/teachers/', payload, format='json')
        self.assertEqual(response.status_code, 400)

    def test_filters(self):
        def ids(**params):
            response = self.client.get('/api/v1/teachers/', params)
            self.assertEqual(response.status_code, 200)
            return sorted(t['id'] for t in response.data)

        both = sorted([self.t_anna.id, self.t_bob.id])
        self.assertEqual(ids(school=self.school_a.id), both)  # no duplicates
        self.assertEqual(ids(school=self.school_b.id), [self.t_bob.id])
        self.assertEqual(ids(classroom=self.a_1_2.id), [self.t_anna.id])
        self.assertEqual(ids(first_name='ann'), [self.t_anna.id])
        self.assertEqual(ids(last_name='jon'), [self.t_bob.id])
        self.assertEqual(ids(gender='male'), [self.t_bob.id])
        self.assertEqual(ids(school=self.school_a.id, gender='female'), [self.t_anna.id])

    def test_detail_lists_classrooms(self):
        response = self.client.get(f'/api/v1/teachers/{self.t_bob.id}/')
        self.assertEqual(len(response.data['classrooms']), 2)
        self.assertEqual(
            {c['school_name'] for c in response.data['classrooms']},
            {'Alpha Wittaya School', 'Beta School'},
        )

    def test_update_classrooms_and_delete(self):
        url = f'/api/v1/teachers/{self.t_anna.id}/'
        self.client.patch(url, {'classrooms': [self.b_2_1.id]}, format='json')
        self.assertEqual(
            list(self.t_anna.classrooms.values_list('id', flat=True)), [self.b_2_1.id]
        )
        self.assertEqual(self.client.delete(url).status_code, 204)


class StudentAPITests(BaseAPITestCase):
    def test_create_requires_classroom(self):
        payload = {'first_name': 'N', 'last_name': 'M', 'gender': 'male'}
        response = self.client.post('/api/v1/students/', payload, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('classroom', response.data)

        payload['classroom'] = self.a_1_2.id
        self.assertEqual(
            self.client.post('/api/v1/students/', payload, format='json').status_code,
            201,
        )

    def test_filters(self):
        def ids(**params):
            response = self.client.get('/api/v1/students/', params)
            self.assertEqual(response.status_code, 200)
            return sorted(s['id'] for s in response.data)

        self.assertEqual(
            ids(school=self.school_a.id), sorted([self.s_cat.id, self.s_dan.id])
        )
        self.assertEqual(ids(classroom=self.b_2_1.id), [self.s_eve.id])
        self.assertEqual(ids(first_name='da'), [self.s_dan.id])
        self.assertEqual(ids(last_name='lee'), [self.s_cat.id])
        self.assertEqual(
            ids(gender='female'), sorted([self.s_cat.id, self.s_eve.id])
        )

    def test_detail_has_classroom(self):
        response = self.client.get(f'/api/v1/students/{self.s_eve.id}/')
        self.assertEqual(response.data['classroom']['id'], self.b_2_1.id)
        self.assertEqual(response.data['classroom']['school_name'], 'Beta School')

    def test_update_and_delete(self):
        url = f'/api/v1/students/{self.s_cat.id}/'
        response = self.client.patch(url, {'classroom': self.a_1_2.id}, format='json')
        self.assertEqual(response.data['classroom'], self.a_1_2.id)
        self.assertEqual(self.client.delete(url).status_code, 204)
