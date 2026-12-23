import uuid

from django.conf import settings
from django.db import models
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.urls import reverse

from core.models import Subject


class Project(models.Model):
    LIVE, PRACTICE = "live", "practice"
    KINDS = [(LIVE, "Live NEA (counts towards my grade)"), (PRACTICE, "Practice (never submitted for marks)")]

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="projects")
    subject = models.ForeignKey(Subject, models.CASCADE, related_name="projects")
    title = models.CharField(max_length=120)
    kind = models.CharField("Type", max_length=10, choices=KINDS)
    deadline = models.DateField()
    notes = models.TextField(blank=True, max_length=5000)
    handed_in = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["handed_in", "deadline"]

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        return reverse("project", args=[self.pk])

    @property
    def is_live(self):
        return self.kind != self.PRACTICE  # anything unexpected is treated as live

    @property
    def progress(self):
        """Steps done out of all milestones, mark-scheme points and feedback to-dos."""
        steps = [m.done for m in self.milestones.all()]
        steps += [c.met for c in self.criteria.all()]
        steps += [f.done for f in self.feedback.all()]
        done = sum(steps)
        return {"done": done, "total": len(steps), "percent": round(100 * done / len(steps)) if steps else 0}


class Milestone(models.Model):
    project = models.ForeignKey(Project, models.CASCADE, related_name="milestones")
    title = models.CharField("Milestone", max_length=120)
    due = models.DateField()
    done = models.BooleanField(default=False)

    class Meta:
        ordering = ["due", "pk"]

    def __str__(self):
        return self.title


class Criterion(models.Model):
    project = models.ForeignKey(Project, models.CASCADE, related_name="criteria")
    text = models.CharField("Mark-scheme point", max_length=300)
    met = models.BooleanField(default=False)

    class Meta:
        ordering = ["pk"]

    def __str__(self):
        return self.text


class Version(models.Model):
    project = models.ForeignKey(Project, models.CASCADE, related_name="versions")
    number = models.PositiveIntegerField()
    note = models.CharField(max_length=300, blank=True)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-number"]
        constraints = [models.UniqueConstraint(fields=["project", "number"], name="unique_version")]

    def __str__(self):
        return f"{self.project} v{self.number}"


def upload_path(instance, filename):
    return f"coursework/{uuid.uuid4().hex}.{filename.rsplit('.', 1)[-1]}"


class VersionFile(models.Model):
    version = models.ForeignKey(Version, models.CASCADE, related_name="files")
    file = models.FileField(upload_to=upload_path)
    content_type = models.CharField(max_length=40)
    size = models.PositiveIntegerField()

    class Meta:
        ordering = ["pk"]

    @property
    def is_image(self):
        return self.content_type.startswith("image/")


@receiver(post_delete, sender=VersionFile)
def remove_file(sender, instance, **kwargs):
    instance.file.delete(save=False)


class Feedback(models.Model):
    SOURCES = [("teacher", "Teacher"), ("self", "Me"), ("peer", "Another student"), ("ai", "AI, may be wrong")]

    project = models.ForeignKey(Project, models.CASCADE, related_name="feedback")
    source = models.CharField("Who from", max_length=10, choices=SOURCES)
    text = models.TextField("Comment", max_length=2000)
    done = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)
    comment = models.OneToOneField(
        "community.Comment", models.CASCADE, null=True, blank=True, related_name="todo")

    class Meta:
        ordering = ["done", "-created"]
        verbose_name_plural = "feedback"
