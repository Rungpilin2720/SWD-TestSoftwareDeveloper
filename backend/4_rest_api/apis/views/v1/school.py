from django.db.models import Count
from rest_framework import viewsets

from apis.filters import SchoolFilter
from apis.models import School
from apis.serializers import SchoolDetailSerializer, SchoolSerializer


class SchoolViewSet(viewsets.ModelViewSet):
    filterset_class = SchoolFilter

    def get_queryset(self):
        queryset = School.objects.all()
        if self.action == 'retrieve':
            # distinct=True: joins across classrooms/teachers/students multiply rows
            queryset = queryset.annotate(
                classroom_count=Count('classrooms', distinct=True),
                teacher_count=Count('classrooms__teachers', distinct=True),
                student_count=Count('classrooms__students', distinct=True),
            )
        return queryset

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return SchoolDetailSerializer
        return SchoolSerializer
