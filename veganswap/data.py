"""Swap data. Protein figures are rough grams per 100 g (or 100 ml) as sold,
from typical labels. They vary by brand, so always check the packet."""

SWAPS = {
    "beef mince": {
        "protein": 20,
        "swaps": [
            {"name": "red lentils or brown lentils (cooked)", "protein": 9,
             "tip": "Cheap. Works in bolognese, chilli and shepherd's pie."},
            {"name": "soya mince (rehydrated)", "protein": 17,
             "tip": "Closest texture to mince. Season well, it is bland alone."},
        ],
    },
    "chicken breast": {
        "protein": 22,
        "swaps": [
            {"name": "firm tofu (press it first)", "protein": 12,
             "tip": "Press for 20 minutes, then bake or pan-fry for a crisp edge."},
            {"name": "tempeh", "protein": 19,
             "tip": "Nutty and firm. Steam for 10 minutes first to remove bitterness."},
        ],
    },
    "milk": {
        "protein": 3.4,
        "swaps": [
            {"name": "soya milk (unsweetened, fortified)", "protein": 3.3,
             "tip": "Nearest to cow's milk for protein. Choose one with added calcium."},
            {"name": "oat milk (fortified)", "protein": 1,
             "tip": "Creamy in coffee, but much lower in protein."},
        ],
    },
    "egg": {
        "protein": 13,
        "swaps": [
            {"name": "scrambled tofu", "protein": 10,
             "tip": "Add turmeric for colour and black salt (kala namak) for an eggy taste."},
            {"name": "ground flax 'egg' (baking only)", "protein": 18, "small_portion": True,
             "tip": "1 tbsp ground flax + 3 tbsp water per egg. Binds, does not scramble."},
        ],
    },
    "cheese": {
        "protein": 25,
        "swaps": [
            {"name": "nutritional yeast (sprinkled)", "protein": 50, "small_portion": True,
             "tip": "Cheesy flavour, eaten in small amounts. Good on pasta and popcorn."},
            {"name": "shop-bought vegan cheese", "protein": 1,
             "tip": "Usually mostly starch and oil, so little protein. Treat as a flavour, not a protein source."},
        ],
    },
    "butter": {
        "protein": 1,
        "swaps": [
            {"name": "plant-based spread", "protein": 0,
             "tip": "Check the label is dairy-free. Fine for toast and baking."},
            {"name": "olive or rapeseed oil", "protein": 0,
             "tip": "For frying and roasting. Use about 3/4 of the butter amount."},
        ],
    },
    "yoghurt": {
        "protein": 5,
        "swaps": [
            {"name": "soya yoghurt (unsweetened)", "protein": 4,
             "tip": "Closest for protein. Choose a calcium-fortified one."},
        ],
    },
    "honey": {
        "protein": 0,
        "swaps": [
            {"name": "maple syrup", "protein": 0,
             "tip": "Similar sweetness. Use slightly less."},
        ],
    },
    "mayonnaise": {
        "protein": 1,
        "swaps": [
            {"name": "vegan mayonnaise", "protein": 0.5,
             "tip": "Widely sold now. Same use, very similar taste."},
        ],
    },
}

# Things a vegan diet does not give you automatically.
NUTRITION_NOTES = [
    "Vitamin B12: no reliable plant source. Use fortified foods or a supplement.",
    "Calcium: pick fortified plant milks or yoghurts.",
    "Iron: lentils, beans and tofu help. Vitamin C (fruit, peppers) improves absorption.",
    "If you are under 18 or have a health condition, talk to a doctor or dietitian first.",
]
