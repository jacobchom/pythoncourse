import io
from datetime import timedelta
from unittest.mock import patch

from django.core.exceptions import PermissionDenied
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from PIL import Image
from pypdf import PdfReader, PdfWriter

from community.models import Share
from community.services import share_version
from coursework import ai
from coursework.models import Feedback, Project, VersionFile

from .helpers import AppTest, jpeg

AI_ON = override_settings(AI_API_KEY="test-key", AI_MODEL="test-model")


class ProjectTests(AppTest):
    def upload(self, project, *files):
        return self.client.post(project.get_absolute_url(), {"add": "version", "files": files, "note": "x"})

    def test_create_and_track_progress(self):
        self.client.post(reverse("project_add"), {
            "subject": self.subject.pk, "title": "Essay", "kind": "practice", "deadline": timezone.localdate()})
        project = Project.objects.get()
        url = project.get_absolute_url()
        self.client.post(url, {"add": "milestone", "title": "Plan", "due": timezone.localdate() + timedelta(days=1)})
        self.client.post(url, {"add": "criterion", "text": "Uses evidence"})
        self.client.post(url, {"add": "feedback", "source": "teacher", "text": "Add a counter-argument"})
        self.assertEqual(project.progress, {"done": 0, "total": 3, "percent": 0})
        self.client.post(reverse("step_toggle", args=["feedback", project.feedback.get().pk]))
        self.assertEqual(Project.objects.get().progress["percent"], 33)

    def test_versions_are_numbered_and_images_lose_metadata(self):
        project = self.project()
        self.upload(project, jpeg(), jpeg())
        self.upload(project, jpeg())
        self.assertEqual([v.number for v in project.versions.all()], [2, 1])
        for item in VersionFile.objects.all():
            data = item.file.read()
            self.assertNotIn(b"SecretCamera", data)
            self.assertFalse(Image.open(io.BytesIO(data)).getexif())
            self.assertNotIn("name", item.file.name)

    def test_pdf_loses_author(self):
        writer, out = PdfWriter(), io.BytesIO()
        writer.add_blank_page(100, 100)
        writer.add_metadata({"/Author": "Real Name"})
        writer.write(out)
        self.upload(self.project(), SimpleUploadedFile("a.pdf", out.getvalue()))
        data = VersionFile.objects.get().file.read()
        self.assertNotIn(b"Real Name", data)
        self.assertEqual(len(PdfReader(io.BytesIO(data)).pages), 1)

    def test_bad_uploads_are_refused(self):
        project = self.project()
        big = SimpleUploadedFile("a.jpg", b"\xff" * (10 * 1024 * 1024 + 1))
        for bad in (SimpleUploadedFile("a.jpg", b"<script>alert(1)</script>", "image/jpeg"),
                    SimpleUploadedFile("a.pdf", b"%PDF-1.7 broken"), big):
            self.assertEqual(self.upload(project, bad).status_code, 200)
        self.assertFalse(VersionFile.objects.exists())

    def test_private_files_and_projects_are_hidden_from_other_users(self):
        project = self.project()
        version = self.version(project)
        url = reverse("file", args=[version.files.get().pk])
        self.assertEqual(self.client.get(url).status_code, 200)
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.get(project.get_absolute_url()).status_code, 404)
        self.assertEqual(self.client.post(reverse("version_delete", args=[version.pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("step_toggle", args=["criterion", project.criteria.get().pk])).status_code, 404)
        self.client.force_login(self.person("mod", is_moderator=True))
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.logout()
        self.assertEqual(self.client.get(url).status_code, 302)

    def test_cannot_file_work_under_someone_elses_subject(self):
        self.client.force_login(self.ben)
        self.ben.subjects.create(name="Art", level="gcse", board="aqa")
        self.client.post(reverse("project_add"), {
            "subject": self.subject.pk, "title": "x", "kind": "practice", "deadline": timezone.localdate()})
        self.assertFalse(Project.objects.exists())


class LiveNEATests(AppTest):
    def setUp(self):
        super().setUp()
        self.live = self.project("live")
        self.v = self.version(self.live)

    def test_direct_request_cannot_share_it(self):
        data = {"ask": "Help?", "checked_private": "on", "checked_practice": "on"}
        self.assertEqual(self.client.post(reverse("share_new", args=[self.v.pk]), data).status_code, 403)
        with self.assertRaises(PermissionDenied):
            share_version(self.ann, self.v, "Help?")
        self.assertFalse(Share.objects.exists())

    @AI_ON
    def test_direct_request_cannot_send_it_to_ai(self):
        with patch("coursework.ai._ask_provider") as provider:
            response = self.client.post(reverse("ai_feedback", args=[self.v.pk]), {"consent": "yes"})
            self.assertEqual(response.status_code, 403)
            with self.assertRaises(PermissionDenied):
                ai.get_feedback(self.v)
        provider.assert_not_called()

    def test_even_a_forced_share_row_exposes_nothing(self):
        share = Share.objects.create(version=self.v, ask="x", status="visible")
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(share.get_absolute_url()).status_code, 404)
        self.assertEqual(self.client.get(reverse("file", args=[self.v.files.get().pk])).status_code, 404)

    def edit(self, project, kind):
        return self.client.post(reverse("project_edit", args=[project.pk]), {
            "subject": self.subject.pk, "title": "t", "kind": kind, "deadline": timezone.localdate()})

    def test_cannot_be_relabelled_as_practice(self):
        self.assertContains(self.edit(self.live, "practice"), "be changed to practice")
        self.live.refresh_from_db()
        self.assertTrue(self.live.is_live)

    def test_practice_turned_live_withdraws_its_share(self):
        practice = self.project()
        share = Share.objects.create(version=self.version(practice), ask="x", status="visible")
        self.edit(practice, "live")
        share.refresh_from_db()
        self.assertEqual(share.status, "withdrawn")

    @AI_ON
    def test_page_explains_why_and_offers_neither(self):
        page = self.client.get(self.live.get_absolute_url())
        self.assertContains(page, "malpractice")
        self.assertNotContains(page, "Ask for feedback")
        self.assertNotContains(page, "Get AI feedback")


class AITests(AppTest):
    def setUp(self):
        super().setUp()
        self.p = self.project()
        self.v = self.version(self.p)
        self.url = reverse("ai_feedback", args=[self.v.pk])

    def test_hidden_without_a_key(self):
        self.assertNotContains(self.client.get(self.p.get_absolute_url()), "AI feedback")
        self.client.post(self.url, {"consent": "yes"})
        self.assertFalse(Feedback.objects.exists())

    @AI_ON
    def test_needs_consent_then_adds_labelled_todos(self):
        with patch("coursework.ai._ask_provider", return_value=["Quote a figure", " "]) as provider:
            self.client.post(self.url)
            provider.assert_not_called()
            self.client.post(self.url, {"consent": "yes"})
        self.assertEqual(Feedback.objects.get().source, "ai")
        self.assertContains(self.client.get(self.p.get_absolute_url()), "AI, may be wrong")

    @AI_ON
    def test_failure_is_explained_and_changes_nothing(self):
        with patch("coursework.ai._ask_provider", side_effect=ai.AIUnavailable("The AI service is busy.")):
            self.assertContains(self.client.post(self.url, {"consent": "yes"}, follow=True), "service is busy")
        self.assertFalse(Feedback.objects.exists())

    @AI_ON
    def test_cannot_use_someone_elses_work(self):
        self.client.force_login(self.ben)
        self.assertEqual(self.client.post(self.url, {"consent": "yes"}).status_code, 404)
