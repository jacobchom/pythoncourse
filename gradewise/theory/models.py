from urllib.parse import urlsplit

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.urls import reverse
from django.utils import timezone

from core.models import BOARDS, Subject, Topic

OFFICIAL_SITES = (
    "aqa.org.uk", "pearson.com", "ocr.org.uk", "wjec.co.uk", "eduqas.co.uk", "ccea.org.uk",
    "cambridgeinternational.org",
)


def official_link(url):
    parts = urlsplit(url)
    host = (parts.hostname or "").lower()
    if parts.scheme != "https" or not any(host == s or host.endswith("." + s) for s in OFFICIAL_SITES):
        raise ValidationError("Use an https link to the exam board's own website.")


def not_future(day):
    if day > timezone.localdate():
        raise ValidationError("That date is in the future.")


class Paper(models.Model):
    SERIES = [("jun", "June"), ("nov", "November"), ("jan", "January"), ("mock", "Mock"), ("spec", "Specimen")]

    subject = models.ForeignKey(Subject, models.CASCADE, related_name="papers")
    board = models.CharField("Exam board", max_length=10, choices=BOARDS)
    year = models.PositiveSmallIntegerField(validators=[MinValueValidator(1990)])
    series = models.CharField(max_length=5, choices=SERIES, default="jun")
    name = models.CharField("Paper", max_length=60, help_text="For example: Paper 1 Higher")
    url = models.URLField(
        "Link to the paper", blank=True, validators=[official_link],
        help_text="Optional. Must be on the exam board's website.")
    sat_on = models.DateField("Date you did it", default=timezone.localdate, validators=[not_future])

    class Meta:
        ordering = ["-sat_on", "-pk"]

    def __str__(self):
        return f"{self.name}, {self.get_series_display()} {self.year}"

    def get_absolute_url(self):
        return reverse("paper", args=[self.pk])

    @property
    def score(self):
        got = sum(q.marks for q in self.questions.all())
        out_of = sum(q.out_of for q in self.questions.all())
        return {"got": got, "out_of": out_of, "percent": round(100 * got / out_of) if out_of else None}


class Question(models.Model):
    ERRORS = [
        ("knowledge", "Didn't know it"),
        ("technique", "Exam technique"),
        ("misread", "Misread the question"),
        ("careless", "Careless slip"),
    ]

    paper = models.ForeignKey(Paper, models.CASCADE, related_name="questions")
    number = models.CharField("Question", max_length=10)
    topic = models.ForeignKey(Topic, models.SET_NULL, null=True, blank=True, related_name="questions")
    marks = models.PositiveSmallIntegerField("Marks you got")
    out_of = models.PositiveSmallIntegerField("Marks available", validators=[MinValueValidator(1)])
    error = models.CharField("Why you lost marks", max_length=10, choices=ERRORS, blank=True)
    note = models.TextField("What you got wrong", blank=True, max_length=1000)

    class Meta:
        ordering = ["pk"]
        constraints = [
            models.CheckConstraint(condition=models.Q(marks__lte=models.F("out_of")), name="marks_within_total")]

    def __str__(self):
        return f"Q{self.number}"

    @property
    def lost(self):
        return self.out_of - self.marks
