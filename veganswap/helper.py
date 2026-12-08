"""Vegan swap helper: type a food you eat, get plant-based swaps."""
import difflib

from data import NUTRITION_NOTES, SWAPS


def find_food(query):
    """Return the best matching food key, or None."""
    query = query.strip().lower()
    if not query:
        return None
    if query in SWAPS:
        return query
    for key in SWAPS:  # "eggs" -> "egg", "cow's milk" -> "milk"
        if key in query or query in key:
            return key
    close = difflib.get_close_matches(query, SWAPS, n=1, cutoff=0.7)
    return close[0] if close else None


def protein_warning(original, swap):
    """Warn if a swap has a lot less protein than the original."""
    if original and swap["protein"] < original * 0.5:
        return (f"Note: about {swap['protein']}g protein per 100g "
                f"vs {original}g. Eat protein elsewhere in the meal.")
    return None


def format_swaps(food):
    entry = SWAPS[food]
    lines = [f"Instead of {food} (~{entry['protein']}g protein/100g):"]
    for swap in entry["swaps"]:
        if swap.get("small_portion"):
            lines.append(f"  - {swap['name']} (used in small amounts, adds little protein)")
        else:
            lines.append(f"  - {swap['name']} (~{swap['protein']}g protein/100g)")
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
