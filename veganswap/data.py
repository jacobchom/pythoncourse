"""Swap data. Protein figures are rough grams per 100 g (or 100 ml) as sold,
from typical labels. They vary by brand, so always check the packet."""

SWAPS = {
    "beef mince": {
        "protein": 20, "aliases": ["mince", "ground beef", "beef", "minced beef"],
        "swaps": [
            {"name": "red lentils or brown lentils (cooked)", "protein": 9,
             "tip": "Cheap. Works in bolognese, chilli and shepherd's pie."},
            {"name": "soya mince (rehydrated)", "protein": 17,
             "tip": "Closest texture to mince. Season well, it is bland alone."},
        ],
    },
    "chicken breast": {
        "protein": 22, "aliases": ["chicken", "chicken fillet"],
        "swaps": [
            {"name": "firm tofu (press it first)", "protein": 12,
             "tip": "Press for 20 minutes, then bake or pan-fry for a crisp edge."},
            {"name": "tempeh", "protein": 19,
             "tip": "Nutty and firm. Steam for 10 minutes first to remove bitterness."},
        ],
    },
    "milk": {
        "protein": 3.4, "aliases": ["cows milk", "semi skimmed milk", "whole milk"],
        "swaps": [
            {"name": "soya milk (unsweetened, fortified)", "protein": 3.3,
             "tip": "Nearest to cow's milk for protein. Choose one with added calcium."},
            {"name": "oat milk (fortified)", "protein": 1,
             "tip": "Creamy in coffee, but much lower in protein."},
        ],
    },
    "egg": {
        "protein": 13, "aliases": ["boiled egg"],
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
    "bacon": {
        "protein": 13, "aliases": ["rashers"],
        "swaps": [
            {"name": "smoked tofu, sliced thin and fried", "protein": 15,
             "tip": "Fry in a little oil with smoked paprika and soy sauce until crisp."},
            {"name": "tempeh strips", "protein": 19,
             "tip": "Marinate in soy sauce, maple syrup and smoked paprika, then fry."},
        ],
    },
    "sausages": {
        "protein": 13, "aliases": ["sausage", "bangers"],
        "swaps": [
            {"name": "veggie sausages", "protein": 14,
             "tip": "Protein varies a lot by brand (roughly 10 to 18g). Check the label."},
        ],
    },
    "beef burger": {
        "protein": 18, "aliases": ["burger", "burgers", "hamburger"],
        "swaps": [
            {"name": "soya or pea protein burger", "protein": 16,
             "tip": "Closest for protein and texture. Cook from frozen on a hot pan."},
            {"name": "bean burger", "protein": 8,
             "tip": "Cheap and easy to make at home, but lower in protein. Add a side of tofu or lentils."},
        ],
    },
    "tuna": {
        "protein": 25, "aliases": ["tuna mayo", "fish"],
        "swaps": [
            {"name": "mashed chickpeas with vegan mayo", "protein": 8,
             "tip": "Add chopped nori or capers for a sea taste. Good in sandwiches."},
        ],
    },
    "cream": {
        "protein": 2, "aliases": ["double cream", "single cream"],
        "swaps": [
            {"name": "oat or soya cream", "protein": 1,
             "tip": "Works in sauces and soups. Check it says 'for cooking' if you heat it."},
            {"name": "coconut cream", "protein": 1,
             "tip": "Rich and thick. Whips when chilled. Expect a mild coconut taste."},
        ],
    },
    "ice cream": {
        "protein": 3.5, "aliases": ["icecream"],
        "swaps": [
            {"name": "soya or oat ice cream", "protein": 2.5,
             "tip": "Widely sold. Taste varies, so try a few brands."},
            {"name": "frozen banana blended ('nice cream')", "protein": 1,
             "tip": "Freeze ripe banana chunks and blend. Two ingredients, very cheap."},
        ],
    },
    "milk chocolate": {
        "protein": 7, "aliases": ["chocolate"],
        "swaps": [
            {"name": "dark chocolate (check the label)", "protein": 7,
             "tip": "Many dark chocolates are vegan, but some contain milk. Look for 'may contain milk' versus milk listed as an ingredient."},
            {"name": "oat-milk chocolate", "protein": 6,
             "tip": "Closest to milk chocolate in taste and texture."},
        ],
    },
    "gelatine sweets": {
        "protein": 0, "aliases": ["gummy sweets", "haribo", "jelly sweets", "gummies", "marshmallows"],
        "swaps": [
            {"name": "sweets set with pectin or agar", "protein": 0,
             "tip": "Check for gelatine. Also watch for carmine or 'E120' (a red dye made from insects)."},
        ],
    },
    "egg pasta": {
        "protein": 12, "aliases": ["fresh pasta", "pasta", "noodles"],
        "swaps": [
            {"name": "dried pasta (usually egg-free)", "protein": 12,
             "tip": "Most dried pasta is just wheat and water. Fresh and filled pasta often contains egg, so check."},
        ],
    },
    "parmesan": {
        "protein": 35, "aliases": ["parmigiano", "grated cheese"],
        "swaps": [
            {"name": "nutritional yeast mixed with ground cashews or almonds", "protein": 25, "small_portion": True,
             "tip": "Blitz 3 tbsp yeast, 1/2 cup nuts, a pinch of salt. Sprinkle like parmesan."},
            {"name": "vegan hard cheese", "protein": 1,
             "tip": "Mostly starch and oil. Also note that real parmesan is usually made with animal rennet."},
        ],
    },
    "worcestershire sauce": {
        "protein": 0, "aliases": ["worcester sauce", "caesar dressing"],
        "swaps": [
            {"name": "vegan Worcestershire sauce", "protein": 0,
             "tip": "The usual kind contains anchovies. Vegan versions are in most big supermarkets."},
        ],
    },
    "greek yoghurt": {
        "protein": 9, "aliases": ["greek yogurt", "skyr"],
        "swaps": [
            {"name": "high-protein soya yoghurt", "protein": 6,
             "tip": "Brands vary a lot. Look for 'high protein' and added calcium on the label."},
        ],
    },
    "ham": {
        "protein": 20, "aliases": ["deli meat", "sandwich meat", "turkey slices"],
        "swaps": [
            {"name": "plant-based deli slices", "protein": 12,
             "tip": "Protein varies by brand. They can be salty, so check the label."},
            {"name": "hummus and sliced cucumber or tomato", "protein": 8,
             "tip": "Cheaper and just as quick in a sandwich."},
        ],
    },
    "prawns": {
        "protein": 24, "aliases": ["shrimp"],
        "swaps": [
            {"name": "marinated king oyster mushroom, sliced", "protein": 3,
             "tip": "Score the stems and fry in garlic and chilli. Texture is close, protein is not."},
        ],
    },
    "scrambled eggs": {
        "protein": 10, "aliases": ["omelette", "omelet", "fried egg"],
        "swaps": [
            {"name": "scrambled tofu", "protein": 10,
             "tip": "Crumble firm tofu into the pan with turmeric and a splash of plant milk."},
            {"name": "chickpea flour omelette", "protein": 20, "small_portion": True,
             "tip": "Mix chickpea flour and water into a batter, then fry like a pancake. Protein depends on how much flour you use."},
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
