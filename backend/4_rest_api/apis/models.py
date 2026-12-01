from django.db import models


class Gender(models.TextChoices):
    MALE = 'male', 'Male'
    FEMALE = 'female', 'Female'
    OTHER = 'other', 'Other'


class School(models.Model):
    name = models.CharField(max_length=255, unique=True)
    abbreviation = models.CharField(max_length=50)
    address = models.TextField()

    class Meta:
        ordering = ['id']

    def __str__(self):
        return self.name


class Classroom(models.Model):
    school = models.ForeignKey(
        School, on_delete=models.CASCADE, related_name='classrooms'
    )
    grade = models.PositiveSmallIntegerField(help_text='Grade / year level, e.g. 1-12')
    room = models.PositiveSmallIntegerField(help_text='Room / section number within the grade')

    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(
                fields=['school', 'grade', 'room'], name='unique_classroom_per_school'
            )
        ]

    def __str__(self):
        return f'{self.school.abbreviation} {self.grade}/{self.room}'


class Teacher(models.Model):
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10, choices=Gender.choices)
    # A teacher can teach in many classrooms, a classroom can have many teachers
    classrooms = models.ManyToManyField(
        Classroom, related_name='teachers', blank=True
    )

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.first_name} {self.last_name}'


class Student(models.Model):
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10, choices=Gender.choices)
    # A student belongs to exactly one classroom
    classroom = models.ForeignKey(
        Classroom, on_delete=models.CASCADE, related_name='students'
    )

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f'{self.first_name} {self.last_name}'
