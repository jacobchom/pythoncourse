"""Rules for sharing, commenting and moderating. Views call these and never set a status themselves."""
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction
from django.db.models import Q

from core.limits import Limited, hit_user
from coursework.models import Feedback, Project

from .models import HIDDEN, PENDING, VISIBLE, WITHDRAWN, Block, Comment, Report, Share

TRUST_AFTER = 3
REPORTS_TO_HIDE = 2


def blocked_ids(user):
    """People this user has blocked, and people who have blocked them."""
    ids = set()
    for pair in Block.objects.filter(Q(blocker=user) | Q(blocked=user)).values_list("blocker_id", "blocked_id"):
        ids.update(pair)
    return ids - {user.pk}


def visible_shares(user):
    return Share.objects.filter(
        status=VISIBLE, version__project__kind=Project.PRACTICE,
    ).exclude(version__project__owner__in=blocked_ids(user)).select_related(
        "version__project__owner__profile", "version__project__subject")


def visible_comments(user, share):
    """Visible comments, plus the reader's own while they wait for approval."""
    return share.comments.filter(Q(status=VISIBLE) | Q(status=PENDING, author=user)).exclude(
        author__in=blocked_ids(user)).select_related("author__profile", "criterion")


def _check_can_post(user):
    if user.profile.suspended:
        raise PermissionDenied("A moderator has stopped this account from posting.")


def _first_status(user):
    return VISIBLE if user.profile.trusted else PENDING


@transaction.atomic
def share_version(user, version, ask):
    project = version.project
    if project.owner_id != user.pk:
        raise PermissionDenied("You can only share your own work.")
    if project.is_live:
        raise PermissionDenied("Live NEA can't be shared.")
    _check_can_post(user)
    if not project.criteria.exists():
        raise ValidationError("Add at least one mark-scheme point first, so people know what to comment on.")
    share = Share.objects.filter(version=version).first() or Share(version=version)
    if share.status == HIDDEN:
        raise PermissionDenied("A moderator hid this version, so it can't be shared again.")
    if share.pk and share.status != WITHDRAWN:
        raise ValidationError("This version is already shared.")
    hit_user("share", user)
    share.ask, share.status = ask, _first_status(user)
    share.save()
    return share


def withdraw(share):
    if share.status in (PENDING, VISIBLE):
        share.status = WITHDRAWN
        share.save(update_fields=["status"])


def withdraw_project(project):
    """Used when a practice project turns out to be live NEA."""
    for share in Share.objects.filter(version__project=project):
        withdraw(share)


@transaction.atomic
def add_comment(user, share, form):
    if not visible_shares(user).filter(pk=share.pk).exists():
        raise PermissionDenied("This work isn't open for comments.")
    if share.author.pk == user.pk:
        raise PermissionDenied("You can't comment on your own work.")
    _check_can_post(user)
    hit_user("comment", user)
    comment = form.save(commit=False)
    comment.share, comment.author, comment.status = share, user, _first_status(user)
    comment.save()
    sync_todo(comment)
    return comment


def sync_todo(comment):
    """A visible comment is a to-do on the owner's project. A hidden one isn't."""
    if comment.status == VISIBLE:
        Feedback.objects.get_or_create(comment=comment, defaults={
            "project": comment.share.version.project, "source": "peer", "text": comment.improvement})
    else:
        Feedback.objects.filter(comment=comment).delete()


@transaction.atomic
def moderate(moderator, target, approve):
    """Approve or hide a share, comment or library resource, and close its reports."""
    if not moderator.profile.is_moderator:
        raise PermissionDenied("Moderators only.")
    author = target.author
    if author.pk == moderator.pk:
        raise PermissionDenied("Another moderator has to handle your own posts.")
    if isinstance(target, (Share, Comment)):
        if target.status == WITHDRAWN:
            raise ValidationError("The author has already withdrawn this.")
        if approve and isinstance(target, Share) and target.version.project.is_live:
            raise PermissionDenied("Live NEA can't be shared.")
        target.status = VISIBLE if approve else HIDDEN
        target.save(update_fields=["status"])
        if isinstance(target, Comment):
            sync_todo(target)
        profile = author.profile
        if not approve:
            profile.trusted = False
        elif not profile.suspended:
            approved = (Share.objects.filter(version__project__owner=author, status=VISIBLE).count()
                        + Comment.objects.filter(author=author, status=VISIBLE).count())
            profile.trusted = profile.trusted or approved >= TRUST_AFTER
        profile.save(update_fields=["trusted"])
    elif not approve:
        target.take_down()
    target.reports.update(resolved=True)


@transaction.atomic
def report(user, target, reason, details):
    """Reports are never refused. Past the daily limit they stop hiding things without a moderator."""
    try:
        hit_user("report", user)
        may_hide = True
    except Limited:
        may_hide = False
    kind = type(target).__name__.lower()
    Report.objects.get_or_create(
        reporter=user, resolved=False, **{kind: target}, defaults={"reason": reason, "details": details})
    if may_hide and isinstance(target, (Share, Comment)) and target.status == VISIBLE:
        people = target.reports.filter(resolved=False).values("reporter").distinct().count()
        if reason in Report.URGENT or people >= REPORTS_TO_HIDE:
            target.status = PENDING  # out of sight until a moderator decides
            target.save(update_fields=["status"])
            if isinstance(target, Comment):
                sync_todo(target)


@transaction.atomic
def suspend(moderator, person):
    if not moderator.profile.is_moderator or person.pk == moderator.pk or person.is_superuser:
        raise PermissionDenied("You can't suspend this account.")
    person.profile.suspended, person.profile.trusted = True, False
    person.profile.save(update_fields=["suspended", "trusted"])
