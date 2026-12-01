from rest_framework import viewsets

from apis.filters import TeacherFilter
from apis.models import Teacher
from apis.serializers import TeacherDetailSerializer, TeacherSerializer


class TeacherViewSet(viewsets.ModelViewSet):
    filterset_class = TeacherFilter

    def get_queryset(self):
        queryset = Teacher.objects.all()
        if self.action == 'retrieve':
            queryset = queryset.prefetch_related('classrooms__school')
        else:
            queryset = queryset.prefetch_related('classrooms')
        return queryset

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return TeacherDetailSerializer
        return TeacherSerializer
