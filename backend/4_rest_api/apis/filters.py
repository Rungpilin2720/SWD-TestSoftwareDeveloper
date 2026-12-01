from django_filters import FilterSet, filters

from .models import Classroom, Gender, School, Student, Teacher


class SchoolFilter(FilterSet):
    name = filters.CharFilter(lookup_expr='icontains')

    class Meta:
        model = School
        fields = ['name']


class ClassroomFilter(FilterSet):
    school = filters.NumberFilter(field_name='school_id')

    class Meta:
        model = Classroom
        fields = ['school']


class _PersonFilter(FilterSet):
    first_name = filters.CharFilter(lookup_expr='icontains')
    last_name = filters.CharFilter(lookup_expr='icontains')
    gender = filters.ChoiceFilter(choices=Gender.choices)


class TeacherFilter(_PersonFilter):
    # A teacher has no direct school: it is reached through the classrooms
    school = filters.NumberFilter(field_name='classrooms__school_id', distinct=True)
    classroom = filters.NumberFilter(field_name='classrooms__id', distinct=True)

    class Meta:
        model = Teacher
        fields = ['school', 'classroom', 'first_name', 'last_name', 'gender']


class StudentFilter(_PersonFilter):
    school = filters.NumberFilter(field_name='classroom__school_id')
    classroom = filters.NumberFilter(field_name='classroom_id')

    class Meta:
        model = Student
        fields = ['school', 'classroom', 'first_name', 'last_name', 'gender']
