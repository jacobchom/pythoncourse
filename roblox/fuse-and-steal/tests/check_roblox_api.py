"""Check the game's Roblox API names against Roblox's own type definitions.

Catches typos the simulator can't: a misspelled property, a class that doesn't exist,
a wrong Enum value, an unknown service. Any of those would only error inside Studio.

Uses globalTypes.d.luau from the luau-lsp project:
    https://raw.githubusercontent.com/JohnnyMorganz/luau-lsp/main/scripts/globalTypes.d.luau

Run from roblox/fuse-and-steal:
    python3 tests/check_roblox_api.py path/to/globalTypes.d.luau
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def parse_definitions(text: str):
    """Return {type_name: (parent, set_of_members)} from the declaration file."""
    types = {}
    current = None
    for line in text.splitlines():
        m = re.match(r"declare (?:extern )?type (\w+) extends (\w+) with", line) or re.match(
            r"declare class (\w+)(?: extends (\w+))?", line
        )
        if m:
            current = m.group(1)
            types[current] = (m.group(2), set())
            continue
        if current is None:
            continue
        if line.strip() == "end":
            current = None
            continue
        member = re.match(r"\s+(?:function\s+)?([A-Za-z_]\w*)\s*[:(]", line)
        if member:
            types[current][1].add(member.group(1))
    return types


def has_member(types, cls, name) -> bool:
    seen = set()
    while cls and cls in types and cls not in seen:
        seen.add(cls)
        parent, members = types[cls]
        if name in members:
            return True
        cls = parent
    return False


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    types = parse_definitions(Path(sys.argv[1]).read_text(encoding="utf-8"))
    problems = []
    checked = 0

    for path in sorted((ROOT / "src").rglob("*.luau")):
        rel = path.relative_to(ROOT).as_posix()
        lines = path.read_text(encoding="utf-8").splitlines()
        var_class = {}  # local variable -> Roblox class, per file

        # Helper functions in this game that return a configured Part / label.
        var_class_hints = {"makePart": "Part"}

        for n, line in enumerate(lines, 1):
            where = f"{rel}:{n}"

            for cls in re.findall(r'Instance\.new\("(\w+)"\)', line):
                checked += 1
                if cls not in types:
                    problems.append(f"{where}: unknown class Instance.new(\"{cls}\")")

            m = re.match(r'\s*local (\w+)(?:\s*:\s*\w+\??)? = Instance\.new\("(\w+)"\)', line)
            if m:
                var_class[m.group(1)] = m.group(2)
            m = re.match(r"\s*local (\w+)(?:\s*:\s*\w+\??)? = (\w+)\(\{", line)
            if m and m.group(2) in var_class_hints:
                var_class[m.group(1)] = var_class_hints[m.group(2)]

            for service in re.findall(r'GetService\("(\w+)"\)', line):
                checked += 1
                if service not in types:
                    problems.append(f"{where}: unknown service {service}")

            for enum, item in re.findall(r"\bEnum\.(\w+)\.(\w+)", line):
                checked += 1
                enum_type = f"Enum{enum}_INTERNAL"
                if enum_type not in types:
                    problems.append(f"{where}: unknown enum Enum.{enum}")
                elif item not in types[enum_type][1]:
                    problems.append(f"{where}: Enum.{enum} has no item {item}")

            # var.Property = value   and   var:Method(
            for var, prop in re.findall(r"\b(\w+)\.([A-Z]\w*)\s*=[^=]", line):
                cls = var_class.get(var)
                if cls:
                    checked += 1
                    if not has_member(types, cls, prop):
                        problems.append(f"{where}: {cls} has no property {prop}")
            for var, method in re.findall(r"\b(\w+):([A-Z]\w*)\(", line):
                cls = var_class.get(var)
                if cls:
                    checked += 1
                    if not has_member(types, cls, method):
                        problems.append(f"{where}: {cls} has no method {method}")

        # Keys passed to makePart({...}) are Part properties.
        text = "\n".join(lines)
        for block in re.findall(r"makePart\(\{(.*?)\}\)", text, flags=re.S):
            for prop in re.findall(r"^\s*([A-Z]\w*)\s*=", block, flags=re.M):
                checked += 1
                if not has_member(types, "Part", prop):
                    problems.append(f"{rel}: makePart sets unknown Part property {prop}")

    for p in problems:
        print("PROBLEM:", p)
    print(f"{checked} Roblox API uses checked, {len(problems)} problems")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
