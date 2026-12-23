from django.conf import settings
from django.db import models
from django.utils import timezone

from core.models import Subject, Topic


class CardContent(models.Model):
    """Shared by a student's own cards and the cards inside library decks."""

    FLASH, QUOTE, FACT, STAT = "flash", "quote", "fact", "stat"
    KINDS = [(FLASH, "Flashcard"), (QUOTE, "Quote"), (FACT, "Fact"), (STAT, "Number or stat")]
    MEMORISE = [QUOTE, FACT, STAT]

    kind = models.CharField("Type", max_length=10, choices=KINDS, default=FLASH)
    front = models.TextField(
        "Prompt", max_length=1000, help_text="What you'll be asked, such as a question or who says the quote.")
    back = models.TextField(
        "Answer", max_length=2000, blank=True,
        help_text="For a quote, the exact words. For a number, leave this blank or add an explanation.")
    value = models.CharField("Value", max_length=40, blank=True, help_text="Numbers only, such as 9.8 or 6.02e23.")
    unit = models.CharField("Unit", max_length=30, blank=True, help_text="Such as N/kg or %.")
    source = models.CharField("Where it's from", max_length=200, blank=True)

    class Meta:
        abstract = True

    @property
    def answer(self):
        if self.kind != self.STAT:
            return self.back
        return f"{self.value}{'' if self.unit == '%' else ' '}{self.unit}".strip()


class Card(CardContent):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="cards")
    subject = models.ForeignKey(Subject, models.CASCADE, related_name="cards")
    topic = models.ForeignKey(Topic, models.SET_NULL, null=True, blank=True, related_name="cards")
    question = models.ForeignKey(
        "theory.Question", models.SET_NULL, null=True, blank=True, related_name="cards", editable=False)
    created = models.DateTimeField(auto_now_add=True)
    # Scheduling. `memory` is FSRS's own record of the card; `due` is copied out so it can be queried.
    memory = models.JSONField(null=True, editable=False)
    due = models.DateTimeField(default=timezone.now, editable=False)
    learning = models.BooleanField(default=False, editable=False)
    reps = models.PositiveIntegerField(default=0, editable=False)
    introduced = models.DateField(null=True, editable=False)

    class Meta:
        ordering = ["-created", "-pk"]
        indexes = [models.Index(fields=["owner", "due"])]

    def __str__(self):
        return self.front[:60]


class ReviewLog(models.Model):
    RATINGS = [(1, "Again"), (2, "Hard"), (3, "Good"), (4, "Easy")]

    card = models.ForeignKey(Card, models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(choices=RATINGS)
    reviewed_at = models.DateTimeField()
    next_due = models.DateTimeField()

    class Meta:
        ordering = ["-reviewed_at", "-pk"]
