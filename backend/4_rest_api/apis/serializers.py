from rest_framework import serializers

from .models import Classroom, School, Student, Teacher


# ---------------------------------------------------------------- School
class SchoolSerializer(serializers.ModelSerializer):
    """Used for list / create / update."""

    class Meta:
        model = School
        fields = ['id', 'name', 'abbreviation', 'address']


class SchoolDetailSerializer(SchoolSerializer):
    """Detail view: adds the number of classrooms, teachers and students.

    The counts are annotated in the queryset (see SchoolViewSet) so that the
    detail endpoint costs a single query.
    """

    classroom_count = serializers.IntegerField(read_only=True)
    teacher_count = serializers.IntegerField(read_only=True)
    student_count = serializers.IntegerField(read_only=True)

    class Meta(SchoolSerializer.Meta):
        fields = SchoolSerializer.Meta.fields + [
            'classroom_count',
            'teacher_count',
            'student_count',
        ]


# ------------------------------------------------------------- Classroom
class ClassroomSerializer(serializers.ModelSerializer):
    """Used for list / create / update."""

    class Meta:
        model = Classroom
        fields = ['id', 'school', 'grade', 'room']
    # Uniqueness of (school, grade, room) is enforced by DRF's UniqueTogetherValidator,
    # which is generated automatically from the model's UniqueConstraint.


class _TeacherSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Teacher
        fields = ['id', 'first_name', 'last_name', 'gender']


class _StudentSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = ['id', 'first_name', 'last_name', 'gender']


class ClassroomDetailSerializer(ClassroomSerializer):
    """Detail view: adds the list of teachers and students."""

    teachers = _TeacherSummarySerializer(many=True, read_only=True)
    students = _StudentSummarySerializer(many=True, read_only=True)

    class Meta(ClassroomSerializer.Meta):
        fields = ClassroomSerializer.Meta.fields + ['teachers', 'students']


# --------------------------------------------------------------- Teacher
class TeacherSerializer(serializers.ModelSerializer):
    """Used for list / create / update. Classrooms are written as a list of ids."""

    classrooms = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Classroom.objects.all(), required=False
    )

    class Meta:
        model = Teacher
        fields = ['id', 'first_name', 'last_name', 'gender', 'classrooms']


class _ClassroomSummarySerializer(serializers.ModelSerializer):
    school_name = serializers.CharField(source='school.name', read_only=True)

    class Meta:
        model = Classroom
        fields = ['id', 'school', 'school_name', 'grade', 'room']


class TeacherDetailSerializer(TeacherSerializer):
    """Detail view: classrooms are expanded to objects."""

    classrooms = _ClassroomSummarySerializer(many=True, read_only=True)


# --------------------------------------------------------------- Student
class StudentSerializer(serializers.ModelSerializer):
    """Used for list / create / update. Classroom is written as an id."""

    class Meta:
        model = Student
        fields = ['id', 'first_name', 'last_name', 'gender', 'classroom']


class StudentDetailSerializer(StudentSerializer):
    """Detail view: classroom is expanded to an object."""

    classroom = _ClassroomSummarySerializer(read_only=True)
