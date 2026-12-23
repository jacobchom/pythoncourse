from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.utils import timezone

LEVELS = [("gcse", "GCSE"), ("alevel", "A-level")]
BOARDS = [
    ("aqa", "AQA"),
    ("edexcel", "Pearson Edexcel"),
    ("ocr", "OCR"),
    ("wjec", "WJEC / Eduqas"),
    ("ccea", "CCEA"),
    ("caie", "Cambridge International"),
    ("other", "Other"),
]
GRADES = [(g, g) for g in "9 8 7 6 5 4 3 2 1 A* A B C D E".split()]


class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, models.CASCADE, related_name="profile")
    pseudonym = models.CharField(
        max_length=20,
        unique=True,
        validators=[RegexValidator(r"^[A-Za-z0-9_-]{3,20}$", "Use 3 to 20 letters, numbers, - or _.")],
        help_text="The only name other students see. Don't use your real name or school.",
    )
    level = models.CharField(max_length=10, choices=LEVELS, default="gcse")
    new_cards_per_day = models.PositiveSmallIntegerField(default=20, validators=[MaxValueValidator(200)])
    study_days_goal = models.PositiveSmallIntegerField(
        "Study days per week",
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(7)],
        help_text="The other days are rest days and never break your streak.",
    )
    trusted = models.BooleanField(default=False, help_text="Posts appear without waiting for a moderator.")
    suspended = models.BooleanField(default=False, help_text="Cannot share, comment or submit resources.")
    is_moderator = models.BooleanField(default=False)
    is_reviewer = models.BooleanField(default=False)

    def __str__(self):
        return self.pseudonym


class Subject(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="subjects")
    name = models.CharField(max_length=60)
    level = models.CharField(max_length=10, choices=LEVELS)
    board = models.CharField("Exam board", max_length=10, choices=BOARDS)
    target_grade = models.CharField(max_length=2, choices=GRADES, blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Topic(models.Model):
    subject = models.ForeignKey(Subject, models.CASCADE, related_name="topics")
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["subject", "name"], name="unique_topic")]

    def __str__(self):
        return self.name


class Exam(models.Model):
    subject = models.ForeignKey(Subject, models.CASCADE, related_name="exams")
    name = models.CharField(max_length=60)
    date = models.DateField()

    class Meta:
        ordering = ["date"]

    def __str__(self):
        return self.name

    @property
    def days_left(self):
        return (self.date - timezone.localdate()).days


class StudyDay(models.Model):
    """One row per day on which someone reviewed a card, logged marks or worked on coursework."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="study_days")
    date = models.DateField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "date"], name="unique_study_day")]

    @classmethod
    def record(cls, user):
        cls.objects.get_or_create(user=user, date=timezone.localdate())


class Attempt(models.Model):
    """One counted try at something limited. See core/limits.py. Rows are deleted after a day."""

    action = models.CharField(max_length=30)
    key = models.CharField(max_length=64)
    created = models.DateTimeField(db_index=True)

    class Meta:
        indexes = [models.Index(fields=["action", "key", "created"], name="attempt_lookup")]
