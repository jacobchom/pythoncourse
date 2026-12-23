from django.contrib import messages
from django.core.paginator import Paginator
from django.http import HttpResponseBadRequest
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.views.decorators.http import require_POST

from core.views import confirm_delete
from theory.models import Question

from . import memorise as modes
from .forms import CardForm
from .models import Card, ReviewLog
from .scheduling import build_queue, previews, recall_now, review as apply_review


def own(request, pk):
    return get_object_or_404(Card.objects.select_related("subject", "topic"), pk=pk, owner=request.user)


def cards(request):
    found = request.user.cards.select_related("subject", "topic")
    subject, query = request.GET.get("subject", ""), request.GET.get("q", "").strip()
    if subject.isdigit():
        found = found.filter(subject_id=subject)
    if query:
        found = found.filter(front__icontains=query) | found.filter(back__icontains=query)
    return render(request, "cards/cards.html", {
        "page": Paginator(found, 30).get_page(request.GET.get("page")), "query": query, "subject": subject,
        "subjects": request.user.subjects.all()})


def card_edit(request, pk=None, question_pk=None):
    if not pk and not question_pk and not request.user.subjects.exists():
        messages.info(request, "Add a subject first, then you can add cards to it.")
        return redirect("subject_add")
    initial, title, back = {}, "Edit card", None
    if pk:
        card = own(request, pk)
    elif question_pk:
        question = get_object_or_404(
            Question.objects.select_related("paper__subject"), pk=question_pk, paper__subject__owner=request.user)
        if not question.lost:
            messages.info(request, "You got full marks on that question, so there's nothing to fix.")
            return redirect(question.paper)
        card, title, back = Card(owner=request.user, question=question), "Turn a lost mark into a card", question.paper
        initial = {
            "subject": question.paper.subject, "topic": question.topic,
            "front": f"{question.topic}: " if question.topic else "", "back": question.note,
            "source": f"{question.paper}, Q{question.number}",
        }
    else:
        kind = request.GET.get("kind")
        card, title = Card(owner=request.user), "Add a card"
        if kind in dict(Card.KINDS):
            initial["kind"] = kind
        initial["subject"] = request.GET.get("subject") or request.user.subjects.first()
    form = CardForm(request.POST or None, instance=card, user=request.user, initial=initial)
    if form.is_valid():
        card = form.save()
        messages.success(request, "Card saved." if pk else "Card added to your review queue.")
        if back:
            return redirect(back)
        if "another" in request.POST:
            return redirect(f"{reverse('card_add')}?kind={card.kind}&subject={card.subject_id}")
        return redirect("memorise" if card.kind in Card.MEMORISE else "cards")
    return render(request, "cards/card_form.html", {
        "form": form, "title": title, "question": card.question if question_pk else None, "editing": bool(pk)})


def card_delete(request, pk):
    return confirm_delete(request, own(request, pk), reverse("cards"), "Its review history goes too.") or redirect("cards")


def card_history(request, pk):
    card = own(request, pk)
    return render(request, "cards/history.html", {
        "card": card, "logs": card.reviews.all()[:100],
        "recall": round(100 * recall_now(card)) if card.reps else None})


def memorise(request):
    found = request.user.cards.filter(kind__in=Card.MEMORISE).select_related("subject", "topic")
    kind = request.GET.get("kind", "")
    if kind in Card.MEMORISE:
        found = found.filter(kind=kind)
    return render(request, "cards/memorise.html", {
        "page": Paginator(found, 30).get_page(request.GET.get("page")), "kind": kind,
        "kinds": [k for k in Card.KINDS if k[0] in Card.MEMORISE],
        "queue": build_queue(request.user, memorise_only=True)})


def review(request, pk=None):
    """One card. With no pk, the next in the queue; with a pk, that card."""
    only = request.GET.get("only") == "memorise"
    queue = build_queue(request.user, memorise_only=only)
    card = own(request, pk) if pk else queue["card"]
    context = {"queue": queue, "card": card, "only": only, "single": bool(pk)}
    if card:
        allowed = modes.modes_for(card)
        mode = request.GET.get("mode")
        if mode not in allowed:
            mode = allowed[0]
        context.update({
            "mode": mode, "modes": [(m, modes.MODES[m]) for m in allowed],
            "blanks": modes.blanks(card) if mode == "blanks" else None,
            "letters": modes.first_letters(card.back) if mode == "letters" else None})
    return render(request, "cards/review.html", context)


@require_POST
def review_check(request, pk):
    card, mode = own(request, pk), request.POST.get("mode")
    if mode not in modes.modes_for(card):
        return HttpResponseBadRequest("Unknown mode")
    only = request.POST.get("only") == "1"
    return render(request, "cards/review.html", {
        "queue": build_queue(request.user, memorise_only=only), "card": card, "answered": True, "mode": mode,
        "result": modes.check(card, mode, request.POST), "ratings": previews(card),
        "only": only, "single": request.POST.get("single") == "1"})


@require_POST
def review_rate(request, pk):
    card = own(request, pk)
    try:
        rating, reps = int(request.POST["rating"]), int(request.POST["reps"])
    except (KeyError, ValueError):
        return HttpResponseBadRequest("Missing rating")
    if rating not in dict(ReviewLog.RATINGS):
        return HttpResponseBadRequest("Unknown rating")
    apply_review(card, rating, reps)
    if request.POST.get("single") == "1":
        return redirect("memorise")
    return redirect(reverse("review") + ("?only=memorise" if request.POST.get("only") == "1" else ""))
