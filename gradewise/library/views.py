from django import forms
from django.contrib import messages
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction
from django.db.models import Avg, Count, Q
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from cards.forms import CONTENT_FIELDS, CONTENT_WIDGETS, CardContentForm
from core.limits import Limited, hit_user
from core.models import BOARDS, LEVELS
from core.views import confirm_delete

from . import services
from .models import ErrorFlag, Rating, Resource, ResourceCard, ResourceSource, Review


class ResourceForm(forms.ModelForm):
    class Meta:
        model = Resource
        fields = ["title", "kind", "subject", "level", "board", "summary", "body"]
        widgets = {"body": forms.Textarea(attrs={"rows": 12})}
        help_texts = {"body": "Leave blank for a card deck. You add its cards on the next page.",
                      "title": "Your own work only. Don't paste from textbooks or mark schemes."}


class SourceForm(forms.ModelForm):
    class Meta:
        model = ResourceSource
        fields = ["title", "url"]


class ResourceCardForm(CardContentForm):
    class Meta:
        model = ResourceCard
        fields = CONTENT_FIELDS
        widgets = CONTENT_WIDGETS


class ReviewForm(forms.ModelForm):
    class Meta:
        model = Review
        fields = ["checked", "against", "notes"]
        widgets = {"checked": forms.Textarea(attrs={"rows": 3}), "notes": forms.Textarea(attrs={"rows": 3})}


class FlagForm(forms.ModelForm):
    class Meta:
        model = ErrorFlag
        fields = ["text"]
        widgets = {"text": forms.Textarea(attrs={"rows": 2})}


def library(request):
    found = services.public(request.user).annotate(
        stars=Avg("ratings__stars"), votes=Count("ratings", distinct=True))
    query, chosen = request.GET.get("q", "").strip(), {}
    if query:
        found = found.filter(Q(title__icontains=query) | Q(summary__icontains=query) | Q(subject__icontains=query)
                             | Q(body__icontains=query) | Q(pk__in=ResourceCard.objects.filter(
                                 Q(front__icontains=query) | Q(back__icontains=query)).values("resource")))
    for name in ("level", "board", "kind"):
        chosen[name] = request.GET.get(name, "")
        if chosen[name]:
            found = found.filter(**{name: chosen[name]})
    return render(request, "library/library.html", {
        "resources": found[:60], "query": query, "chosen": chosen, "levels": LEVELS, "boards": BOARDS,
        "mine": request.user.resources.all()})


def find(request, pk):
    resource = get_object_or_404(Resource, pk=pk)
    me = request.user
    if resource.author == me or services.public(me).filter(pk=pk).exists():
        return resource
    if me.profile.is_reviewer and resource.status != Resource.DRAFT:
        return resource
    if me.profile.is_moderator and resource.reports.filter(resolved=False).exists():
        return resource
    raise Http404


def mine(request, pk):
    return get_object_or_404(Resource, pk=pk, author=request.user)


def resource(request, pk):
    resource = find(request, pk)
    yours = resource.author == request.user
    source_form, card_form = SourceForm(), ResourceCardForm()
    if request.method == "POST" and yours:
        if request.POST.get("add") == "source":
            form = source_form = SourceForm(request.POST, instance=ResourceSource(resource=resource))
        else:
            form = card_form = ResourceCardForm(request.POST, instance=ResourceCard(resource=resource))
            if resource.kind != Resource.DECK:
                raise PermissionDenied("Notes don't have cards.")
        if form.is_valid():
            with transaction.atomic():
                form.save()
                resource.mark_edited()
            return redirect(f"{resource.get_absolute_url()}#add-{'source' if form is source_form else 'card'}")
    return render(request, "library/resource.html", {
        "resource": resource, "yours": yours, "source_form": source_form, "card_form": card_form,
        "flag_form": FlagForm(), "latest": resource.reviews.select_related("reviewer__profile").first(),
        "missing": resource.missing(), "subjects": request.user.subjects.all(),
        "rating": resource.ratings.filter(user=request.user).first(), "star_range": range(1, 6),
        "average": resource.ratings.aggregate(a=Avg("stars"), n=Count("pk"))})


def resource_edit(request, pk=None):
    if pk:
        resource = mine(request, pk)
    else:
        first = request.user.subjects.first()
        resource = Resource(
            author=request.user, level=request.user.profile.level, subject=first.name if first else "",
            board=first.board if first else "")
    form = ResourceForm(request.POST or None, instance=resource)
    if pk:
        form.fields["kind"].disabled = True
    if form.is_valid():
        with transaction.atomic():
            resource = form.save()
            if pk:
                resource.mark_edited()
        return redirect(resource)
    return render(request, "form.html", {
        "form": form, "title": "Edit resource" if pk else "Make a resource",
        "warning": "Saving takes this out of the library until it has been fact checked again."
        if resource.pk and resource.status == Resource.APPROVED else ""})


def resource_delete(request, pk):
    resource = mine(request, pk)
    return confirm_delete(
        request, resource, resource.get_absolute_url(),
        "Cards other students have already copied stay with them.") or redirect("library")


@require_POST
def part_delete(request, kind, pk):
    model = {"source": ResourceSource, "card": ResourceCard}.get(kind)
    if model is None:
        raise Http404
    part = get_object_or_404(model, pk=pk, resource__author=request.user)
    with transaction.atomic():
        part.delete()
        part.resource.mark_edited()
    return redirect(part.resource)


@require_POST
def resource_submit(request, pk):
    resource = mine(request, pk)
    try:
        services.submit(request.user, resource)
        messages.success(request, "Submitted. A reviewer will fact check it.")
    except ValidationError as error:
        messages.error(request, " ".join(error.messages))
    return redirect(resource)


@require_POST
def resource_rate(request, pk):
    resource = get_object_or_404(services.public(request.user), pk=pk)
    stars = request.POST.get("stars", "")
    if resource.author == request.user:
        raise PermissionDenied("You can't rate your own resource.")
    if stars in ("1", "2", "3", "4", "5"):
        Rating.objects.update_or_create(resource=resource, user=request.user, defaults={"stars": int(stars)})
    return redirect(resource)


@require_POST
def resource_flag(request, pk):
    resource = get_object_or_404(services.public(request.user), pk=pk)
    form = FlagForm(request.POST, instance=ErrorFlag(resource=resource, user=request.user))
    if form.is_valid():
        try:
            hit_user("flag", request.user)
        except Limited as error:
            messages.error(request, " ".join(error.messages))
        else:
            form.save()
            messages.success(request, "Thanks. A reviewer will check it.")
    else:
        messages.error(request, "Say what's wrong so a reviewer can check it.")
    return redirect(resource)


@require_POST
def resource_copy(request, pk):
    resource = get_object_or_404(services.public(request.user), pk=pk)
    subject = get_object_or_404(request.user.subjects, pk=request.POST.get("subject") or 0)
    count = services.copy_deck(request.user, resource, subject)
    messages.success(request, f"Added {count} card{'' if count == 1 else 's'} to {subject}." if count else
                     f"You already have all of these in {subject}.")
    return redirect(resource)


def reviews(request):
    if not request.user.profile.is_reviewer:
        raise PermissionDenied("Reviewers only.")
    return render(request, "library/reviews.html", {
        "waiting": Resource.objects.filter(status=Resource.PENDING).select_related("author__profile").order_by("updated"),
        "flags": ErrorFlag.objects.filter(resolved=False, resource__status=Resource.APPROVED).select_related("resource")})


def review(request, pk):
    resource = get_object_or_404(Resource, pk=pk)
    services.check_reviewer(request.user, resource)
    if resource.status != Resource.PENDING:
        messages.info(request, "That isn't waiting for a fact check.")
        return redirect("reviews")
    form = ReviewForm(request.POST or None)
    if form.is_valid():
        decision, revision = request.POST.get("decision"), request.POST.get("revision", "")
        try:
            if decision not in ("approve", "reject") or not revision.isdigit():
                raise ValidationError("Choose approve or send back.")
            if decision == "reject" and not form.cleaned_data["notes"].strip():
                raise ValidationError("Tell the author what to change.")
            services.record_review(
                request.user, resource, int(revision), decision == "approve", **form.cleaned_data)
        except ValidationError as error:
            form.add_error(None, error)
        else:
            messages.success(request, "Approved and public." if decision == "approve" else "Sent back to the author.")
            return redirect("reviews")
    return render(request, "library/review.html", {"resource": resource, "form": form})


@require_POST
def flag_settle(request, pk):
    flag = get_object_or_404(ErrorFlag, pk=pk, resolved=False)
    uphold = request.POST.get("action") == "uphold"
    services.settle_flag(request.user, flag, uphold)
    messages.success(request, "Taken down until it's fixed." if uphold else "Dismissed.")
    return redirect("reviews")
