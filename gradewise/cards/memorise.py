"""The memorise modes: what to show, and how an attempt is checked."""
import re
from decimal import Decimal, InvalidOperation
from difflib import SequenceMatcher

from .models import Card

MODES = {
    "reveal": "Just show me",
    "blanks": "Fill the blanks",
    "letters": "First letters",
    "type": "From memory",
}


def modes_for(card):
    if card.kind == Card.FLASH:
        return ["reveal"]
    if card.kind == Card.STAT:
        return ["type", "reveal"]
    return ["blanks", "letters", "type", "reveal"]


def _plain(word):
    word = word.replace("\u2019", "'").replace("\u2018", "'")
    return re.sub(r"[^\w%'-]", "", word).strip("'-").casefold()


def blanks(card):
    """Split the answer into words with about one in three hidden. Which ones shifts each
    review, so nobody learns only the gaps. The same card and count always give the same gaps,
    which lets the server check them without storing anything."""
    words = card.back.split()
    usable = [i for i, w in enumerate(words) if len(_plain(w)) > 3] or [i for i, w in enumerate(words) if _plain(w)]
    hidden = set(usable[card.reps % 3::3]) or set(usable[:1])
    return [{"word": w, "index": i, "blank": i in hidden, "size": max(4, len(w))} for i, w in enumerate(words)]


def first_letters(text):
    return re.sub(r"(\w)[\w'\u2019]*", r"\1", text)


def check_blanks(card, given):
    parts, right, total = [], 0, 0
    for part in blanks(card):
        if part["blank"]:
            total += 1
            typed = given.get(f"blank-{part['index']}", "").strip()
            ok = _plain(typed) == _plain(part["word"])
            right += ok
            if ok:
                parts.append({"state": "same", "text": part["word"]})
            else:
                if typed:
                    parts.append({"state": "extra", "text": typed})
                parts.append({"state": "missing", "text": part["word"]})
        else:
            parts.append({"state": "given", "text": part["word"]})
    return {"parts": parts, "score": round(100 * right / total) if total else 0}


def check_text(expected, given):
    want, got = expected.split(), given.split()
    matcher = SequenceMatcher(None, [_plain(w) for w in want], [_plain(w) for w in got], autojunk=False)
    parts, same = [], 0
    for tag, a1, a2, b1, b2 in matcher.get_opcodes():
        if tag == "equal":
            same += a2 - a1
            parts.append({"state": "same", "text": " ".join(want[a1:a2])})
            continue
        if b2 > b1:
            parts.append({"state": "extra", "text": " ".join(got[b1:b2])})
        if a2 > a1:
            parts.append({"state": "missing", "text": " ".join(want[a1:a2])})
    longest = max(len(want), len(got))
    return {"parts": parts, "score": round(100 * same / longest) if longest else 0}


def number(text):
    """Read 9.8, 1,200, 3x10^8, 3×10⁸ or 3e8. None if it isn't a number."""
    text = text.translate(str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁻−", "0123456789--")).replace(",", "").replace(" ", "")
    text = re.sub(r"[x×*]10\^?", "e", text, flags=re.I)
    try:
        value = Decimal(text)
    except InvalidOperation:
        return None
    return value if value.is_finite() else None


def _unit(text):
    # Case is kept: mW and MW are different units.
    text = text.strip().translate(str.maketrans("²³⁻¹", "23-1")).replace("^", "").replace(" ", "")
    return {"percent": "%", "percentage": "%"}.get(text.lower(), text)


def check_stat(card, value, unit):
    value_ok = number(value) is not None and number(value) == number(card.value)
    unit_ok = _unit(unit) == _unit(card.unit)
    return {
        "stat": True, "value_ok": value_ok, "unit_ok": unit_ok, "given": f"{value} {unit}".strip() or "nothing",
        "score": 100 if value_ok and unit_ok else 50 if value_ok else 0,
    }


def check(card, mode, data):
    """Returns the result with a suggested rating, or None when there is nothing to check."""
    if mode == "reveal":
        return None
    if card.kind == Card.STAT:
        result = check_stat(card, data.get("value", ""), data.get("unit", ""))
    elif mode == "blanks":
        result = check_blanks(card, data)
    else:
        result = check_text(card.back, data.get("answer", ""))
    result["suggested"] = 3 if result["score"] >= 95 else 2 if result["score"] >= 70 else 1
    return result
