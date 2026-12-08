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
- Veggie sausages and soya burgers 16-17: retailer and UK table entries for grilled products
- Rehydrated soya mince ~16: Wikipedia and a nutrition site (an estimate, not a label)

**Still unverified** (older rough estimates, no source found): vegan cheese ~1,
butter ~1, vegan mayonnaise ~0.5, mayonnaise ~1, soya yoghurt ~4, yoghurt ~5,
oat/soya cream ~1, coconut cream ~1, chickpea mash ~8, honey/maple 0.

Before sharing widely, check these against packet labels or the UK Composition of
Foods tables (McCance and Widdowson). This is not medical advice. See
`NUTRITION_NOTES` in `data.py` (B12, calcium, iron).
