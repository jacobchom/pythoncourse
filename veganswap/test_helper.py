import unittest

from data import SWAPS
from helper import find_food, format_swaps, protein_warning


class FindFoodTests(unittest.TestCase):
    def test_exact(self):
        self.assertEqual(find_food("milk"), "milk")

    def test_plural_and_phrase(self):
        self.assertEqual(find_food("eggs"), "egg")
        self.assertEqual(find_food("cow's milk"), "milk")

    def test_typo(self):
        self.assertEqual(find_food("mayonaise"), "mayonnaise")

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


class SmallPortionTests(unittest.TestCase):
    def test_small_portion_not_shown_as_per_100g(self):
        out = format_swaps("egg")
        self.assertIn("small amounts", out)
        self.assertNotIn("flax 'egg' (baking only) (~18g", out)


if __name__ == "__main__":
    unittest.main()
