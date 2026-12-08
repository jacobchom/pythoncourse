"""Vegan swap helper: type a food you eat, get plant-based swaps."""
import difflib

from data import NUTRITION_NOTES, SWAPS


def find_food(query):
    """Return the best matching food key, or None."""
    query = query.strip().lower().replace("-", " ")
    if not query:
        return None
    if query in SWAPS:
        return query
    names = {}
    for key, entry in SWAPS.items():
        names[key] = key
        for alias in entry.get("aliases", []):
            names[alias] = key
    if query in names:
        return names[query]
    # whole-word match first ("cow's milk" -> milk), longest name wins
    words = set(query.replace("'s", "").split())
    best = None
    for name, key in names.items():
        parts = set(name.split())
        if (name in query or parts <= words) and (best is None or len(name) > len(best[0])):
            best = (name, key)
    if best:
        return best[1]
    # plurals ("eggs" -> egg)
    for name, key in names.items():
        if query.rstrip("s") == name.rstrip("s"):
            return key
    close = difflib.get_close_matches(query, list(names), n=1, cutoff=0.75)
    return names[close[0]] if close else None


def describe(protein):
    if protein is None:
        return "protein varies by brand, check the label"
    return f"~{protein}g protein/100g"


def protein_warning(original, swap):
    """Warn if a swap has a lot less protein than the original."""
    if original is None or swap["protein"] is None:
        return None  # no reliable figure on one side, so no comparison
    if original >= 3 and swap["protein"] < original * 0.5:
        return (f"Note: about {swap['protein']}g protein per 100g "
                f"vs {original}g. Eat protein elsewhere in the meal.")
    return None


def format_swaps(food):
    entry = SWAPS[food]
    lines = [f"Instead of {food} ({describe(entry['protein'])}):"]
    for swap in entry["swaps"]:
        if swap.get("small_portion"):
            lines.append(f"  - {swap['name']} (used in small amounts, adds little protein)")
        else:
            lines.append(f"  - {swap['name']} ({describe(swap['protein'])})")
        lines.append(f"      {swap['tip']}")
        warning = None if swap.get("small_portion") else protein_warning(entry["protein"], swap)
        if warning:
            lines.append(f"      {warning}")
    return "\n".join(lines)


def main():
    print("Vegan swap helper. Type a food (or 'list', 'notes', 'quit').")
    print("Figures are rough. Check packet labels.\n")
    while True:
        try:
            text = input("Food: ").strip().lower()
        except EOFError:
            break
        if text in ("quit", "q", "exit"):
            break
        if text == "list":
            print(", ".join(sorted(SWAPS)))
        elif text == "notes":
            print("\n".join(f"- {n}" for n in NUTRITION_NOTES))
        else:
            food = find_food(text)
            print(format_swaps(food) if food else
                  "Not in my list yet. Type 'list' to see what I know.")
        print()


if __name__ == "__main__":
    main()
