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

## Honesty notes

- Protein figures are rough per-100g values written from general knowledge, NOT
  checked against a primary source yet. They vary by brand. Before sharing
  widely, verify them (packet labels, or the UK Composition of Foods tables).
- This is not medical advice. See `NUTRITION_NOTES` in `data.py` (B12, calcium, iron).
