import json
import unicodedata
from functools import lru_cache
from pathlib import Path

ALIASES = {'melbourne': 'albert park circuit', 'shanghai': 'shanghai international circuit', 'suzuka': 'suzuka international racing course', 'bahrain': 'bahrain international circuit', 'jeddah': 'jeddah corniche circuit', 'miami': 'miami international autodrome', 'gilles villeneuve': 'circuit gilles-villeneuve', 'montreal': 'circuit gilles-villeneuve', 'monaco': 'circuit de monaco', 'catalunya': 'circuit de barcelona-catalunya', 'barcelona': 'circuit de barcelona-catalunya', 'red bull ring': 'red bull ring', 'silverstone': 'silverstone circuit', 'spa-francorchamps': 'circuit de spa-francorchamps', 'spa': 'circuit de spa-francorchamps', 'hungaroring': 'hungaroring', 'zandvoort': 'circuit zandvoort', 'monza': 'autodromo nazionale monza', 'madring': 'circuito de madring', 'madrid': 'circuito de madring', 'baku': 'baku city circuit', 'marina bay': 'marina bay street circuit', 'singapore': 'marina bay street circuit', 'americas': 'circuit of the americas', 'austin': 'circuit of the americas', 'hermanos rodriguez': 'autodromo hermanos rodriguez', 'mexico city': 'autodromo hermanos rodriguez', 'jose carlos pace': 'autodromo jose carlos pace - interlagos', 'interlagos': 'autodromo jose carlos pace - interlagos', 'las vegas': 'las vegas street circuit', 'lusail': 'losail international circuit', 'yas marina': 'yas marina circuit'}

def normalize(value):
    return "".join(
        ch for ch in unicodedata.normalize("NFD", str(value or "").strip().lower())
        if unicodedata.category(ch) != "Mn"
    )

@lru_cache(maxsize=1)
def layouts():
    path = Path(__file__).resolve().parents[1] / "f1-circuits-master/f1-circuits.geojson"
    with path.open(encoding="utf-8") as source:
        data = json.load(source)
    result = {}
    for feature in data.get("features", []):
        props = feature.get("properties", {})
        geometry = feature.get("geometry") or {}
        coords = geometry.get("coordinates", [])
        if geometry.get("type") == "MultiLineString":
            coords = max(coords, key=len, default=[])
        if not coords or not all(
            isinstance(p, (list, tuple)) and len(p) >= 2
            and isinstance(p[0], (int, float))
            and isinstance(p[1], (int, float)) for p in coords
        ):
            continue
        for field in ("Name", "Location", "id"):
            if props.get(field):
                result[normalize(props[field])] = [p[:2] for p in coords]
    return result

def track_layout(name):
    key = normalize(name)
    if not key:
        return None
    data = layouts()
    if key in data:
        return data[key]
    target = normalize(ALIASES.get(key, ""))
    if target in data:
        return data[target]
    # Algunos nombres de BD incluyen "Autódromo", mientras el alias lo omite.
    targets = {
        normalize(value) for alias, value in ALIASES.items()
        if normalize(alias) in key and normalize(value) in data
    }
    if len(targets) == 1:
        return data[next(iter(targets))]
    candidates = [value for candidate, value in data.items()
                  if key in candidate or candidate in key]
    unique = {json.dumps(value): value for value in candidates}
    return next(iter(unique.values())) if len(unique) == 1 else None
