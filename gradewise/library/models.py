from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.urls import reverse

from cards.models import CardContent
from core.models import BOARDS, LEVELS


class Resource(models.Model):
    DRAFT, PENDING, APPROVED, REJECTED = "draft", "pending", "approved", "rejected"
    STATUSES = [(DRAFT, "Draft"), (PENDING, "Waiting for a fact check"), (APPROVED, "Fact checked"),
                (REJECTED, "Needs changes")]
    NOTES, DECK = "notes", "deck"
    KINDS = [(NOTES, "Notes"), (DECK, "Card deck (flashcards, quotes, facts or stats)")]

    author = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="resources")
    title = models.CharField(max_length=120)
    kind = models.CharField("Type", max_length=10, choices=KINDS)
    subject = models.CharField(max_length=60)
    level = models.CharField(max_length=10, choices=LEVELS)
    board = models.CharField("Exam board", max_length=10, choices=BOARDS)
    summary = models.CharField(max_length=300)
    body = models.TextField("Notes", blank=True, max_length=30000)
    status = models.CharField(max_length=10, choices=STATUSES, default=DRAFT)
    revision = models.PositiveIntegerField(default=1)
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated"]

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        return reverse("resource", args=[self.pk])

    def mark_edited(self):
        """Call after any change to the resource, its cards or its sources."""
        if self.status in (self.APPROVED, self.REJECTED):
            self.status = self.PENDING
        self.revision = models.F("revision") + 1
        self.save()
        self.refresh_from_db()

    def take_down(self):
        self.status = self.REJECTED
        self.save(update_fields=["status"])

    def missing(self):
        """What still has to be added before this can be fact checked."""
        gaps = []
        if self.kind == self.NOTES and not self.body.strip():
            gaps.append("some notes")
        if self.kind == self.DECK and not self.cards.exists():
            gaps.append("at least one card")
        if not self.sources.exists():
            gaps.append("at least one source")
        return gaps


class ResourceSource(models.Model):
    resource = models.ForeignKey(Resource, models.CASCADE, related_name="sources")
    title = models.CharField("Source", max_length=200, help_text="A textbook and page, a specification or a web page.")
    url = models.URLField("Link", blank=True)

    def __str__(self):
        return self.title


class ResourceCard(CardContent):
    resource = models.ForeignKey(Resource, models.CASCADE, related_name="cards")

    class Meta:
        ordering = ["pk"]


class Review(models.Model):
    """A record of one fact check. Kept even when later edits make it out of date."""

    resource = models.ForeignKey(Resource, models.CASCADE, related_name="reviews")
    reviewer = models.ForeignKey(settings.AUTH_USER_MODEL, models.SET_NULL, null=True, related_name="fact_checks")
    revision = models.PositiveIntegerField()
    approved = models.BooleanField()
    checked = models.TextField("What did you check?", max_length=1000)
    against = models.CharField("Which source did you check it against?", max_length=300)
    notes = models.TextField("Notes for the author", blank=True, max_length=1000)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created", "-pk"]


class Rating(models.Model):
    resource = models.ForeignKey(Resource, models.CASCADE, related_name="ratings")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="ratings")
    stars = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])

    class Meta:
        constraints = [models.UniqueConstraint(fields=["resource", "user"], name="one_rating_each")]


class ErrorFlag(models.Model):
    resource = models.ForeignKey(Resource, models.CASCADE, related_name="flags")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="error_flags")
    text = models.TextField("What's wrong, and how do you know?", max_length=1000)
    resolved = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created"]
