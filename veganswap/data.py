"""Swap data. Protein is grams per 100 g (or 100 ml) AS EATEN: meat and
legumes are cooked, tofu and tempeh as sold, rehydrated soya mince.
Comparing raw to cooked is misleading because cooking changes water content.

None means "varies a lot by brand or source, check the label".

Sources checked (see README): UK Nutrition Society protein table (beef mince,
tuna, egg), USDA FoodData Central via secondary sites (tofu, tempeh, lentils,
chicken), British Heart Foundation / Which? (plant milks), retailer labels
(nutritional yeast, Linda McCartney sausages). Items with no source found keep
the older rough estimate and are listed in README under "Still unverified".
"""

SWAPS = {
    "beef mince": {
        "protein": 25, "aliases": ["mince", "ground beef", "beef", "minced beef"],
        "swaps": [
            {"name": "red lentils or brown lentils (cooked)", "protein": 9,
             "tip": "Cheap. Works in bolognese, chilli and shepherd's pie."},
            {"name": "soya mince (rehydrated)", "protein": 16,
             "tip": "Closest texture to mince. Season well, it is bland alone."},
        ],
    },
    "chicken breast": {
        "protein": 31, "aliases": ["chicken", "chicken fillet"],
        "swaps": [
            {"name": "firm tofu (press it first)", "protein": 15,
             "tip": "Press for 20 minutes, then bake or pan-fry for a crisp edge."},
            {"name": "tempeh", "protein": 20,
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
        "protein": 14, "aliases": ["boiled egg", "scrambled eggs", "omelette", "omelet", "fried egg"],
        "swaps": [
            {"name": "scrambled tofu", "protein": 14,
             "tip": "Add turmeric for colour and black salt (kala namak) for an eggy taste."},
            {"name": "ground flax 'egg' (baking only)", "protein": None, "small_portion": True,
             "tip": "1 tbsp ground flax + 3 tbsp water per egg. Binds, does not scramble."},
        ],
    },
    "cheese": {
        "protein": 25, "aliases": ["cheddar", "mozzarella", "cheese slices"],
        "swaps": [
            {"name": "nutritional yeast (sprinkled)", "protein": None, "small_portion": True,
             "tip": "Cheesy flavour, eaten in small amounts. Good on pasta and popcorn."},
            {"name": "shop-bought vegan cheese", "protein": 0.5,
             "tip": "Most coconut-oil and starch blocks have under 1g protein. A few add lentil or pea protein and have much more, so check the label."},
        ],
    },
    "butter": {
        "protein": 1, "aliases": ["margarine"],
        "swaps": [
            {"name": "plant-based spread", "protein": None,
             "tip": "Check the label is dairy-free. Fine for toast and baking."},
            {"name": "olive or rapeseed oil", "protein": 0,
             "tip": "For frying and roasting. Use about 3/4 of the butter amount."},
        ],
    },
    "yoghurt": {
        "protein": 4,
        "swaps": [
            {"name": "soya yoghurt (unsweetened)", "protein": None,
             "tip": "Plant yoghurts range from about 0.5 to 6g protein per 100g, so check the label. Soya is usually highest. Choose a calcium-fortified one."},
        ],
    },
    "honey": {
        "protein": None,
        "swaps": [
            {"name": "maple syrup", "protein": 0,
             "tip": "Similar sweetness. Use slightly less."},
        ],
    },
    "mayonnaise": {
        "protein": 1,
        "swaps": [
            {"name": "vegan mayonnaise", "protein": None,
             "tip": "Widely sold now. Same use, very similar taste."},
        ],
    },
    "bacon": {
        "protein": None, "aliases": ["rashers"],
        "swaps": [
            {"name": "smoked tofu, sliced thin and fried", "protein": None,
             "tip": "Fry in a little oil with smoked paprika and soy sauce until crisp."},
            {"name": "tempeh strips", "protein": 20,
             "tip": "Marinate in soy sauce, maple syrup and smoked paprika, then fry."},
        ],
    },
    "sausages": {
        "protein": None, "aliases": ["sausage", "bangers"],
        "swaps": [
            {"name": "veggie sausages", "protein": 16,
             "tip": "Protein varies a lot by brand (roughly 10 to 18g). Check the label."},
        ],
    },
    "beef burger": {
        "protein": None, "aliases": ["burger", "burgers", "hamburger"],
        "swaps": [
            {"name": "soya or pea protein burger", "protein": 17,
             "tip": "Closest for protein and texture. Cook from frozen on a hot pan."},
            {"name": "bean burger", "protein": None,
             "tip": "Cheap and easy to make at home, but lower in protein. Add a side of tofu or lentils."},
        ],
    },
    "tuna": {
        "protein": 25, "aliases": ["tuna mayo", "fish"],
        "swaps": [
            {"name": "mashed chickpeas with vegan mayo", "protein": 8.5,
             "tip": "Add chopped nori or capers for a sea taste. Good in sandwiches."},
        ],
    },
    "cream": {
        "protein": 1.5, "aliases": ["double cream", "single cream"],
        "swaps": [
            {"name": "oat or soya cream", "protein": None,
             "tip": "Works in sauces and soups. Check it says 'for cooking' if you heat it."},
            {"name": "coconut cream", "protein": 4,
             "tip": "Rich and thick. Whips when chilled. Expect a mild coconut taste."},
        ],
    },
    "ice cream": {
        "protein": 4, "aliases": ["icecream"],
        "swaps": [
            {"name": "soya or oat ice cream", "protein": None,
             "tip": "Widely sold. Taste varies, so try a few brands."},
            {"name": "frozen banana blended ('nice cream')", "protein": None,
             "tip": "Freeze ripe banana chunks and blend. Two ingredients, very cheap."},
        ],
    },
    "milk chocolate": {
        "protein": None, "aliases": ["chocolate"],
        "swaps": [
            {"name": "dark chocolate (check the label)", "protein": None,
             "tip": "Many dark chocolates are vegan, but some contain milk. Look for 'may contain milk' versus milk listed as an ingredient."},
            {"name": "oat-milk chocolate", "protein": None,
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
        "protein": None, "aliases": ["fresh pasta", "pasta", "noodles"],
        "swaps": [
            {"name": "dried pasta (usually egg-free)", "protein": None,
             "tip": "Most dried pasta is just wheat and water. Fresh and filled pasta often contains egg, so check."},
        ],
    },
    "parmesan": {
        "protein": 35, "aliases": ["parmigiano", "grated cheese"],
        "swaps": [
            {"name": "nutritional yeast mixed with ground cashews or almonds", "protein": None, "small_portion": True,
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
        "protein": None, "aliases": ["greek yogurt", "skyr"],
        "swaps": [
            {"name": "high-protein soya yoghurt", "protein": None,
             "tip": "Brands vary a lot. Look for 'high protein' and added calcium on the label."},
        ],
    },
    "ham": {
        "protein": None, "aliases": ["deli meat", "sandwich meat", "turkey slices"],
        "swaps": [
            {"name": "plant-based deli slices", "protein": None,
             "tip": "Protein varies by brand. They can be salty, so check the label."},
            {"name": "hummus and sliced cucumber or tomato", "protein": None,
             "tip": "Cheaper and just as quick in a sandwich."},
        ],
    },
    "prawns": {
        "protein": None, "aliases": ["shrimp"],
        "swaps": [
            {"name": "marinated king oyster mushroom, sliced", "protein": None,
             "tip": "Score the stems and fry in garlic and chilli. Texture is close, protein is not."},
        ],
    },
    "salmon": {
        "protein": None, "aliases": ["fish fillet", "white fish", "cod", "fish and chips"],
        "swaps": [
            {"name": "marinated tofu or tempeh with lemon and nori", "protein": None,
             "tip": "Nori (seaweed) gives a sea taste. Bake or pan-fry."},
            {"name": "algae-based omega-3 supplement", "protein": None,
             "tip": "Oily fish is a main source of long-chain omega-3 (DHA and EPA). Algae oil supplies the same fats without fish. Not a food swap, but worth knowing."},
        ],
    },
    "steak": {
        "protein": None, "aliases": ["lamb", "pork", "pork chops", "red meat", "roast beef"],
        "swaps": [
            {"name": "mushroom steaks (large portobello)", "protein": None,
             "tip": "Sear hard, with garlic and soy sauce. Good texture, but low in protein, so add beans or tofu."},
            {"name": "seitan (wheat protein)", "protein": None,
             "tip": "Chewy and meaty, and high in protein, but not suitable for coeliac disease or gluten intolerance."},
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


# Dishes break down into the foods above. Each swap list comes from SWAPS.
DISHES = {
    "lasagne": {"aliases": ["lasagna"], "foods": ["beef mince", "cheese", "milk", "butter"]},
    "spaghetti bolognese": {"aliases": ["bolognese", "spag bol", "ragu"], "foods": ["beef mince", "parmesan"]},
    "cottage pie": {"aliases": ["shepherds pie", "shepherd's pie"], "foods": ["beef mince", "butter", "milk"]},
    "chilli con carne": {"aliases": ["chilli", "chili"], "foods": ["beef mince", "cheese", "yoghurt"]},
    "pizza": {"aliases": ["cheese pizza", "pepperoni pizza"], "foods": ["cheese", "ham"]},
    "carbonara": {"aliases": ["spaghetti carbonara"], "foods": ["bacon", "egg", "parmesan", "cream"]},
    "caesar salad": {"aliases": ["chicken caesar", "caesar"],
                     "foods": ["chicken breast", "parmesan", "worcestershire sauce", "egg"]},
    "macaroni cheese": {"aliases": ["mac and cheese", "mac n cheese"], "foods": ["cheese", "milk", "butter"]},
    "full english": {"aliases": ["fry up", "english breakfast", "full english breakfast"],
                     "foods": ["bacon", "sausages", "egg"]},
    "fish and chips": {"aliases": ["fish finger", "fish fingers"], "foods": ["salmon"]},
    "chicken curry": {"aliases": ["curry", "butter chicken", "chicken tikka masala"],
                      "foods": ["chicken breast", "yoghurt", "cream", "butter"]},
    "burger and chips": {"aliases": ["cheeseburger", "burger meal"], "foods": ["beef burger", "cheese", "mayonnaise"]},
    "tuna sandwich": {"aliases": ["tuna melt", "tuna pasta bake"], "foods": ["tuna", "mayonnaise", "butter"]},
    "ham and cheese sandwich": {"aliases": ["ham sandwich", "cheese sandwich", "toastie", "sandwich"],
                                "foods": ["ham", "cheese", "butter", "mayonnaise"]},
    "pancakes": {"aliases": ["pancake", "waffles", "crepes"], "foods": ["egg", "milk", "butter", "honey"]},
    "cake": {"aliases": ["sponge cake", "cupcakes", "brownies", "muffins", "baking"],
             "foods": ["egg", "milk", "butter"]},
}
