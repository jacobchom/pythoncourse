from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import RequestFactory, override_settings
from django.urls import reverse
from django.utils import timezone

from community.models import Comment, Report, Share
from core.limits import RULES, address
from core.models import Attempt
from library.models import ErrorFlag, Resource, ResourceSource

from .helpers import AppTest

BLOCKED = "too many times"


def later(**gap):
    Attempt.objects.all().update(created=timezone.now() - timedelta(**gap))


class SignInLimitTests(AppTest):
    def setUp(self):
        super().setUp()
        self.client.logout()

    def sign_in(self, name="ann", password="wrong", ip="10.0.0.1", url=None, **extra):
        return self.client.post(url or reverse("login"), {"username": name, "password": password}, REMOTE_ADDR=ip, **extra)

    def signed_in(self):
        return "_auth_user_id" in self.client.session

    def test_sixth_guess_is_refused_even_with_the_right_password(self):
        for _ in range(5):
            self.assertNotContains(self.sign_in(), BLOCKED)
        self.assertContains(self.sign_in(password="correct-horse-9"), "Try again in about 15 minutes.")
        self.assertFalse(self.signed_in())

    def test_works_again_after_the_wait_and_trying_early_does_not_extend_it(self):
        for _ in range(8):
            self.sign_in()
        self.assertEqual(Attempt.objects.filter(action="signin_account").count(), 5)
        later(minutes=16)
        self.sign_in(password="correct-horse-9")
        self.assertTrue(self.signed_in())

    def test_success_clears_the_count(self):
        for _ in range(4):
            self.sign_in()
        self.sign_in(password="correct-horse-9")
        self.client.logout()
        for _ in range(4):
            self.sign_in()
        self.sign_in(password="correct-horse-9")
        self.assertTrue(self.signed_in())

    def test_other_people_at_the_same_school_can_still_sign_in(self):
        for _ in range(6):
            self.sign_in()
        self.sign_in("ben", "correct-horse-9")
        self.assertTrue(self.signed_in())

    def test_one_account_is_protected_from_many_addresses(self):
        for n in range(20):
            self.sign_in("ann" if n % 2 else "ANN", ip=f"10.0.1.{n}")
        self.assertContains(self.sign_in(password="correct-horse-9", ip="10.0.2.1"), BLOCKED)

    def test_one_address_cannot_try_many_accounts(self):
        for n in range(60):
            self.sign_in(f"guess{n}")
        self.assertContains(self.sign_in("ben", "correct-horse-9"), BLOCKED)

    def test_unknown_usernames_look_the_same(self):
        for name in ("ann", "nobody"):
            for _ in range(5):
                self.assertContains(self.sign_in(name), "correct username and password")
            self.assertContains(self.sign_in(name), BLOCKED)

    def test_admin_shares_the_limit(self):
        get_user_model().objects.create_superuser("boss", password="correct-horse-9")
        for _ in range(5):
            self.sign_in("boss", url=reverse("admin:login"))
        for url in (reverse("admin:login"), reverse("login")):
            self.assertContains(self.sign_in("boss", "correct-horse-9", url=url), BLOCKED)

    def test_faked_forwarded_address_does_not_help(self):
        for n in range(5):
            self.sign_in(HTTP_X_FORWARDED_FOR=f"1.2.3.{n}")
        self.assertContains(self.sign_in(HTTP_X_FORWARDED_FOR="9.9.9.9"), BLOCKED)

    def test_address_reads_only_what_our_proxies_added(self):
        def seen(forwarded, proxies, remote="10.0.0.1"):
            request = RequestFactory().get("/", REMOTE_ADDR=remote, HTTP_X_FORWARDED_FOR=forwarded)
            with override_settings(TRUSTED_PROXIES=proxies):
                return address(request)
        self.assertEqual(seen("6.6.6.6, 5.5.5.5", 0), "10.0.0.1")
        self.assertEqual(seen("6.6.6.6, 5.5.5.5", 1), "5.5.5.5")
        self.assertEqual(seen("", 1), "10.0.0.1")
        self.assertEqual(seen("", 0, "2001:db8:1:2::1"), seen("", 0, "2001:db8:1:2::ffff"))

    def test_nothing_readable_is_stored_and_old_rows_go(self):
        self.sign_in()
        self.assertFalse(Attempt.objects.filter(key__contains="ann").exists())
        self.assertFalse(Attempt.objects.filter(key__contains="10.0").exists())
        later(hours=25)
        self.sign_in("ben")
        self.assertEqual(Attempt.objects.count(), 3)

    def test_password_checks_when_signed_in(self):
        self.client.force_login(self.ann)
        change = {"new_password1": "brand-new-horse-9", "new_password2": "brand-new-horse-9"}
        for _ in range(3):
            self.assertContains(self.client.post(reverse("account_delete"), {"password": "wrong"}), "nothing was deleted")
        for _ in range(2):
            self.client.post(reverse("password_change"), {"old_password": "wrong", **change})
        self.assertContains(self.client.post(reverse("account_delete"), {"password": "correct-horse-9"}), BLOCKED)
        self.assertContains(
            self.client.post(reverse("password_change"), {"old_password": "correct-horse-9", **change}), BLOCKED)
        self.ann.refresh_from_db()
        self.assertTrue(self.ann.check_password("correct-horse-9"))
        later(minutes=16)
        self.client.post(reverse("password_change"), {"old_password": "correct-horse-9", **change})
        self.ann.refresh_from_db()
        self.assertTrue(self.ann.check_password("brand-new-horse-9"))

    def test_sign_ups_from_one_address(self):
        def join(n, ip="10.0.0.1"):
            self.client.logout()
            return self.client.post(reverse("signup"), {
                "username": f"new{n}", "pseudonym": f"Owl{n}xx", "level": "gcse", "old_enough": "on",
                "password1": "correct-horse-9", "password2": "correct-horse-9"}, REMOTE_ADDR=ip)
        with patch.dict(RULES, signup=[(2, timedelta(hours=1))]):
            join(1), join(2)
            self.assertContains(join(3), BLOCKED)
            self.assertFalse(get_user_model().objects.filter(username="new3").exists())
            self.assertEqual(join(3, "10.0.0.2").status_code, 302)


class PostingLimitTests(AppTest):
    def setUp(self):
        super().setUp()
        self.p = self.project()

    def visible(self):
        return Share.objects.create(version=self.version(self.p), ask="Clear?", status="visible")

    def test_shares(self):
        def share():
            return self.client.post(reverse("share_new", args=[self.version(self.p).pk]), {
                "ask": "Clear?", "checked_private": "on", "checked_practice": "on"})
        for _ in range(5):
            self.assertEqual(share().status_code, 302)
        self.assertContains(share(), "Try again in about 24 hours.")
        self.assertEqual(Share.objects.count(), 5)

    def test_comments_and_deleting_does_not_reset(self):
        share = self.visible()
        self.client.force_login(self.ben)
        data = {"criterion": self.p.criteria.get().pk, "strength": "Clear", "improvement": "Keep this text"}
        for _ in range(10):
            self.client.post(share.get_absolute_url(), data)
        self.assertEqual(Comment.objects.count(), 10)
        Comment.objects.all().delete()
        blocked = self.client.post(share.get_absolute_url(), data)
        self.assertContains(blocked, BLOCKED)
        self.assertContains(blocked, "Keep this text")  # their words aren't lost
        self.assertFalse(Comment.objects.exists())

    def test_daily_comment_limit(self):
        share = self.visible()
        self.client.force_login(self.ben)
        data = {"criterion": self.p.criteria.get().pk, "strength": "Clear", "improvement": "More"}
        for _ in range(3):
            for _ in range(10):
                self.client.post(share.get_absolute_url(), data)
            later(hours=2)
        self.assertContains(self.client.post(share.get_absolute_url(), data), "Try again in about 22 hours.")
        self.assertEqual(Comment.objects.count(), 30)

    def test_reports_are_never_refused_but_stop_hiding(self):
        shares = [self.visible() for _ in range(11)]
        self.client.force_login(self.ben)
        for share in shares:
            self.client.post(reverse("report", args=["share", share.pk]), {"reason": "safety"})
        self.assertEqual(Report.objects.count(), 11)
        self.assertEqual(Share.objects.filter(status="pending").count(), 10)
        mod = self.person("mod", is_moderator=True)
        self.client.force_login(mod)
        self.assertEqual(len(self.client.get(reverse("moderation")).context["rows"]), 11)

    def resource(self, **fields):
        resource = Resource.objects.create(
            author=self.ann, title="Notes", kind="notes", subject="Biology", level="gcse", board="aqa",
            summary="s", body="b", **fields)
        ResourceSource.objects.create(resource=resource, title="Textbook p1")
        return resource

    def test_library_submissions(self):
        items = [self.resource() for _ in range(6)]
        for item in items:
            page = self.client.post(reverse("resource_submit", args=[item.pk]), follow=True)
        self.assertContains(page, BLOCKED)
        self.assertEqual(Resource.objects.filter(status=Resource.PENDING).count(), 5)

    def test_error_flags(self):
        item = self.resource(status=Resource.APPROVED)
        self.client.force_login(self.ben)
        for _ in range(11):
            page = self.client.post(reverse("resource_flag", args=[item.pk]), {"text": "Wrong"}, follow=True)
        self.assertContains(page, BLOCKED)
        self.assertEqual(ErrorFlag.objects.count(), 10)
