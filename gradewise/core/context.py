from django.urls import reverse


def nav(request):
    user = getattr(request, "user", None)
    if not (user and user.is_authenticated and hasattr(user, "profile")):
        return {}
    groups = [
        ("Study", [("Today", "dashboard"), ("Subjects", "subjects"), ("Past papers", "papers"),
                   ("Review", "review"), ("Memorise", "memorise"), ("Coursework", "projects")]),
        ("Together", [("Community", "community"), ("Library", "library")]),
    ]
    staff = []
    if user.profile.is_moderator:
        staff.append(("Moderation", "moderation"))
    if user.profile.is_reviewer:
        staff.append(("Fact checks", "reviews"))
    if staff:
        groups.append(("Volunteer", staff))
    # The longest matching prefix is the current section.
    flat = [reverse(name) for _, items in groups for _, name in items]
    current = max((u for u in flat if request.path.startswith(u)), key=len, default="")
    if current == "/" and request.path != "/":
        current = ""
    return {"nav_groups": [
        (title, [{"label": label, "url": reverse(n), "current": reverse(n) == current} for label, n in items])
        for title, items in groups
    ]}
