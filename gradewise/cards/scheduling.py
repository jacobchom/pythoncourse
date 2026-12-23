"""The bridge to FSRS. Nothing else in the project touches the scheduler."""
from datetime import UTC, timedelta

import fsrs
from django.db import transaction
from django.utils import timezone

from core.models import StudyDay

from .models import Card, ReviewLog

scheduler = fsrs.Scheduler(desired_retention=0.9, enable_fuzzing=False)
LEARN_AHEAD = timedelta(minutes=20)


def _memory(card):
    return fsrs.Card.from_dict(card.memory) if card.memory else fsrs.Card(card_id=card.pk)


def _utc(now):
    return now.astimezone(UTC)


def recall_now(card, now=None):
    """FSRS's estimate, from 0 to 1, that the student would remember this card right now."""
    return scheduler.get_card_retrievability(_memory(card), _utc(now or timezone.now()))


def previews(card, now=None):
    """What each button would do, for its label."""
    now = now or timezone.now()
    rows = []
    for rating, label in ReviewLog.RATINGS:
        after, _ = scheduler.review_card(_memory(card), fsrs.Rating(rating), _utc(now))
        rows.append({"rating": rating, "label": label, "wait": _wait(after.due - now)})
    return rows


def _wait(gap):
    minutes = max(1, round(gap.total_seconds() / 60))
    if minutes < 60:
        return f"{minutes} min"
    if minutes < 60 * 24:
        return f"{round(minutes / 60)} hr"
    days = round(minutes / 1440)
    if days < 60:
        return f"{days} day{'' if days == 1 else 's'}"
    return f"{round(days / 30)} months" if days < 365 else f"{days / 365:.1f} years"


@transaction.atomic
def review(card, rating, reps, now=None):
    """Apply a rating. `reps` is the count the page was drawn with: a double click or the back
    button sends a stale one, and is ignored. Returns True if the review counted."""
    now = now or timezone.now()
    card = Card.objects.select_for_update().get(pk=card.pk)
    if card.reps != reps:
        return False
    after, _ = scheduler.review_card(_memory(card), fsrs.Rating(rating), _utc(now))
    if not card.reps:
        card.introduced = timezone.localdate(now)
    card.memory, card.due, card.reps = after.to_dict(), after.due, card.reps + 1
    card.learning = after.state != fsrs.State.Review
    card.save()
    ReviewLog.objects.create(card=card, rating=rating, reviewed_at=now, next_due=after.due)
    StudyDay.record(card.owner)
    return True


def build_queue(user, memorise_only=False, now=None):
    """Today's cards: due reviews first, then new cards up to the daily limit."""
    now = now or timezone.now()
    cards = user.cards.select_related("subject", "topic")
    if memorise_only:
        cards = cards.filter(kind__in=Card.MEMORISE)
    seen = cards.filter(reps__gt=0)
    due = seen.filter(due__lte=now).order_by("due")
    introduced = user.cards.filter(introduced=timezone.localdate(now)).count()
    room = max(0, user.profile.new_cards_per_day - introduced)
    new = cards.filter(reps=0).order_by("created", "pk")
    due_count, new_total = due.count(), new.count()
    new_count = min(new_total, room)
    card = due.first() or (new.first() if new_count else None)
    if card is None:
        card = seen.filter(learning=True, due__lte=now + LEARN_AHEAD).order_by("due").first()
    return {
        "card": card, "due": due_count, "new": new_count, "total": due_count + new_count,
        "held_back": new_total - new_count, "next": seen.filter(due__gt=now).order_by("due").first(),
    }
