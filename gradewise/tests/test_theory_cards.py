from datetime import timedelta

from django.urls import reverse
from django.utils import timezone

from cards import memorise, scheduling
from cards.models import Card
from theory.models import Paper, Question

from .helpers import AppTest


class PaperTests(AppTest):
    def log(self, **changes):
        return self.client.post(reverse("paper_add"), {
            "subject": self.subject.pk, "board": "aqa", "year": 2023, "series": "jun", "name": "Paper 1",
            "url": "https://www.aqa.org.uk/find-past-papers", "sat_on": timezone.localdate(), **changes})

    def test_only_official_links(self):
        for url in ("https://example.com/p.pdf", "http://www.aqa.org.uk/x", "https://aqa.org.uk.evil.com/", "https://evilaqa.org.uk/"):
            self.assertContains(self.log(url=url), "own website")
        self.assertEqual(self.log().status_code, 302)

    def test_marks_are_checked(self):
        self.log()
        paper = Paper.objects.get()
        url = paper.get_absolute_url()
        self.assertContains(self.client.post(url, {"number": "1", "marks": 5, "out_of": 4}), "be more than")
        self.assertContains(self.client.post(url, {"number": "1", "marks": 2, "out_of": 4}), "Say why")
        self.client.post(url, {"number": "1", "marks": 3, "out_of": 4, "error": "misread", "topic": self.topic.pk})
        self.assertEqual(paper.score["percent"], 75)

    def test_trend_errors_and_weak_topics(self):
        for i, marks in enumerate((2, 6)):
            paper = Paper.objects.create(subject=self.subject, board="aqa", year=2022, name=f"P{i}",
                                         sat_on=timezone.localdate() - timedelta(days=9 - i))
            Question.objects.create(paper=paper, number="1", topic=self.topic, marks=marks, out_of=10, error="careless")
        page = self.client.get(reverse("papers"))
        self.assertEqual([p["percent"] for p in page.context["chart"]["points"]], [20, 60])
        self.assertEqual(page.context["errors"], [{"label": "Careless slip", "marks": 12}])
        self.assertEqual(page.context["weakest"][0]["paper"], 40)

    def test_private(self):
        self.log()
        pk = Paper.objects.get().pk
        self.client.force_login(self.ben)
        self.assertEqual(self.client.get(reverse("paper", args=[pk])).status_code, 404)

    def test_lost_mark_becomes_a_card_that_is_scheduled_and_reviewed(self):
        self.log()
        paper = Paper.objects.get()
        self.client.post(paper.get_absolute_url(), {
            "number": "3b", "marks": 1, "out_of": 3, "error": "knowledge", "topic": self.topic.pk,
            "note": "Ribosomes make proteins"})
        question = Question.objects.get()
        form_url = reverse("card_from_question", args=[question.pk])
        form = self.client.get(form_url).context["form"]
        self.assertEqual(form["back"].value(), "Ribosomes make proteins")
        self.client.post(form_url, {
            "subject": self.subject.pk, "topic": self.topic.pk, "kind": "flash",
            "front": "What do ribosomes do?", "back": "Make proteins"})
        card = Card.objects.get()
        self.assertEqual(card.question, question)
        self.assertContains(self.client.get(reverse("review")), "What do ribosomes do?")
        checked = self.client.post(reverse("review_check", args=[card.pk]), {"mode": "reveal"})
        self.assertContains(checked, "Make proteins")
        self.client.post(reverse("review_rate", args=[card.pk]), {"rating": 4, "reps": 0})
        card.refresh_from_db()
        self.assertEqual((card.reps, card.reviews.get().rating), (1, 4))
        self.assertGreater(card.due, timezone.now() + timedelta(days=1))
        self.assertContains(self.client.get(reverse("review")), "All done")

    def test_full_marks_and_other_peoples_questions_make_no_card(self):
        self.log()
        q = Question.objects.create(paper=Paper.objects.get(), number="1", marks=2, out_of=2)
        self.assertEqual(self.client.get(reverse("card_from_question", args=[q.pk])).status_code, 302)
        self.client.force_login(self.ben)
        self.ben.subjects.create(name="Art", level="gcse", board="aqa")
        self.assertEqual(self.client.get(reverse("card_from_question", args=[q.pk])).status_code, 404)


class SchedulingTests(AppTest):
    def card(self, **kw):
        return Card.objects.create(**{"owner": self.ann, "subject": self.subject, "front": "q", "back": "a", **kw})

    def test_better_ratings_wait_longer_and_labels_match_reality(self):
        now = timezone.now()
        due = []
        for rating in (1, 2, 3, 4):
            card = self.card()
            label = scheduling.previews(card, now)[rating - 1]["wait"]
            scheduling.review(card, rating, 0, now)
            card.refresh_from_db()
            due.append(card.due)
            self.assertEqual(label, scheduling._wait(card.due - now))
        self.assertEqual(due, sorted(due))

    def test_forgetting_brings_a_card_back_sooner(self):
        card, now = self.card(), timezone.now()
        for _ in range(4):
            scheduling.review(card, 3, card.reps, now)
            card.refresh_from_db()
            now = card.due
        self.assertGreater(card.due - card.reviews.first().reviewed_at, timedelta(days=30))
        scheduling.review(card, 1, card.reps, now)
        card.refresh_from_db()
        self.assertLess(card.due - now, timedelta(hours=1))

    def test_double_click_counts_once(self):
        card = self.card()
        url = reverse("review_rate", args=[card.pk])
        for _ in range(2):
            self.client.post(url, {"rating": 3, "reps": 0})
        self.assertEqual(card.reviews.count(), 1)
        self.assertEqual(self.client.post(url, {"rating": 9, "reps": 1}).status_code, 400)

    def test_new_card_limit_and_learn_ahead(self):
        self.ann.profile.new_cards_per_day = 1
        self.ann.profile.save()
        first, _ = self.card(), self.card()
        self.assertEqual(scheduling.build_queue(self.ann)["total"], 1)
        scheduling.review(first, 3, 0)
        queue = scheduling.build_queue(self.ann)
        self.assertEqual((queue["new"], queue["held_back"], queue["card"].pk), (0, 1, first.pk))

    def test_cards_are_private(self):
        card = self.card()
        self.client.force_login(self.ben)
        for name in ("card_edit", "card_history", "review_card"):
            self.assertEqual(self.client.get(reverse(name, args=[card.pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("review_rate", args=[card.pk]), {"rating": 3, "reps": 0}).status_code, 404)

    def test_history_and_search_pages(self):
        card = self.card(front="Unusual prompt")
        scheduling.review(card, 2, 0)
        self.assertContains(self.client.get(reverse("card_history", args=[card.pk])), "Hard")
        self.assertContains(self.client.get(reverse("cards") + "?q=unusual"), "Unusual prompt")
        self.assertNotContains(self.client.get(reverse("cards") + "?q=zzz"), "Unusual prompt")


class MemoriseTests(AppTest):
    def quote(self):
        return Card(owner=self.ann, subject=self.subject, kind="quote", front="Witches",
                    back="Fair is foul, and foul is fair", source="Act 1")

    def test_type_from_memory_ignores_case_and_punctuation_but_shows_differences(self):
        self.assertEqual(memorise.check_text("Fair is foul, and foul is fair", "fair is foul and foul is fair")["score"], 100)
        result = memorise.check_text("Fair is foul, and foul is fair", "fair is good and foul fair")
        self.assertIn({"state": "extra", "text": "good"}, result["parts"])
        self.assertIn({"state": "missing", "text": "foul,"}, result["parts"])
        self.assertLess(result["score"], 100)
        self.assertEqual(memorise.check_text("abc", "")["score"], 0)

    def test_blanks_shift_between_reviews_and_are_marked(self):
        card = self.quote()
        gaps = [p for p in memorise.blanks(card) if p["blank"]]
        self.assertTrue(gaps)
        right = {f"blank-{p['index']}": p["word"].upper() for p in gaps}
        self.assertEqual(memorise.check_blanks(card, right)["score"], 100)
        self.assertEqual(memorise.check_blanks(card, {})["score"], 0)
        card.reps = 1
        self.assertNotEqual(gaps, [p for p in memorise.blanks(card) if p["blank"]])

    def test_first_letters(self):
        self.assertEqual(memorise.first_letters("Fair is foul, don't go"), "F i f, d g")

    def test_numbers_check_value_and_unit_separately(self):
        card = Card(kind="stat", value="1200", unit="m/s²")
        self.assertEqual(memorise.check_stat(card, "1,200.0", "m/s^2")["score"], 100)
        self.assertEqual(memorise.check_stat(card, "1.2e3", "m/s")["score"], 50)
        self.assertEqual(memorise.check_stat(card, "12", "m/s2")["score"], 0)
        self.assertEqual(memorise.number("3×10⁸"), memorise.number("3e8"))
        self.assertFalse(memorise.check_stat(Card(value="5", unit="MW"), "5", "mW")["unit_ok"])
        for junk in ("", "nan", "Infinity", "abc"):
            self.assertIsNone(memorise.number(junk))

    def test_uses_the_same_queue(self):
        self.client.post(reverse("card_add"), {
            "subject": self.subject.pk, "kind": "quote", "front": "Witches", "back": "Fair is foul", "source": "Act 1"})
        card = Card.objects.get()
        for mode in ("blanks", "letters", "type"):
            self.assertEqual(self.client.get(reverse("review") + f"?mode={mode}").context["card"], card)
        page = self.client.post(reverse("review_check", args=[card.pk]), {"mode": "type", "answer": "Fair is foul"})
        self.assertEqual(page.context["result"]["suggested"], 3)
        self.client.post(reverse("review_rate", args=[card.pk]), {"rating": 3, "reps": 0})
        card.refresh_from_db()
        self.assertEqual(card.reps, 1)

    def test_stat_needs_a_number(self):
        page = self.client.post(reverse("card_add"), {
            "subject": self.subject.pk, "kind": "stat", "front": "g", "value": "9.8 N/kg", "unit": ""})
        self.assertContains(page, "Enter the number on its own")
