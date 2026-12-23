from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_not_required
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from . import limits, progress
from .export import build_export
from .forms import ExamForm, ProfileForm, SignUpForm, SubjectForm, TopicsForm
from .models import Exam, Subject, Topic
from .signin import check_password


def confirm_delete(request, obj, back, detail=""):
    """Shared confirmation page. Returns None once the deletion has happened."""
    if request.method == "POST":
        obj.delete()
        messages.success(request, "Deleted.")
        return None
    return render(request, "confirm_delete.html", {"object": obj, "back": back, "detail": detail})


@login_not_required
def signup(request):
    if request.user.is_authenticated:
        return redirect("dashboard")
    form = SignUpForm(request.POST or None)
    if form.is_valid():
        try:
            limits.hit(("signup", limits.address(request)))
        except limits.Limited as error:
            form.add_error(None, error)
        else:
            login(request, form.save())
            return redirect("dashboard")
    return render(request, "registration/signup.html", {"form": form})


def dashboard(request):
    from cards.scheduling import build_queue
    from coursework.models import Project

    user = request.user
    subjects = list(user.subjects.all())
    ratings = []
    for subject in subjects:
        ratings += progress.topic_ratings(subject)
    ratings.sort(key=lambda r: (r["score"] is None, r["score"] or 0))
    queue = build_queue(user)
    return render(request, "core/dashboard.html", {
        "subjects": subjects,
        "queue": queue,
        "plan": progress.today_plan(user, ratings, queue["total"]),
        "exams": progress.upcoming_exams(user)[:4],
        "streak": progress.weekly_streak(user),
        "ratings": [r for r in ratings if r["score"] is not None][:8],
        "unrated": sum(r["score"] is None for r in ratings),
        "projects": Project.objects.filter(owner=user, handed_in=False).order_by("deadline")[:4],
        "rules": progress,
    })


def subjects(request):
    return render(request, "core/subjects.html", {"subjects": request.user.subjects.prefetch_related("exams", "topics")})


def subject_edit(request, pk=None):
    subject = get_object_or_404(Subject, pk=pk, owner=request.user) if pk else Subject(
        owner=request.user, level=request.user.profile.level)
    form = SubjectForm(request.POST or None, instance=subject)
    if form.is_valid():
        return redirect("subject", form.save().pk)
    return render(request, "form.html", {"form": form, "title": "Edit subject" if pk else "Add a subject"})


def subject(request, pk):
    subject = get_object_or_404(Subject, pk=pk, owner=request.user)
    topics_form, exam_form = TopicsForm(), ExamForm()
    if request.method == "POST":
        if "names" in request.POST:
            topics_form = TopicsForm(request.POST)
            if topics_form.is_valid():
                for name in topics_form.cleaned_data["names"]:
                    Topic.objects.get_or_create(subject=subject, name=name)
                return redirect("subject", pk)
        else:
            exam_form = ExamForm(request.POST, instance=Exam(subject=subject))
            if exam_form.is_valid():
                exam_form.save()
                return redirect("subject", pk)
    return render(request, "core/subject.html", {
        "subject": subject, "topics_form": topics_form, "exam_form": exam_form,
        "ratings": progress.topic_ratings(subject), "rules": progress,
    })


def subject_delete(request, pk):
    subject = get_object_or_404(Subject, pk=pk, owner=request.user)
    return confirm_delete(
        request, subject, f"/subjects/{pk}/",
        "This also deletes its topics, exam dates, past papers, cards and coursework.") or redirect("subjects")


def topic_rename(request, pk):
    topic = get_object_or_404(Topic, pk=pk, subject__owner=request.user)
    if request.method == "POST":
        name = request.POST.get("name", "").strip()[:100]
        if not name or topic.subject.topics.filter(name=name).exclude(pk=pk).exists():
            messages.error(request, "Use a name that isn't blank or already a topic.")
        else:
            topic.name = name
            topic.save()
            return redirect("subject", topic.subject_id)
    return render(request, "core/topic.html", {"topic": topic})


@require_POST
def topic_delete(request, pk):
    topic = get_object_or_404(Topic, pk=pk, subject__owner=request.user)
    topic.delete()  # papers and cards keep their data, just without a topic
    messages.success(request, f"Removed {topic.name}. Its marks and cards were kept.")
    return redirect("subject", topic.subject_id)


@require_POST
def exam_delete(request, pk):
    exam = get_object_or_404(Exam, pk=pk, subject__owner=request.user)
    exam.delete()
    return redirect("subject", exam.subject_id)


def account(request):
    form = ProfileForm(request.POST or None, instance=request.user.profile)
    if form.is_valid():
        form.save()
        messages.success(request, "Settings saved.")
        return redirect("account")
    return render(request, "core/account.html", {
        "form": form, "blocks": request.user.blocking.select_related("blocked__profile")})


def account_export(request):
    response = HttpResponse(build_export(request.user), content_type="application/zip")
    response["Content-Disposition"] = 'attachment; filename="gradewise-export.zip"'
    return response


def account_delete(request):
    error = ""
    if request.method == "POST":
        try:
            correct = check_password(request.user, request.POST.get("password", ""))
            error = "That password isn't right, so nothing was deleted."
        except limits.Limited as limited:
            correct, error = False, " ".join(limited.messages)
        if correct:
            user = request.user
            logout(request)
            user.delete()
            messages.success(request, "Your account and everything in it has been deleted.")
            return redirect("login")
    return render(request, "core/account_delete.html", {"error": error})
