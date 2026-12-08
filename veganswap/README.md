# Vegan swap helper

Type a food you already eat, get plant-based swaps with practical tips and an
honest protein comparison. It warns when a swap has far less protein than the
original, and flags swaps (like flax or nutritional yeast) that are only used in
small amounts.

## Use it

**Web page (no Python needed):** open `web/index.html` in any browser. It is one
self-contained file, so you can also host it on any static site host.

**Terminal:**
```bash
python3 helper.py
```

## Develop it

All swap data lives in `data.py`. After editing it, rebuild the page and test:
```bash
python3 build_web.py
python3 -m unittest
```

## Where the numbers come from

Protein is per 100 g (or 100 ml) **as eaten**: cooked meat and lentils, tofu and
tempeh as sold, rehydrated soya mince. A blank figure means sources disagreed a
lot or I found none, so the app says "check the label" instead of guessing.

Checked against sources (searched 2026-12-08, via secondary sites, not the
primary databases):
- Beef mince cooked ~25, tuna ~25, boiled egg 14: UK Nutrition Society protein table
- Chicken breast cooked ~31, tofu 15-18, tempeh ~20, lentils cooked ~9: USDA FoodData
  Central figures as quoted by nutrition sites
- Soya milk 3.3-3.5, oat milk 0.7-1.1 per 100 ml: British Heart Foundation, Which?
- Cheddar ~25, parmesan ~35, ice cream ~4: general UK/US tables
- Cow's milk 3.4: from memory, not re-checked this session (standard UK figure is about 3.4-3.6)
- Veggie sausages and soya burgers 16-17: retailer and UK table entries for grilled products
- Butter ~1, mayonnaise ~1, double cream 1.5, boiled chickpeas ~8.5, plain yoghurt ~4,
  coconut cream ~4, maple syrup 0: UK composition tables via patient.info and similar
- Vegan cheese: coconut-oil/starch blocks 0.2-0.5g (retailer labels); some add lentil protein and reach ~9g
- Rehydrated soya mince ~16: Wikipedia and a nutrition site (an estimate, not a label)

**Still unverified:** nothing is knowingly left as a guess. Where sources disagreed or
none was found (honey, vegan mayo, soya yoghurt, oat cream, plant spreads, bacon, ham,
prawns, chocolate and others) the app shows "check the label" rather than a number.

Before sharing widely, check these against packet labels or the UK Composition of
Foods tables (McCance and Widdowson). This is not medical advice. See
`NUTRITION_NOTES` in `data.py` (B12, calcium, iron).
