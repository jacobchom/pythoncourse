from django.core.exceptions import PermissionDenied, ValidationError
from django.urls import reverse

from cards.models import Card
from community.models import Comment, Report, Share
from coursework.models import Feedback
from library.models import ErrorFlag, Resource, ResourceCard, ResourceSource
from library.services import record_review

from .helpers import AppTest


class CommunityTests(AppTest):
    def setUp(self):
        super().setUp()
        self.mod = self.person("mod", is_moderator=True)
        self.p = self.project()
        self.v = self.version(self.p)
        self.file_url = reverse("file", args=[self.v.files.get().pk])

    def share(self):
        self.client.force_login(self.ann)
        return self.client.post(reverse("share_new", args=[self.v.pk]), {
            "ask": "Clear?", "checked_private": "on", "checked_practice": "on"})

    def moderate(self, kind, pk, action="approve", who=None):
        self.client.force_login(who or self.mod)
        return self.client.post(reverse("moderate", args=[kind, pk]), {"action": action})

    def visible_share(self):
        return Share.objects.create(version=self.v, ask="Clear?", status="visible")

    def comment(self, share, who):
        self.client.force_login(who)
        return self.client.post(share.get_absolute_url(), {
            "criterion": self.p.criteria.get().pk, "strength": "Clear graph", "improvement": "Name the variables"})

    def test_new_posters_are_held_then_approved_and_the_comment_becomes_a_todo(self):
        self.share()
        share = Share.objects.get()
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(share.get_absolute_url()).status_code, 404)
        self.assertEqual(self.client.get(self.file_url).status_code, 404)
        self.client.force_login(self.mod)
        self.assertEqual(self.client.get(self.file_url).status_code, 200)  # has to see it to judge it
        self.moderate("share", share.pk)
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(self.file_url).status_code, 200)
        self.comment(share, self.ben)
        self.assertFalse(Feedback.objects.exists())
        self.client.force_login(self.ann)
        self.assertNotContains(self.client.get(share.get_absolute_url()), "Name the variables")
        self.moderate("comment", Comment.objects.get().pk)
        self.assertEqual(Feedback.objects.get().text, "Name the variables")
        self.client.force_login(self.ann)
        self.client.post(reverse("comment_helpful", args=[Comment.objects.get().pk]))
        self.assertTrue(Comment.objects.get().helpful)

    def test_must_tick_both_privacy_checks(self):
        self.client.post(reverse("share_new", args=[self.v.pk]), {"ask": "Clear?", "checked_practice": "on"})
        self.assertFalse(Share.objects.exists())

    def test_only_the_owner_can_share_withdraw_or_mark_helpful(self):
        share = self.visible_share()
        self.comment(share, self.ben)
        self.assertEqual(self.client.post(reverse("share_withdraw", args=[share.pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("comment_helpful", args=[Comment.objects.get().pk])).status_code, 404)
        self.assertEqual(self.client.get(reverse("share_new", args=[self.v.pk])).status_code, 404)

    def test_withdrawing_closes_the_files(self):
        share = self.visible_share()
        self.client.post(reverse("share_withdraw", args=[share.pk]))
        for who in (self.ben, self.mod):
            self.client.force_login(who)
            self.assertEqual(self.client.get(self.file_url).status_code, 404)

    def test_no_comment_on_own_work(self):
        self.assertEqual(self.comment(self.visible_share(), self.ann).status_code, 403)

    def test_block_hides_both_ways(self):
        share = self.visible_share()
        self.client.post(reverse("block", args=[self.ben.pk]))
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(share.get_absolute_url()).status_code, 404)
        self.assertEqual(self.client.get(self.file_url).status_code, 404)
        self.client.force_login(self.ann)
        self.client.post(reverse("unblock", args=[self.ben.pk]))
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(share.get_absolute_url()).status_code, 200)

    def test_personal_information_report_hides_at_once(self):
        share = self.visible_share()
        self.client.force_login(self.ben)
        self.client.post(reverse("report", args=["share", share.pk]), {"reason": "personal"})
        share.refresh_from_db()
        self.assertEqual(share.status, "pending")
        self.client.force_login(self.mod)
        self.assertContains(self.client.get(reverse("moderation")), "personal information")

    def test_other_reports_need_two_people(self):
        share = self.visible_share()
        for who, status in ((self.ben, "visible"), (self.ben, "visible"), (self.person("cat"), "pending")):
            self.client.force_login(who)
            self.client.post(reverse("report", args=["share", share.pk]), {"reason": "wrong"})
            share.refresh_from_db()
            self.assertEqual(share.status, status)
        self.moderate("share", share.pk)
        self.assertFalse(Report.objects.filter(resolved=False).exists())

    def test_moderation_rules(self):
        share = self.visible_share()
        self.assertEqual(self.moderate("share", share.pk, who=self.ben).status_code, 403)
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(reverse("moderation")).status_code, 403)
        self.ann.profile.is_moderator = True
        self.ann.profile.save()
        self.assertEqual(self.moderate("share", share.pk, who=self.ann).status_code, 403)

    def test_hidden_work_cannot_be_reshared_and_suspended_users_cannot_post(self):
        share = self.visible_share()
        self.moderate("share", share.pk, "suspend")
        self.assertEqual(self.share().status_code, 403)
        other = self.project()
        self.v = self.version(other)
        self.assertEqual(self.share().status_code, 403)

    def test_three_approvals_build_trust_and_hiding_removes_it(self):
        for _ in range(3):
            self.v = self.version(self.p)
            self.share()
            self.moderate("share", Share.objects.first().pk)
        self.ann.profile.refresh_from_db()
        self.assertTrue(self.ann.profile.trusted)
        self.moderate("share", Share.objects.first().pk, "hide")
        self.ann.profile.refresh_from_db()
        self.assertFalse(self.ann.profile.trusted)

    def test_only_pseudonyms_are_shown(self):
        share = self.visible_share()
        self.client.force_login(self.ben)
        for page in (share.get_absolute_url(), reverse("community")):
            self.assertContains(self.client.get(page), "ann-x")
            self.assertNotContains(self.client.get(page), ">ann<")


class LibraryTests(AppTest):
    def setUp(self):
        super().setUp()
        self.reviewer = self.person("rev", is_reviewer=True)

    def deck(self, status="draft"):
        deck = Resource.objects.create(author=self.ann, title="Units", kind="deck", subject="Physics", level="gcse",
                                       board="aqa", summary="Key units", status=status)
        ResourceCard.objects.create(resource=deck, front="Unit of power?", back="Watt")
        ResourceSource.objects.create(resource=deck, title="Textbook p4")
        return deck

    def decide(self, deck, who, decision="approve", **extra):
        self.client.force_login(who)
        return self.client.post(reverse("review_resource", args=[deck.pk]), {
            "decision": decision, "revision": deck.revision, "checked": "Every unit", "against": "Specification",
            "notes": "", **extra})

    def status(self, deck):
        deck.refresh_from_db()
        return deck.status

    def test_submit_needs_content_and_a_source(self):
        deck = self.deck()
        deck.sources.all().delete()
        url = reverse("resource_submit", args=[deck.pk])
        self.assertContains(self.client.post(url, follow=True), "at least one source")
        ResourceSource.objects.create(resource=deck, title="p4")
        self.client.post(url)
        self.assertEqual(self.status(deck), "pending")

    def test_only_approved_is_public(self):
        deck = self.deck()
        url = deck.get_absolute_url()
        for status, code in (("draft", 404), ("pending", 404), ("rejected", 404), ("approved", 200)):
            Resource.objects.update(status=status)
            self.client.force_login(self.ben)
            self.assertEqual(self.client.get(url).status_code, code, status)
            self.assertEqual("Units" in self.client.get(reverse("library")).content.decode(), code == 200)

    def test_author_cannot_approve_even_as_a_reviewer(self):
        deck = self.deck("pending")
        self.ann.profile.is_reviewer = True
        self.ann.profile.save()
        self.assertEqual(self.decide(deck, self.ann).status_code, 403)
        with self.assertRaises(PermissionDenied):
            record_review(self.ann, deck, 1, True, "x", "y")
        self.assertEqual(self.status(deck), "pending")

    def test_ordinary_users_cannot_approve(self):
        deck = self.deck("pending")
        self.assertEqual(self.decide(deck, self.ben).status_code, 403)
        self.assertEqual(self.status(deck), "pending")

    def test_approval_records_what_was_checked(self):
        deck = self.deck("pending")
        self.decide(deck, self.reviewer, checked="")
        self.assertEqual(self.status(deck), "pending")
        self.decide(deck, self.reviewer)
        self.assertEqual(self.status(deck), "approved")
        self.client.force_login(self.ben)
        self.assertContains(self.client.get(deck.get_absolute_url()), "Every unit")

    def test_every_kind_of_edit_returns_to_pending(self):
        deck = self.deck()
        url = deck.get_absolute_url()
        edits = {
            "details": lambda: self.client.post(reverse("resource_edit", args=[deck.pk]), {
                "title": "New", "subject": "Physics", "level": "gcse", "board": "aqa", "summary": "s"}),
            "add card": lambda: self.client.post(url, {"add": "card", "kind": "flash", "front": "a", "back": "b"}),
            "remove card": lambda: self.client.post(reverse("part_delete", args=["card", deck.cards.first().pk])),
            "add source": lambda: self.client.post(url, {"add": "source", "title": "p5"}),
            "remove source": lambda: self.client.post(reverse("part_delete", args=["source", deck.sources.first().pk])),
        }
        for name, edit in edits.items():
            with self.subTest(name):
                Resource.objects.update(status="approved")
                before = Resource.objects.get().revision
                edit()
                self.assertEqual(self.status(deck), "pending")
                self.assertEqual(deck.revision, before + 1)

    def test_approval_of_a_stale_revision_is_refused(self):
        deck = self.deck("pending")
        self.client.post(deck.get_absolute_url(), {"add": "source", "title": "p5"})
        self.assertContains(self.decide(deck, self.reviewer), "changed this while you were reading")
        self.assertEqual(self.status(deck), "pending")

    def test_sending_back_needs_a_reason(self):
        deck = self.deck("pending")
        self.assertContains(self.decide(deck, self.reviewer, "reject"), "Tell the author")
        self.decide(deck, self.reviewer, "reject", notes="Card 1 is wrong")
        self.assertEqual(self.status(deck), "rejected")

    def test_copy_adds_new_cards_once_and_only_from_approved(self):
        deck = self.deck("pending")
        subject = self.ben.subjects.create(name="Physics", level="gcse", board="aqa")
        url = reverse("resource_copy", args=[deck.pk])
        self.client.force_login(self.ben)
        self.assertEqual(self.client.post(url, {"subject": subject.pk}).status_code, 404)
        Resource.objects.update(status="approved")
        for _ in range(2):
            self.client.post(url, {"subject": subject.pk})
        self.assertEqual(Card.objects.filter(owner=self.ben).count(), 1)
        self.assertContains(self.client.get(reverse("review")), "Unit of power?")
        self.assertEqual(self.client.post(url, {"subject": self.subject.pk}).status_code, 404)

    def test_search_rate_and_flag(self):
        deck = self.deck("approved")
        self.client.force_login(self.ben)
        self.assertContains(self.client.get(reverse("library") + "?q=power"), "Units")
        self.assertNotContains(self.client.get(reverse("library") + "?q=zebra"), "Units")
        self.client.post(reverse("resource_rate", args=[deck.pk]), {"stars": 4})
        self.client.post(reverse("resource_rate", args=[deck.pk]), {"stars": 2})
        self.assertContains(self.client.get(deck.get_absolute_url()), "2.0/5")
        self.client.post(reverse("resource_flag", args=[deck.pk]), {"text": "Watt is right but lower case"})
        settle = reverse("flag_settle", args=[ErrorFlag.objects.get().pk])
        self.assertEqual(self.client.post(settle, {"action": "uphold"}).status_code, 403)
        self.client.force_login(self.reviewer)
        self.client.post(settle, {"action": "uphold"})
        self.assertEqual(self.status(deck), "rejected")

    def test_cannot_approve_twice_or_without_content(self):
        deck = self.deck("approved")
        with self.assertRaises(ValidationError):
            record_review(self.reviewer, deck, deck.revision, True, "x", "y")

    def test_notes_are_escaped(self):
        Resource.objects.create(author=self.ann, title="N", kind="notes", subject="P", level="gcse", board="aqa",
                                summary="s", status="approved", body="<script>alert(1)</script>")
        self.assertNotContains(self.client.get(Resource.objects.get().get_absolute_url()), "<script>alert")
