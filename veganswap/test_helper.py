import unittest

from data import SWAPS
import json
import re

from build_web import build
from data import DISHES
from helper import find_dish, find_food, format_swaps, lookup, protein_warning


class FindFoodTests(unittest.TestCase):
    def test_exact(self):
        self.assertEqual(find_food("milk"), "milk")

    def test_plural_and_phrase(self):
        self.assertEqual(find_food("eggs"), "egg")
        self.assertEqual(find_food("cow's milk"), "milk")

    def test_typo(self):
        self.assertEqual(find_food("mayonaise"), "mayonnaise")

    def test_aliases(self):
        self.assertEqual(find_food("mince"), "beef mince")
        self.assertEqual(find_food("chicken"), "chicken breast")
        self.assertEqual(find_food("ice-cream"), "ice cream")
        self.assertEqual(find_food("gummies"), "gelatine sweets")

    def test_unknown_and_empty(self):
        self.assertIsNone(find_food("pizza"))
        self.assertIsNone(find_food("   "))


class WarningTests(unittest.TestCase):
    def test_warns_on_low_protein(self):
        self.assertIsNotNone(protein_warning(25, {"protein": 1}))

    def test_no_warning_when_close(self):
        self.assertIsNone(protein_warning(3.4, {"protein": 3.3}))

    def test_no_warning_for_zero_protein_original(self):
        self.assertIsNone(protein_warning(0, {"protein": 0}))


class DataTests(unittest.TestCase):
    def test_every_entry_is_complete(self):
        for food, entry in SWAPS.items():
            self.assertTrue(entry["swaps"], food)
            for swap in entry["swaps"]:
                self.assertTrue(swap["name"] and swap["tip"], food)

    def test_output_mentions_swap(self):
        self.assertIn("soya milk", format_swaps("milk"))


class UnknownProteinTests(unittest.TestCase):
    def test_none_never_crashes_or_prints_none(self):
        for food in SWAPS:
            out = format_swaps(food)
            self.assertNotIn("None", out, food)

    def test_no_warning_when_a_figure_is_unknown(self):
        self.assertIsNone(protein_warning(None, {"protein": 1}))
        self.assertIsNone(protein_warning(25, {"protein": None}))


class DishTests(unittest.TestCase):
    def test_every_dish_food_exists(self):
        for dish, entry in DISHES.items():
            for food in entry["foods"]:
                self.assertIn(food, SWAPS, f"{dish} -> {food}")

    def test_dish_matching(self):
        self.assertEqual(find_dish("lasagne"), "lasagne")
        self.assertEqual(find_dish("spag bol"), "spaghetti bolognese")
        self.assertEqual(find_dish("mac and cheese"), "macaroni cheese")
        self.assertIsNone(find_dish("milk"))

    def test_lookup_dish_and_food(self):
        self.assertIn("beef mince", lookup("lasagne"))
        self.assertIn("soya milk", lookup("milk"))
        self.assertIsNone(lookup("moon rocks"))


class SmallPortionTests(unittest.TestCase):
    def test_small_portion_not_shown_as_per_100g(self):
        out = format_swaps("egg")
        self.assertIn("small amounts", out)
        self.assertNotIn("flax 'egg' (baking only) (~18g", out)


class WebBuildTests(unittest.TestCase):
    def test_page_embeds_all_data(self):
        html = build().read_text(encoding="utf-8")
        self.assertNotIn("__SWAPS__", html)
        self.assertNotIn("__NOTES__", html)
        embedded = re.search(r"const SWAPS = (\{.*?\});\nconst NOTES", html, re.S)
        self.assertEqual(json.loads(embedded.group(1)), SWAPS)


if __name__ == "__main__":
    unittest.main()
