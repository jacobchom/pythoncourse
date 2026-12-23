"""Every figure shown on the dashboard is worked out here."""
from collections import Counter, defaultdict
from datetime import timedelta

from django.urls import reverse
from django.utils import timezone

from .models import Exam, StudyDay

MIN_MARKS, MIN_CARDS = 5, 3
GREEN, AMBER = 75, 50


def rate(paper, recall):
    """Average whichever measures have enough evidence. Returns (score, status, label)."""
    counted = [p for p in (paper, recall) if p is not None]
    if not counted:
        return None, "none", "Not enough yet"
    score = round(sum(counted) / len(counted))
    if score >= GREEN:
        return score, "green", "Green"
    if score >= AMBER:
        return score, "amber", "Amber"
    return score, "red", "Red"


def topic_ratings(subject):
    from cards.scheduling import recall_now
    from theory.models import Question

    got, out_of, recall = Counter(), Counter(), defaultdict(list)
    for q in Question.objects.filter(paper__subject=subject, topic__isnull=False):
        got[q.topic_id] += q.marks
        out_of[q.topic_id] += q.out_of
    for card in subject.cards.filter(topic__isnull=False, reps__gt=0):
        recall[card.topic_id].append(recall_now(card))
    rows = []
    for topic in subject.topics.all():
        g, o, r = got[topic.pk], out_of[topic.pk], recall[topic.pk]
        paper = round(100 * g / o) if o >= MIN_MARKS else None
        remembered = round(100 * sum(r) / len(r)) if len(r) >= MIN_CARDS else None
        score, status, label = rate(paper, remembered)
        rows.append({
            "topic": topic, "got": g, "out_of": o, "paper": paper, "cards": len(r),
            "recall": remembered, "score": score, "status": status, "label": label,
        })
    return sorted(rows, key=lambda r: (r["score"] is None, r["score"] or 0, r["topic"].name))


def weekly_streak(user, today=None):
    """Consecutive weeks (Monday to Sunday) that met the goal. This week adds to the
    streak once it is met, but cannot break it while it is still running."""
    today = today or timezone.localdate()
    goal = user.profile.study_days_goal
    weeks = Counter(d - timedelta(days=d.weekday()) for d in user.study_days.values_list("date", flat=True))
    this_week = today - timedelta(days=today.weekday())
    streak = int(weeks[this_week] >= goal)
    week = this_week - timedelta(days=7)
    while weeks[week] >= goal:
        streak += 1
        week -= timedelta(days=7)
    return {"weeks": streak, "days": weeks[this_week], "goal": goal}


def upcoming_exams(user):
    return Exam.objects.filter(subject__owner=user, date__gte=timezone.localdate()).select_related("subject")


def today_plan(user, ratings, due):
    """An ordered to-do list. Each item says why it is there."""
    from coursework.models import Milestone, Project

    today, soon = timezone.localdate(), timezone.localdate() + timedelta(days=14)
    plan = []
    if due:
        plan.append({
            "title": f"Review {due} card{'' if due == 1 else 's'}", "url": reverse("review"),
            "why": "Due now, so this is when a review helps most.",
        })
    dated = [
        (m.due, m.title, m.project) for m in Milestone.objects.filter(
            project__owner=user, done=False, due__lte=soon).select_related("project")
    ] + [
        (p.deadline, f"Hand in {p.title}", p) for p in Project.objects.filter(
            owner=user, handed_in=False, deadline__lte=soon)
    ]
    for due_date, title, project in sorted(dated, key=lambda d: d[0])[:3]:
        days = (due_date - today).days
        when = "Overdue" if days < 0 else "Due today" if days == 0 else f"Due in {days} day{'' if days == 1 else 's'}"
        plan.append({"title": title, "url": project.get_absolute_url(), "why": f"{when} · {project.title}"})
    weak = next((r for r in ratings if r["status"] in ("red", "amber")), None)
    if weak:
        plan.append({
            "title": f"Work on {weak['topic'].name}", "url": reverse("subject", args=[weak["topic"].subject_id]),
            "why": f"Your lowest rated topic, at {weak['score']}%.",
        })
    exam = upcoming_exams(user).first()
    if exam and exam.days_left <= 60:
        plan.append({
            "title": f"Do a past paper for {exam.subject}", "url": reverse("paper_add") + f"?subject={exam.subject_id}",
            "why": f"{exam.name} is your next exam, in {exam.days_left} days.",
        })
    return plan
