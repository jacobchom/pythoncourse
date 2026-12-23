from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction

from cards.models import Card
from community.services import blocked_ids
from core.limits import hit_user

from .models import Resource, Review

CONTENT = ["kind", "front", "back", "value", "unit", "source"]


def public(user):
    return Resource.objects.filter(status=Resource.APPROVED).exclude(
        author__in=blocked_ids(user)).select_related("author__profile")


def submit(user, resource):
    if resource.author_id != user.pk:
        raise PermissionDenied("Only the author can submit this.")
    if user.profile.suspended:
        raise PermissionDenied("A moderator has stopped this account from posting.")
    if resource.status not in (Resource.DRAFT, Resource.REJECTED):
        raise ValidationError("This has already been submitted.")
    if gaps := resource.missing():
        raise ValidationError(f"Before you submit, add {' and '.join(gaps)}.")
    hit_user("submit", user)
    resource.status = Resource.PENDING
    resource.save()


def check_reviewer(user, resource):
    if not user.profile.is_reviewer:
        raise PermissionDenied("Only reviewers can fact check.")
    if resource.author_id == user.pk:
        raise PermissionDenied("You can't fact check your own resource.")


@transaction.atomic
def record_review(user, resource, revision, approved, checked, against, notes=""):
    resource = Resource.objects.select_for_update().get(pk=resource.pk)
    check_reviewer(user, resource)
    if resource.status != Resource.PENDING:
        raise ValidationError("This isn't waiting for a fact check.")
    if resource.revision != revision:
        raise ValidationError("The author changed this while you were reading. Check it again.")
    if not checked.strip() or not against.strip():
        raise ValidationError("Say what you checked and which source you used.")
    if approved and (gaps := resource.missing()):
        raise ValidationError(f"This can't be approved without {' and '.join(gaps)}.")
    Review.objects.create(
        resource=resource, reviewer=user, revision=revision, approved=approved,
        checked=checked, against=against, notes=notes)
    resource.status = Resource.APPROVED if approved else Resource.REJECTED
    resource.save()
    if approved:
        resource.flags.update(resolved=True)


@transaction.atomic
def settle_flag(user, flag, uphold):
    check_reviewer(user, flag.resource)
    flag.resolved = True
    flag.save(update_fields=["resolved"])
    if uphold and flag.resource.status == Resource.APPROVED:
        flag.resource.status = Resource.REJECTED
        flag.resource.save()
        Review.objects.create(
            resource=flag.resource, reviewer=user, revision=flag.resource.revision, approved=False,
            checked="An error reported by a reader", against="The reader's report", notes=flag.text)


@transaction.atomic
def copy_deck(user, resource, subject):
    """Add the cards to a student's own queue, skipping any they already have. Returns how many."""
    if not public(user).filter(pk=resource.pk).exists() or resource.kind != Resource.DECK:
        raise PermissionDenied("Only fact-checked decks can be copied.")
    if subject.owner_id != user.pk:
        raise PermissionDenied("That isn't your subject.")
    have = set(subject.cards.values_list(*CONTENT[:5]))
    fresh = []
    for card in resource.cards.all():
        content = {name: getattr(card, name) for name in CONTENT}
        key = tuple(content[name] for name in CONTENT[:5])
        if key not in have:
            have.add(key)
            content["source"] = content["source"] or f"Library: {resource.title}"[:200]
            fresh.append(Card(owner=user, subject=subject, **content))
    Card.objects.bulk_create(fresh)
    return len(fresh)
