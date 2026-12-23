import io
import json
import zipfile
from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.core.management import CommandError, call_command
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone

from cards.models import Card
from core.models import Exam, StudyDay, Subject
from core.progress import rate, topic_ratings, weekly_streak
from coursework.models import VersionFile
from theory.models import Paper, Question

from .helpers import AppTest


class AccountTests(AppTest):
    def signup(self, **changes):
        self.client.logout()
        data = {"username": "cat", "pseudonym": "QuietOwl", "level": "gcse", "old_enough": "on",
                "password1": "correct-horse-9", "password2": "correct-horse-9", **changes}
        return self.client.post(reverse("signup"), data)

    def test_sign_up_creates_profile_and_signs_in(self):
        self.assertRedirects(self.signup(), reverse("dashboard"))
        self.assertEqual(get_user_model().objects.get(username="cat").profile.pseudonym, "QuietOwl")

    def test_sign_up_rejects_under_13_and_copied_or_taken_pseudonym(self):
        for changes in ({"old_enough": ""}, {"pseudonym": "cat"}, {"pseudonym": "ANN-X"}, {"pseudonym": "Ann Smith"}):
            with self.subTest(changes):
                self.assertEqual(self.signup(**changes).status_code, 200)
        self.assertFalse(get_user_model().objects.filter(username="cat").exists())

    def test_every_page_needs_a_sign_in(self):
        self.client.logout()
        for name in ("dashboard", "subjects", "projects", "papers", "review", "memorise", "community", "library", "account"):
            self.assertIn("/login/", self.client.get(reverse(name)).url)

    def test_export_contains_data_and_uploads_but_nobody_elses(self):
        self.version(self.project())
        Subject.objects.create(owner=self.ben, name="Ben's subject", level="gcse", board="aqa")
        response = self.client.get(reverse("account_export"))
        archive = zipfile.ZipFile(io.BytesIO(response.content))
        data = json.loads(archive.read("data.json"))
        self.assertEqual([s["name"] for s in data["subject"]], ["Biology"])
        self.assertEqual(len([n for n in archive.namelist() if n.startswith("uploads/")]), 1)
        self.assertNotIn("password", json.dumps(data))

    def test_delete_needs_password_and_removes_files(self):
        project = self.project()
        version = self.version(project)
        item = VersionFile.objects.get()
        storage, name = item.file.storage, item.file.name
        from community.models import Comment, Share
        share = Share.objects.create(version=version, ask="?", status="visible")
        Comment.objects.create(share=share, author=self.ben, criterion=project.criteria.get(), strength="a", improvement="b")
        self.client.post(reverse("account_delete"), {"password": "wrong"})
        self.assertTrue(storage.exists(name))
        self.client.post(reverse("account_delete"), {"password": "correct-horse-9"})
        self.assertFalse(get_user_model().objects.filter(username="ann").exists())
        self.assertFalse(storage.exists(name))


class SubjectTests(AppTest):
    def test_add_subject_topics_and_exam(self):
        self.client.post(reverse("subject_add"), {"name": "Physics", "level": "alevel", "board": "ocr", "target_grade": "A*"})
        subject = Subject.objects.get(name="Physics")
        url = reverse("subject", args=[subject.pk])
        self.client.post(url, {"names": "Waves\n\n Forces \nWaves"})
        self.assertEqual([t.name for t in subject.topics.all()], ["Forces", "Waves"])
        self.client.post(url, {"name": "Paper 1", "date": timezone.localdate() + timedelta(days=9)})
        self.assertContains(self.client.get(reverse("dashboard")), "9 days")

    def test_removing_a_topic_keeps_cards(self):
        card = Card.objects.create(owner=self.ann, subject=self.subject, topic=self.topic, front="q", back="a")
        self.client.post(reverse("topic_delete", args=[self.topic.pk]))
        card.refresh_from_db()
        self.assertIsNone(card.topic)

    def test_other_peoples_subjects_are_not_found(self):
        exam = Exam.objects.create(subject=self.subject, name="P1", date=timezone.localdate())
        self.client.force_login(self.ben)
        for name, pk in (("subject", self.subject.pk), ("subject_edit", self.subject.pk),
                         ("subject_delete", self.subject.pk), ("topic_rename", self.topic.pk)):
            self.assertEqual(self.client.get(reverse(name, args=[pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("exam_delete", args=[exam.pk])).status_code, 404)


class ProgressTests(AppTest):
    def test_rating_thresholds(self):
        self.assertEqual(rate(None, None)[1], "none")
        self.assertEqual([rate(p, None)[1] for p in (75, 74, 50, 49)], ["green", "amber", "amber", "red"])
        self.assertEqual(rate(40, 90)[0], 65)

    def test_topic_needs_five_marks_to_count(self):
        paper = Paper.objects.create(subject=self.subject, board="aqa", year=2023, name="P1")
        Question.objects.create(paper=paper, number="1", topic=self.topic, marks=1, out_of=4, error="knowledge")
        self.assertIsNone(topic_ratings(self.subject)[0]["score"])
        Question.objects.create(paper=paper, number="2", topic=self.topic, marks=1, out_of=1)
        self.assertEqual(topic_ratings(self.subject)[0]["score"], 40)

    def test_rest_days_and_unfinished_week_do_not_break_the_streak(self):
        self.ann.profile.study_days_goal = 3
        self.ann.profile.save()
        monday = date(2026, 3, 2)
        for week in (0, 1):
            for day in (0, 2, 5):
                StudyDay.objects.create(user=self.ann, date=monday + timedelta(days=7 * week + day))
        self.assertEqual(weekly_streak(self.ann, monday + timedelta(days=15))["weeks"], 2)
        self.assertEqual(weekly_streak(self.ann, monday + timedelta(days=22))["weeks"], 0)

    def test_dashboard_plan_puts_due_cards_first(self):
        Card.objects.create(owner=self.ann, subject=self.subject, front="q", back="a")
        response = self.client.get(reverse("dashboard"))
        self.assertEqual(response.context["plan"][0]["title"], "Review 1 card")
        self.assertContains(response, "a grade prediction")


class DemoTests(AppTest):
    def test_demo_data_refuses_to_run_outside_development(self):
        with self.assertRaises(CommandError):
            call_command("seed_demo")

    @override_settings(DEBUG=True)
    def test_demo_data_loads_and_every_main_page_opens(self):
        call_command("seed_demo", stdout=io.StringIO())
        self.assertEqual(Subject.objects.filter(owner__username="demo_student", name__contains="(demo)").count(), 3)
        self.client.force_login(get_user_model().objects.get(username="demo_student"))
        for name in ("dashboard", "subjects", "projects", "papers", "review", "memorise", "cards", "community", "library", "account"):
            self.assertEqual(self.client.get(reverse(name)).status_code, 200, name)
