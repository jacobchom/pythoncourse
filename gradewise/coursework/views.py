from django.contrib import messages
from django.db import transaction
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from core.models import StudyDay
from core.views import confirm_delete

from . import ai
from .forms import CriterionForm, FeedbackForm, MilestoneForm, ProjectForm, VersionForm
from .models import Criterion, Feedback, Milestone, Project, Version, VersionFile

STEPS = {"milestone": Milestone, "criterion": Criterion, "feedback": Feedback}
FORMS = {"milestone": MilestoneForm, "criterion": CriterionForm, "feedback": FeedbackForm}


def own(request, pk):
    return get_object_or_404(Project.objects.select_related("subject"), pk=pk, owner=request.user)


def projects(request):
    return render(request, "coursework/projects.html", {
        "projects": request.user.projects.select_related("subject").prefetch_related(
            "milestones", "criteria", "feedback")})


def project_edit(request, pk=None):
    if not request.user.subjects.exists():
        messages.info(request, "Add a subject first, then you can add coursework to it.")
        return redirect("subject_add")
    project = own(request, pk) if pk else Project(owner=request.user)
    form = ProjectForm(request.POST or None, instance=project, user=request.user)
    if form.is_valid():
        project = form.save()
        if project.is_live:
            from community.services import withdraw_project
            withdraw_project(project)
        return redirect(project)
    return render(request, "form.html", {"form": form, "title": "Edit coursework" if pk else "Add coursework"})


def project(request, pk):
    project = own(request, pk)
    forms = {name: form() for name, form in FORMS.items()}
    forms["version"] = VersionForm(user=request.user)
    if request.method == "POST":
        name = request.POST.get("add")
        if name == "version":
            form = forms[name] = VersionForm(request.POST, request.FILES, user=request.user)
            if form.is_valid():
                save_version(project, form.cleaned_data)
                StudyDay.record(request.user)
                messages.success(request, "New version saved.")
                return redirect(project)
        elif name in FORMS:
            form = forms[name] = FORMS[name](request.POST, instance=STEPS[name](project=project))
            if form.is_valid():
                form.save()
                StudyDay.record(request.user)
                return redirect(project)
    return render(request, "coursework/project.html", {
        "project": project, "forms": forms, "ai_enabled": ai.is_enabled(),
        "versions": project.versions.prefetch_related("files").select_related("share"),
        "feedback": project.feedback.select_related("comment__author__profile"),
    })


@transaction.atomic
def save_version(project, data):
    latest = project.versions.first()
    version = Version.objects.create(
        project=project, number=latest.number + 1 if latest else 1, note=data["note"])
    for content, content_type, ext in data["files"]:
        item = VersionFile(version=version, content_type=content_type, size=content.size)
        item.file.save(f"upload.{ext}", content)
    return version


@require_POST
def step_toggle(request, kind, pk):
    if kind not in STEPS:
        raise Http404
    step = get_object_or_404(STEPS[kind], pk=pk, project__owner=request.user)
    field = "met" if kind == "criterion" else "done"
    setattr(step, field, not getattr(step, field))
    step.save(update_fields=[field])
    StudyDay.record(request.user)
    return redirect(step.project)


@require_POST
def step_delete(request, kind, pk):
    if kind not in STEPS:
        raise Http404
    step = get_object_or_404(STEPS[kind], pk=pk, project__owner=request.user)
    if kind == "criterion" and step.comments.exists():
        messages.error(request, "Other students have commented on that point, so it can't be removed.")
    else:
        step.delete()
    return redirect(step.project)


@require_POST
def project_hand_in(request, pk):
    project = own(request, pk)
    project.handed_in = not project.handed_in
    project.save(update_fields=["handed_in"])
    return redirect(project)


def project_delete(request, pk):
    project = own(request, pk)
    return confirm_delete(
        request, project, project.get_absolute_url(),
        "This also deletes every uploaded version and all its feedback.") or redirect("projects")


def version_delete(request, pk):
    version = get_object_or_404(Version, pk=pk, project__owner=request.user)
    url = version.project.get_absolute_url()
    return confirm_delete(
        request, version, url, "This deletes the files and anything shared from this version.") or redirect(url)


@require_POST
def ai_feedback(request, pk):
    version = get_object_or_404(Version, pk=pk, project__owner=request.user)
    if not version.project.is_live and request.POST.get("consent") != "yes":
        messages.error(request, "Tick the box to agree before your work is sent.")
        return redirect(version.project)
    try:
        tips = ai.get_feedback(version)
    except ai.AIUnavailable as error:
        messages.error(request, str(error))
        return redirect(version.project)
    Feedback.objects.bulk_create(Feedback(project=version.project, source="ai", text=tip) for tip in tips)
    messages.success(request, f"Added {len(tips)} AI suggestions to your to-do list. Check each one before acting on it.")
    return redirect(version.project)


def may_view(user, item):
    """The only gate on uploaded files."""
    project = item.version.project
    if project.owner_id == user.pk:
        return True
    share = getattr(item.version, "share", None)
    if project.is_live or share is None or share.status == "withdrawn":
        return False
    if user.profile.is_moderator:
        return True
    from community.services import visible_shares
    return visible_shares(user).filter(pk=share.pk).exists()


def file(request, pk):
    item = get_object_or_404(VersionFile.objects.select_related("version__project", "version__share"), pk=pk)
    if not may_view(request.user, item):
        raise Http404
    ext = item.file.name.rsplit(".", 1)[-1]
    return FileResponse(
        item.file.open("rb"), content_type=item.content_type, as_attachment=not item.is_image,
        filename=f"page-{item.pk}.{ext}", headers={"Cache-Control": "private, no-store"})
