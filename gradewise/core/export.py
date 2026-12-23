"""Everything we hold about a user, as one zip of JSON plus their uploads."""
import io
import json
import zipfile

from django.core.serializers.json import DjangoJSONEncoder


def build_export(user):
    from cards.models import Card, ReviewLog
    from community.models import Block, Comment, Report, Share
    from core.models import Exam, StudyDay, Subject, Topic
    from coursework.models import Criterion, Feedback, Milestone, Project, Version, VersionFile
    from library.models import ErrorFlag, Rating, Resource, ResourceCard, ResourceSource, Review
    from theory.models import Paper, Question

    owned = {
        Subject: "owner", Topic: "subject__owner", Exam: "subject__owner", StudyDay: "user",
        Project: "owner", Milestone: "project__owner", Criterion: "project__owner",
        Version: "project__owner", VersionFile: "version__project__owner", Feedback: "project__owner",
        Paper: "subject__owner", Question: "paper__subject__owner", Card: "owner", ReviewLog: "card__owner",
        Share: "version__project__owner", Comment: "author", Report: "reporter", Block: "blocker",
        Resource: "author", ResourceSource: "resource__author", ResourceCard: "resource__author",
        Review: "reviewer", Rating: "user", ErrorFlag: "user",
    }
    data = {"account": {
        "username": user.username, "joined": user.date_joined, "last_login": user.last_login,
        "profile": type(user.profile).objects.filter(user=user).values().get(),
    }}
    for model, lookup in owned.items():
        data[model._meta.model_name] = list(model.objects.filter(**{lookup: user}).values())
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("data.json", json.dumps(data, cls=DjangoJSONEncoder, indent=2))
        for f in VersionFile.objects.filter(version__project__owner=user):
            with f.file.open("rb") as handle:
                archive.writestr(f"uploads/{f.file.name.rsplit('/', 1)[-1]}", handle.read())
    return out.getvalue()
