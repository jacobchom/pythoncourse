from collections import Counter

from django.contrib import messages
from django.shortcuts import get_object_or_404, redirect, render

from core.models import StudyDay
from core.progress import topic_ratings
from core.views import confirm_delete

from .chart import trend
from .forms import PaperForm, QuestionForm
from .models import Paper, Question


def own(request, pk):
    return get_object_or_404(Paper.objects.select_related("subject"), pk=pk, subject__owner=request.user)


def papers(request):
    subjects = list(request.user.subjects.all())
    chosen = next((s for s in subjects if str(s.pk) == request.GET.get("subject")), None)
    if chosen is None and subjects:
        chosen = max(subjects, key=lambda s: s.papers.count())
    if chosen is None:
        return render(request, "theory/papers.html", {"subjects": []})
    logged = list(chosen.papers.prefetch_related("questions"))
    lost = Counter()
    for paper in logged:
        for q in paper.questions.all():
            if q.lost:
                lost[q.error] += q.lost
    return render(request, "theory/papers.html", {
        "subjects": subjects, "chosen": chosen, "papers": logged, "chart": trend(logged[::-1]),
        "errors": [{"label": label, "marks": lost[key]} for key, label in Question.ERRORS if lost[key]],
        "lost_total": sum(lost.values()),
        "weakest": [r for r in topic_ratings(chosen) if r["paper"] is not None][:5],
    })


def paper_edit(request, pk=None):
    subjects = request.user.subjects
    if not subjects.exists():
        messages.info(request, "Add a subject first, then you can log papers for it.")
        return redirect("subject_add")
    if pk:
        paper, initial = own(request, pk), {}
    else:
        wanted = request.GET.get("subject", "")
        subject = (subjects.filter(pk=wanted).first() if wanted.isdigit() else None) or subjects.first()
        paper, initial = Paper(), {"subject": subject, "board": subject.board}
    before = paper.subject_id
    form = PaperForm(request.POST or None, instance=paper, user=request.user, initial=initial)
    if form.is_valid():
        paper = form.save()
        if pk and before != paper.subject_id:
            paper.questions.update(topic=None)  # topics belong to the old subject
        StudyDay.record(request.user)
        return redirect(paper)
    return render(request, "form.html", {"form": form, "title": "Edit paper" if pk else "Log a past paper"})


def paper(request, pk):
    paper = own(request, pk)
    form = QuestionForm(request.POST or None, instance=Question(paper=paper))
    if form.is_valid():
        form.save()
        StudyDay.record(request.user)
        return redirect(f"{paper.get_absolute_url()}#add")
    return render(request, "theory/paper.html", {
        "paper": paper, "form": form,
        "questions": paper.questions.select_related("topic").prefetch_related("cards")})


def paper_delete(request, pk):
    paper = own(request, pk)
    return confirm_delete(
        request, paper, paper.get_absolute_url(),
        "This also deletes its marks. Flashcards you made from it are kept.") or redirect("papers")


def question_edit(request, pk):
    question = get_object_or_404(Question, pk=pk, paper__subject__owner=request.user)
    form = QuestionForm(request.POST or None, instance=question)
    if form.is_valid():
        form.save()
        return redirect(question.paper)
    return render(request, "form.html", {"form": form, "title": f"Edit question {question.number}"})


def question_delete(request, pk):
    question = get_object_or_404(Question, pk=pk, paper__subject__owner=request.user)
    url = question.paper.get_absolute_url()
    return confirm_delete(request, question, url, "Flashcards you made from it are kept.") or redirect(url)
