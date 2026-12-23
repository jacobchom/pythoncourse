"""Fill an empty development database with clearly labelled demo data."""
import io
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from cards.models import Card
from cards.scheduling import review
from community.models import VISIBLE, Comment, Share
from community.services import sync_todo
from core.models import Exam, Profile, StudyDay, Subject, Topic
from coursework.models import Criterion, Feedback, Milestone, Project
from coursework.views import save_version
from library.models import Resource, ResourceCard, ResourceSource, Review
from theory.models import Paper, Question

PASSWORD = "demo-only-password"
PEOPLE = {
    "demo_student": ("DemoStudent", {}),
    "demo_friend": ("DemoFriend", {}),
    "demo_moderator": ("DemoModerator", {"is_moderator": True}),
    "demo_reviewer": ("DemoReviewer", {"is_reviewer": True}),
}


def demo_page(text):
    image = Image.new("RGB", (900, 1200), "white")
    draw = ImageDraw.Draw(image)
    for y in range(160, 1160, 48):
        draw.line((60, y, 840, y), fill="#b9c4ea", width=2)
    draw.text((60, 70), text, fill="#161b33", font_size=44)
    draw.text((60, 230), "Placeholder page. Not real coursework.", fill="#2540c8", font_size=34)
    out = io.BytesIO()
    image.save(out, "PNG")
    return ContentFile(out.getvalue()), "image/png", "png"


class Command(BaseCommand):
    help = __doc__

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Demo accounts have a public password, so this only runs with GRADEWISE_DEBUG=1.")
        User = get_user_model()
        if User.objects.filter(username__in=PEOPLE).exists():
            raise CommandError("Demo data is already here. Delete db.sqlite3 to start again.")
        users = {}
        for username, (pseudonym, flags) in PEOPLE.items():
            users[username] = User.objects.create_user(username, password=PASSWORD)
            Profile.objects.create(user=users[username], pseudonym=pseudonym, trusted=True, **flags)
        self.student(users["demo_student"])
        self.community(users)
        self.library(users)
        self.stdout.write(self.style.SUCCESS(
            f"Demo data added. Sign in as any of {', '.join(PEOPLE)} with the password {PASSWORD}"))

    def student(self, me):
        today, now = timezone.localdate(), timezone.now()
        plan = {
            "Biology (demo)": ("aqa", "8", ["Cells", "Infection", "Bioenergetics"], 74),
            "English Literature (demo)": ("aqa", "7", ["Macbeth", "Poetry"], 81),
            "Physics (demo)": ("aqa", "8", ["Forces", "Energy", "Waves"], 90),
        }
        subjects = {}
        for name, (board, target, topics, days) in plan.items():
            subject = subjects[name] = Subject.objects.create(
                owner=me, name=name, level="gcse", board=board, target_grade=target)
            Topic.objects.bulk_create(Topic(subject=subject, name=t) for t in topics)
            Exam.objects.create(subject=subject, name="Demo exam date", date=today + timedelta(days=days))
        bio = subjects["Biology (demo)"]
        topic = {t.name: t for t in Topic.objects.filter(subject__owner=me)}
        marks = [(3, 2, 5), (4, 3, 6), (5, 3, 7), (5, 4, 8)]
        for week, scores in enumerate(marks):
            paper = Paper.objects.create(
                subject=bio, board="aqa", year=2019 + week, name=f"Demo paper {week + 1}",
                sat_on=today - timedelta(days=28 - 7 * week))
            for i, (name, got, out_of, error) in enumerate(zip(
                    ["Cells", "Infection", "Bioenergetics"], scores, (6, 6, 9), ("technique", "knowledge", "misread"))):
                Question.objects.create(
                    paper=paper, number=str(i + 1), topic=topic[name], marks=got, out_of=out_of,
                    error=error, note="Demo note: what went wrong goes here.")
        lost = Question.objects.filter(paper__subject=bio, topic=topic["Infection"]).last()
        lit, physics = subjects["English Literature (demo)"], subjects["Physics (demo)"]
        cards = [
            Card(subject=bio, topic=topic["Infection"], question=lost, front="Which cells produce antibodies?",
                 back="Lymphocytes, a type of white blood cell"),
            Card(subject=lit, topic=topic["Macbeth"], kind="quote", front="The witches' closing couplet in the first scene",
                 back="Fair is foul, and foul is fair: Hover through the fog and filthy air.", source="Macbeth, Act 1 Scene 1"),
            Card(subject=physics, topic=topic["Energy"], kind="stat", front="Specific heat capacity of water",
                 value="4200", unit="J/kg°C", source="Rounded value used at GCSE"),
            Card(subject=physics, topic=topic["Forces"], kind="fact", front="State Newton's first law",
                 back="An object stays at rest or moves at a constant velocity unless a resultant force acts on it."),
            *[Card(subject=bio, topic=topic["Cells"], front=q, back=a) for q, a in [
                ("What does a ribosome do?", "Makes proteins"),
                ("Where does aerobic respiration mostly happen?", "In mitochondria"),
                ("What controls what enters and leaves a cell?", "The cell membrane")]],
        ]
        for card in cards:
            card.owner = me
            card.source = f"Demo card. {card.source}".strip()
            card.save()
        for card in cards[4:]:
            for days_ago in (9, 8, 5):
                card.refresh_from_db()
                review(card, 3, card.reps, now=now - timedelta(days=days_ago))
        for days_ago in range(1, 15):
            if days_ago % 7 not in (0, 3):
                StudyDay.objects.get_or_create(user=me, date=today - timedelta(days=days_ago))

        live = Project.objects.create(
            owner=me, subject=lit, title="Demo live NEA", kind="live", deadline=today + timedelta(days=40))
        Milestone.objects.create(project=live, title="First full draft", due=today + timedelta(days=12))
        Feedback.objects.create(project=live, source="teacher", text="Demo comment: what your teacher said goes here.")
        practice = Project.objects.create(
            owner=me, subject=bio, title="Demo practice write-up", kind="practice", deadline=today + timedelta(days=9))
        Milestone.objects.create(project=practice, title="Plan the method", due=today - timedelta(days=3), done=True)
        Milestone.objects.create(project=practice, title="Write the conclusion", due=today + timedelta(days=5))
        Criterion.objects.create(project=practice, text="Demo point: names the variables", met=True)
        Criterion.objects.create(project=practice, text="Demo point: conclusion uses the data")
        save_version(practice, {"note": "First try", "files": [demo_page("Demo write-up, page 1"), demo_page("Demo write-up, page 2")]})

    def community(self, users):
        version = Project.objects.get(owner=users["demo_student"], kind="practice").versions.get()
        share = Share.objects.create(version=version, ask="Is my conclusion clear enough?", status=VISIBLE)
        comment = Comment.objects.create(
            share=share, author=users["demo_friend"], criterion=version.project.criteria.last(), status=VISIBLE,
            strength="Demo comment: the layout is easy to follow.",
            improvement="Demo comment: quote two figures from your results in the conclusion.")
        sync_todo(comment)
        friend = users["demo_friend"]
        subject = Subject.objects.create(owner=friend, name="Geography (demo)", level="gcse", board="aqa")
        waiting = Project.objects.create(
            owner=friend, subject=subject, title="Demo post waiting for a moderator", kind="practice",
            deadline=timezone.localdate() + timedelta(days=20))
        Criterion.objects.create(project=waiting, text="Demo point: describes the pattern")
        Share.objects.create(
            version=save_version(waiting, {"note": "", "files": [demo_page("Demo fieldwork page")]}),
            ask="Have I described the pattern clearly?")

    def library(self, users):
        author = users["demo_friend"]
        Subject.objects.create(owner=author, name="Physics (demo)", level="gcse", board="aqa")
        for title, status in (("Demo deck: physics numbers", "approved"), ("Demo deck: waiting for a check", "pending")):
            deck = Resource.objects.create(
                author=author, title=title, kind="deck", subject="Physics", level="gcse", board="aqa",
                summary="Demo resource showing how a deck looks.", status=status)
            ResourceSource.objects.create(resource=deck, title="Demo source: put a textbook page or link here")
            ResourceCard.objects.create(
                resource=deck, kind="stat", front="Gravitational field strength on Earth", value="9.8", unit="N/kg")
            ResourceCard.objects.create(resource=deck, front="What is the unit of power?", back="The watt, W")
            if status == "approved":
                Review.objects.create(
                    resource=deck, reviewer=users["demo_reviewer"], revision=1, approved=True,
                    checked="Demo check: the value and both units.", against="Demo source: name the page you used")
