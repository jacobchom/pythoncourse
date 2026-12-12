"""Overwatch, but every player is a bird.

Overwatch is closed-source, so this can't change the real game. What it does
do: turn any list of players into birds, deterministically (same player name
always gives the same bird), and give each hero a fitting bird species.
"""

# Hero -> the bird that suits them. Hand-picked for the classic roster.
HERO_BIRDS = {
    "Tracer": "Hummingbird",
    "Pharah": "Peregrine Falcon",
    "Widowmaker": "Black Swan",
    "Reaper": "Raven",
    "Mercy": "White Dove",
    "Winston": "Emu",
    "Reinhardt": "Bald Eagle",
    "Roadhog": "Pelican",
    "D.Va": "Budgerigar",
    "Zarya": "Cassowary",
    "Genji": "Kingfisher",
    "Hanzo": "Harpy Eagle",
    "Soldier: 76": "Secretarybird",
    "Junkrat": "Magpie",
    "Torbjorn": "Woodpecker",
    "Bastion": "Robin",
    "Mei": "Emperor Penguin",
    "Zenyatta": "Crane",
    "Lucio": "Toucan",
    "Ana": "Great Horned Owl",
    "Sombra": "Crow",
    "Symmetra": "Peacock",
    "Mccree": "Roadrunner",
    "Cassidy": "Roadrunner",
    "Ashe": "Vulture",
    "Brigitte": "Puffin",
    "Orisa": "Ostrich",
    "Moira": "Barn Owl",
    "Baptiste": "Flamingo",
    "Echo": "Swift",
    "Sigma": "Albatross",
    "Doomfist": "Shoebill",
}

# Fallback flock for players with no hero (or an unknown one).
GENERIC_BIRDS = [
    "Sparrow", "Pigeon", "Parrot", "Heron", "Swan", "Goose", "Duck",
    "Kestrel", "Finch", "Starling", "Stork", "Kiwi", "Macaw", "Condor",
]


def _stable_index(name, size):
    """Same name -> same index every run (unlike hash(), which is salted)."""
    return sum(ord(c) * (i + 1) for i, c in enumerate(name.lower())) % size


def birdify(player, hero=None):
    """Return the bird a player becomes."""
    if hero:
        # normalise case so "tracer" and "Tracer" match
        for known, bird in HERO_BIRDS.items():
            if known.lower() == hero.strip().lower():
                return bird
    return GENERIC_BIRDS[_stable_index(player, len(GENERIC_BIRDS))]


def birdify_match(players):
    """players: list of (name, hero_or_None). Returns {name: bird}."""
    return {name: birdify(name, hero) for name, hero in players}


def main():
    match = [
        ("Jacob", "Tracer"),
        ("Sam", "Mercy"),
        ("Priya", "Pharah"),
        ("Leo", None),
        ("Mo", "Reinhardt"),
        ("Ana", "Ana"),
    ]
    print("Overwatch: Everyone Is A Bird Edition\n")
    for name, bird in birdify_match(match).items():
        print(f"{name:<8} -> {bird}")


if __name__ == "__main__":
    main()
