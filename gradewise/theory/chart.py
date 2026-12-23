"""Works out where a score trend's marks go. The template draws them as plain SVG."""
WIDTH, HEIGHT, LEFT, RIGHT, TOP, BOTTOM = 640, 230, 58, 52, 20, 38


def trend(papers):
    """`papers` oldest first. Evenly spaced by attempt, because gaps between papers vary wildly."""
    scored = [(p, p.score["percent"]) for p in papers if p.score["percent"] is not None]
    if len(scored) < 2:
        return None
    step = (WIDTH - LEFT - RIGHT) / (len(scored) - 1)

    def y(percent):
        return round(TOP + (HEIGHT - TOP - BOTTOM) * (1 - percent / 100), 1)

    points = [{
        "x": round(LEFT + i * step, 1), "y": y(percent), "percent": percent, "paper": paper,
        "hit_x": round(LEFT + i * step - step / 2, 1), "hit_w": round(step, 1),
    } for i, (paper, percent) in enumerate(scored)]
    return {
        "width": WIDTH, "height": HEIGHT, "left": LEFT, "right": WIDTH - RIGHT, "base": y(0),
        "grid": [{"y": y(v), "value": v} for v in (0, 25, 50, 75, 100)],
        "line": " ".join(f"{p['x']},{p['y']}" for p in points),
        "points": points, "first": points[0], "last": points[-1],
    }
