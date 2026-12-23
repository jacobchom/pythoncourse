from django.conf import settings
from django.db import models
from django.urls import reverse

from coursework.models import Criterion, Version

PENDING, VISIBLE, HIDDEN, WITHDRAWN = "pending", "visible", "hidden", "withdrawn"
STATUSES = [
    (PENDING, "Waiting for a moderator"), (VISIBLE, "Visible"),
    (HIDDEN, "Hidden by a moderator"), (WITHDRAWN, "Withdrawn"),
]


class Share(models.Model):
    version = models.OneToOneField(Version, models.CASCADE, related_name="share")
    ask = models.CharField("What do you want help with?", max_length=300)
    status = models.CharField(max_length=10, choices=STATUSES, default=PENDING)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created", "-pk"]

    def __str__(self):
        return self.version.project.title

    def get_absolute_url(self):
        return reverse("share", args=[self.pk])

    @property
    def author(self):
        return self.version.project.owner


class Comment(models.Model):
    share = models.ForeignKey(Share, models.CASCADE, related_name="comments")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="peer_comments")
    criterion = models.ForeignKey(
        Criterion, models.RESTRICT, related_name="comments", verbose_name="Mark-scheme point")
    strength = models.TextField("One thing that works", max_length=600)
    improvement = models.TextField("One thing to improve", max_length=600)
    status = models.CharField(max_length=10, choices=STATUSES, default=PENDING)
    helpful = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-helpful", "created"]

    def __str__(self):
        return f"Comment on {self.share}"

    def get_absolute_url(self):
        return self.share.get_absolute_url()


class Report(models.Model):
    REASONS = [
        ("safety", "Someone may be at risk, or it's bullying"),
        ("personal", "Shows a name, face, school or other personal information"),
        ("nea", "Looks like live coursework"),
        ("wrong", "Spam, rude or off topic"),
    ]
    URGENT = {"safety", "personal"}

    reporter = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="reports")
    share = models.ForeignKey(Share, models.CASCADE, null=True, blank=True, related_name="reports")
    comment = models.ForeignKey(Comment, models.CASCADE, null=True, blank=True, related_name="reports")
    resource = models.ForeignKey(
        "library.Resource", models.CASCADE, null=True, blank=True, related_name="reports")
    reason = models.CharField("What's wrong?", max_length=10, choices=REASONS)
    details = models.TextField(blank=True, max_length=1000)
    created = models.DateTimeField(auto_now_add=True)
    resolved = models.BooleanField(default=False)

    class Meta:
        ordering = ["created"]

    @property
    def target(self):
        return self.share or self.comment or self.resource


class Block(models.Model):
    blocker = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="blocking")
    blocked = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="blocked_by")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["blocker", "blocked"], name="unique_block")]
