from rest_framework import viewsets

from apis.filters import StudentFilter
from apis.models import Student
from apis.serializers import StudentDetailSerializer, StudentSerializer


class StudentViewSet(viewsets.ModelViewSet):
    filterset_class = StudentFilter

    def get_queryset(self):
        queryset = Student.objects.all()
        if self.action == 'retrieve':
            queryset = queryset.select_related('classroom__school')
        return queryset

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return StudentDetailSerializer
        return StudentSerializer
