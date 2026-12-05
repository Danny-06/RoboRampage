"""Fills the status column of docs/port-map.csv (PLAN.md section 8, rule 5) and checks it.

The port map is made by tools/code_census.py; running that again resets every status to "not started". So the
status is not kept by hand in the map: this tool works it out each time and writes it in.

- port, target file present: "ported", unless docs/port-reviews.csv records it as "reviewed" or "verified".
- port, no target file: "todo".
- replace: "replaced"; drop: "dropped".
- Classes the asset library makes when the SWFs load (an embedded font) are "replaced", with the reason.
- The census wrote some targets one folder too deep (game/src/fl/fl/...); the real paths are used.

Usage, from the project root:
    python -I -u tools/port_status.py            write the statuses and print a summary
    python -I -u tools/port_status.py --check    change nothing; exit 1 if the map is not up to date
"""
import csv
import io
import os
import sys
from collections import Counter

MAP = os.path.join("docs", "port-map.csv")
REVIEWS = os.path.join("docs", "port-reviews.csv")
REVIEW_STATES = ("reviewed", "verified")

# Made by the asset library from the main SWF (docs/asset-pipeline.md), not ported as code.
FROM_ASSETS = {
    "com.miniclip.scrapattack.hud.HUD_font0": "embedded font, made by the asset library",
    "mx.core.FontAsset": "base class of the embedded font, made by the asset library",
}


def real_target(target):
    """The census put the fl classes under game/src/fl/fl/; they are under game/src/fl/."""
    return target.replace("game/src/fl/fl/", "game/src/fl/", 1)


def load_reviews():
    reviews = {}
    with open(REVIEWS, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            cls = row["class"].strip()
            status = row["status"].strip()
            if not cls:
                continue
            if status not in REVIEW_STATES:
                sys.exit(f"{REVIEWS}: {cls} has status {status!r}; only {REVIEW_STATES} are recorded there")
            if cls in reviews:
                sys.exit(f"{REVIEWS}: {cls} is listed twice")
            reviews[cls] = status
    return reviews


def main():
    check = "--check" in sys.argv[1:]
    if not (os.path.isfile(MAP) and os.path.isfile(REVIEWS)):
        sys.exit("run from the project root: docs/port-map.csv and docs/port-reviews.csv are needed")
    with open(MAP, encoding="utf-8", newline="") as f:
        original = f.read()
    rows = list(csv.DictReader(io.StringIO(original)))
    fields = list(rows[0].keys())
    reviews = load_reviews()
    known = {r["class"] for r in rows}
    unknown = sorted(set(reviews) - known)
    if unknown:
        sys.exit(f"{REVIEWS} names classes that are not in the map: {', '.join(unknown)}")

    for r in rows:
        cls, category = r["class"], r["category"]
        if r["target"]:
            r["target"] = real_target(r["target"])
        if cls in FROM_ASSETS:
            status = "replaced"
        elif category == "port":
            if r["target"] and os.path.isfile(r["target"]):
                status = reviews.get(cls, "ported")
            else:
                status = "todo"
                if cls in reviews:
                    sys.exit(f"{cls} is recorded as {reviews[cls]} but its target {r['target']} does not exist")
        elif category == "replace":
            status = "replaced"
        elif category == "drop":
            status = "dropped"
        else:
            sys.exit(f"{cls}: unknown category {category!r}")
        if cls in reviews and status not in REVIEW_STATES:
            sys.exit(f"{cls} is recorded as {reviews[cls]} but is not a ported class")
        r["status"] = status

    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    text = out.getvalue()

    counts = Counter(r["status"] for r in rows)
    port = [r for r in rows if r["category"] == "port"]
    port_counts = Counter(r["status"] for r in port)
    print(f"{len(rows)} classes: " + ", ".join(f"{n} {s}" for s, n in counts.most_common()))
    print(f"to port ({len(port)}): " + ", ".join(f"{n} {s}" for s, n in port_counts.most_common()))
    todo = [r["class"] for r in rows if r["status"] == "todo"]
    if todo:
        print("todo: " + ", ".join(todo))

    if check:
        if text != original:
            print("docs/port-map.csv is not up to date: run tools/port_status.py")
            sys.exit(1)
        print("docs/port-map.csv is up to date")
        return
    if text != original:
        with open(MAP, "w", encoding="utf-8", newline="") as f:
            f.write(text)
        print("docs/port-map.csv written")
    else:
        print("docs/port-map.csv unchanged")


if __name__ == "__main__":
    main()
