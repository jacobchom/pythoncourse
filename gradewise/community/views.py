from django import forms
from django.contrib import messages
from django.contrib.auth import get_user_model
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from coursework.models import Version
from library.models import Resource

from . import services
from .models import PENDING, VISIBLE, Block, Comment, Report, Share


class ShareForm(forms.ModelForm):
    checked_private = forms.BooleanField(
        label="I've checked every page and hidden names, faces, school names and candidate numbers")
    checked_practice = forms.BooleanField(label="This is practice work and will never be handed in for marks")

    class Meta:
        model = Share
        fields = ["ask"]


class CommentForm(forms.ModelForm):
    class Meta:
        model = Comment
        fields = ["criterion", "strength", "improvement"]
        widgets = {"strength": forms.Textarea(attrs={"rows": 2}), "improvement": forms.Textarea(attrs={"rows": 2})}

    def __init__(self, *args, share, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["criterion"].queryset = share.version.project.criteria.all()


class ReportForm(forms.ModelForm):
    class Meta:
        model = Report
        fields = ["reason", "details"]
        widgets = {"reason": forms.RadioSelect, "details": forms.Textarea(attrs={"rows": 3})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["reason"].choices = Report.REASONS


def community(request):
    level = request.GET.get("level", "")
    shares = services.visible_shares(request.user)
    if level in ("gcse", "alevel"):
        shares = shares.filter(version__project__subject__level=level)
    return render(request, "community/community.html", {
        "shares": shares[:50], "level": level,
        "mine": Share.objects.filter(version__project__owner=request.user).select_related("version__project")})


def share_new(request, version_pk):
    version = get_object_or_404(Version, pk=version_pk, project__owner=request.user)
    if version.project.is_live:
        raise PermissionDenied("Live NEA can't be shared. Getting help from other students on work that counts "
                               "towards your grade can be treated as malpractice.")
    form = ShareForm(request.POST or None)
    if form.is_valid():
        try:
            share = services.share_version(request.user, version, form.cleaned_data["ask"])
        except ValidationError as error:
            form.add_error(None, error)
        else:
            messages.success(request, "Shared." if share.status == VISIBLE else
                             "Sent to a moderator. It will appear once they've checked it.")
            return redirect(share)
    return render(request, "community/share_form.html", {"form": form, "version": version})


def find_share(request, pk):
    share = get_object_or_404(Share.objects.select_related("version__project__owner__profile"), pk=pk)
    me = request.user
    if share.author == me or services.visible_shares(me).filter(pk=pk).exists():
        return share
    if me.profile.is_moderator and share.status != "withdrawn" and not share.version.project.is_live:
        return share
    raise Http404


def share(request, pk):
    share = find_share(request, pk)
    mine = share.author == request.user
    form = CommentForm(request.POST or None, share=share)
    if request.method == "POST" and form.is_valid():
        try:
            comment = services.add_comment(request.user, share, form)
        except ValidationError as error:
            form.add_error(None, error)
        else:
            messages.success(request, "Comment posted." if comment.status == VISIBLE else
                             "Thanks. A moderator will check your comment before it appears.")
            return redirect(share)
    return render(request, "community/share.html", {
        "share": share, "mine": mine, "form": form, "comments": services.visible_comments(request.user, share),
        "can_comment": not mine and share.status == VISIBLE and not request.user.profile.suspended})


@require_POST
def share_withdraw(request, pk):
    share = get_object_or_404(Share, pk=pk, version__project__owner=request.user)
    services.withdraw(share)
    messages.success(request, "Withdrawn. Nobody else can open it now.")
    return redirect(share.version.project)


@require_POST
def comment_helpful(request, pk):
    comment = get_object_or_404(Comment, pk=pk, share__version__project__owner=request.user, status=VISIBLE)
    comment.helpful = not comment.helpful
    comment.save(update_fields=["helpful"])
    return redirect(comment.share)


def comment_delete(request, pk):
    from core.views import confirm_delete
    comment = get_object_or_404(Comment, pk=pk, author=request.user)
    return confirm_delete(request, comment, comment.get_absolute_url()) or redirect(comment.share)


def report(request, kind, pk):
    if kind == "share":
        target = find_share(request, pk)
    elif kind == "comment":
        target = get_object_or_404(Comment, pk=pk)
        if not services.visible_comments(request.user, find_share(request, target.share_id)).filter(pk=pk).exists():
            raise Http404
    elif kind == "resource":
        target = get_object_or_404(Resource, pk=pk, status=Resource.APPROVED)
    else:
        raise Http404
    form = ReportForm(request.POST or None)
    if form.is_valid():
        services.report(request.user, target, form.cleaned_data["reason"], form.cleaned_data["details"])
        messages.success(request, "Reported. A moderator will look at it. If someone is in danger now, call 999.")
        return redirect("library" if kind == "resource" else "community")
    return render(request, "community/report.html", {"form": form, "target": target})


@require_POST
def block(request, pk):
    person = get_object_or_404(get_user_model(), pk=pk)
    if person != request.user:
        Block.objects.get_or_create(blocker=request.user, blocked=person)
        messages.success(request, f"Blocked {person.profile}. You won't see each other's posts.")
    return redirect("community")


@require_POST
def unblock(request, pk):
    Block.objects.filter(blocker=request.user, blocked_id=pk).delete()
    return redirect("account")


def moderation(request):
    if not request.user.profile.is_moderator:
        raise PermissionDenied("Moderators only.")
    items = []
    querysets = {
        "share": Share.objects.filter(status=PENDING, version__project__kind="practice"),
        "comment": Comment.objects.filter(status=PENDING, share__status__in=[PENDING, VISIBLE]),
    }
    for kind, waiting in querysets.items():
        model = waiting.model
        reported = model.objects.filter(reports__resolved=False, status=VISIBLE)
        items += [(kind, target) for target in {*waiting, *reported}]
    items += [("resource", r) for r in Resource.objects.filter(reports__resolved=False).distinct()]
    rows = [{
        "kind": kind, "target": t, "mine": t.author == request.user,
        "reports": [r for r in t.reports.all() if not r.resolved],
    } for kind, t in items]
    rows.sort(key=lambda r: (not any(x.reason in Report.URGENT for x in r["reports"]), -len(r["reports"]), r["target"].pk))
    return render(request, "community/moderation.html", {"rows": rows})


@require_POST
def moderate(request, kind, pk):
    model = {"share": Share, "comment": Comment, "resource": Resource}.get(kind)
    if model is None:
        raise Http404
    target = get_object_or_404(model, pk=pk)
    action = request.POST.get("action")
    try:
        if action not in ("approve", "hide", "suspend"):
            raise ValidationError("Choose what to do.")
        services.moderate(request.user, target, approve=action == "approve")
        if action == "suspend":
            services.suspend(request.user, target.author)
        messages.success(request, {"approve": "Kept visible.", "hide": "Hidden.",
                                   "suspend": "Hidden, and the account can no longer post."}[action])
    except ValidationError as error:
        messages.error(request, " ".join(error.messages))
    return redirect("moderation")
