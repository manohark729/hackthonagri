import re
from typing import List, Optional


INSECTICIDE_SOURCE = (
    "https://ppqs.gov.in/sites/default/files/"
    "MUP%20%28insecticide%29%20%2030.09.2026.pdf"
)
FUNGICIDE_SOURCE = (
    "https://ppqs.gov.in/sites/default/files/"
    "Fungicide%20MUP%20%20as%20on%2030.09.2026.pdf"
)

CROP_ALIASES = {
    "rice": "rice",
    "paddy": "rice",
    "rice paddy": "rice",
    "paddy rice": "rice",
    "cotton": "cotton",
    "maize": "maize",
    "corn": "maize",
    "chilli": "chilli",
    "chili": "chilli",
    "red gram": "redgram",
    "redgram": "redgram",
    "pigeon pea": "redgram",
    "pigeonpea": "redgram",
    "tur": "redgram",
    "arhar": "redgram",
    "soybean": "soybean",
    "soyabean": "soybean",
    "groundnut": "groundnut",
    "peanut": "groundnut",
    "tomato": "tomato",
}

OFFICIAL_USES = (
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Brown plant hopper",
        "target_aliases": ("brown plant hopper", "brown planthopper", "bph"),
        "active_ingredient": "Acetamiprid",
        "formulation": "20% SP",
        "pre_harvest_interval_days": 7,
        "source_page": 3,
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Brown plant hopper",
        "target_aliases": ("brown plant hopper", "brown planthopper", "bph"),
        "active_ingredient": "Benzpyrimoxan",
        "formulation": "10% SC",
        "pre_harvest_interval_days": 31,
        "source_page": 6,
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Brown plant hopper",
        "target_aliases": ("brown plant hopper", "brown planthopper", "bph"),
        "active_ingredient": "Buprofezin",
        "formulation": "25% SC",
        "pre_harvest_interval_days": 20,
        "source_page": 10,
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Yellow stem borer",
        "target_aliases": ("yellow stem borer",),
        "active_ingredient": "Acephate",
        "formulation": "75% SP",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Leaf folder",
        "target_aliases": ("leaf folder", "rice leaf folder"),
        "active_ingredient": "Acephate",
        "formulation": "75% SP",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Blast",
        "target_aliases": ("blast", "rice blast"),
        "active_ingredient": "Kresoxim-methyl",
        "formulation": "44.3% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "Sheath blight",
        "target_aliases": ("sheath blight", "rice sheath blight"),
        "active_ingredient": "Kresoxim-methyl",
        "formulation": "44.3% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "False smut",
        "target_aliases": ("false smut", "rice false smut", "false smut disease"),
        "active_ingredient": "Tricyclazole + Azoxystrobin",
        "formulation": "20.4% w/w + 6.8% w/w SC",
        "pre_harvest_interval_days": 10,
        "source_page": 89,
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "False smut",
        "target_aliases": ("false smut", "rice false smut", "false smut disease"),
        "active_ingredient": "Copper Hydroxide",
        "formulation": "61.41% WG",
        "pre_harvest_interval_days": 21,
        "source_page": 9,
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "rice",
        "crop": "Rice (paddy)",
        "target": "False smut",
        "target_aliases": ("false smut", "rice false smut", "false smut disease"),
        "active_ingredient": "Fluopyram + Tebuconazole",
        "formulation": "17.7% w/w + 17.7% w/w SC",
        "pre_harvest_interval_days": 22,
        "source_page": 63,
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "cotton",
        "crop": "Cotton",
        "target": "Jassids",
        "target_aliases": ("jassid", "jassids"),
        "active_ingredient": "Acetamiprid",
        "formulation": "20% SP",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "cotton",
        "crop": "Cotton",
        "target": "Bollworm",
        "target_aliases": (
            "bollworm",
            "bollworms",
            "american bollworm",
            "spotted bollworm",
        ),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "cotton",
        "crop": "Cotton",
        "target": "Leaf spot and grey mildew",
        "target_aliases": ("leaf spot", "grey mildew", "gray mildew"),
        "active_ingredient": "Kresoxim-methyl",
        "formulation": "44.3% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "maize",
        "crop": "Maize",
        "target": "Fall armyworm",
        "target_aliases": ("fall armyworm", "fall army worm"),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "maize",
        "crop": "Maize",
        "target": "Turcicum leaf blight and rust",
        "target_aliases": ("turcicum leaf blight",),
        "active_ingredient": "Kresoxim-methyl",
        "formulation": "44.3% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "chilli",
        "crop": "Chilli",
        "target": "Thrips",
        "target_aliases": ("thrips",),
        "active_ingredient": "Acetamiprid",
        "formulation": "20% SP",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "chilli",
        "crop": "Chilli",
        "target": "Fruit borer",
        "target_aliases": ("fruit borer", "tobacco caterpillar"),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "chilli",
        "crop": "Chilli",
        "target": "Powdery mildew",
        "target_aliases": ("powdery mildew",),
        "active_ingredient": "Azoxystrobin",
        "formulation": "23% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "redgram",
        "crop": "Red gram (pigeon pea)",
        "target": "Gram pod borer",
        "target_aliases": ("gram pod borer", "pod borer", "helicoverpa armigera"),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "soybean",
        "crop": "Soybean",
        "target": "Green semilooper",
        "target_aliases": ("green semilooper", "green semi looper", "semilooper"),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "soybean",
        "crop": "Soybean",
        "target": "Rust",
        "target_aliases": ("rust", "soybean rust"),
        "active_ingredient": "Kresoxim-methyl",
        "formulation": "44.3% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "groundnut",
        "crop": "Groundnut",
        "target": "Tobacco caterpillar",
        "target_aliases": ("tobacco caterpillar", "spodoptera litura"),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
    {
        "crop_key": "groundnut",
        "crop": "Groundnut",
        "target": "Tikka leaf spot and rust",
        "target_aliases": ("tikka", "tikka leaf spot", "rust", "leaf spot"),
        "active_ingredient": "Chlorothalonil",
        "formulation": "75% WP",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "tomato",
        "crop": "Tomato",
        "target": "Early and late blight",
        "target_aliases": ("early blight", "late blight"),
        "active_ingredient": "Azoxystrobin",
        "formulation": "23% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Fungicides",
        "source_as_of": "2026-09-30",
        "source_url": FUNGICIDE_SOURCE,
    },
    {
        "crop_key": "tomato",
        "crop": "Tomato",
        "target": "Fruit borer",
        "target_aliases": ("fruit borer", "helicoverpa armigera"),
        "active_ingredient": "Chlorantraniliprole",
        "formulation": "18.5% SC",
        "source_title": "CIBRC Major Uses of Pesticides - Insecticides",
        "source_as_of": "2026-09-30",
        "source_url": INSECTICIDE_SOURCE,
    },
)


def _normalize(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.casefold()).strip()


def find_official_pesticide_uses(
    crop: Optional[str],
    target: Optional[str],
) -> List[dict]:
    if not crop or not target:
        return []

    crop_key = CROP_ALIASES.get(_normalize(crop))
    target_key = _normalize(target)
    if not crop_key or not target_key:
        return []

    matches = []
    for official_use in OFFICIAL_USES:
        if official_use["crop_key"] != crop_key:
            continue
        if target_key in {
            _normalize(alias) for alias in official_use["target_aliases"]
        }:
            matches.append({
                key: value
                for key, value in official_use.items()
                if key not in {"crop_key", "target_aliases"}
            })

    matches.sort(
        key=lambda match: (
            match.get("pre_harvest_interval_days") is None,
            match.get("pre_harvest_interval_days", float("inf")),
        )
    )
    comparable_waiting_periods = len(matches) > 1 and all(
        match.get("pre_harvest_interval_days") is not None for match in matches
    )
    for index, match in enumerate(matches[:3]):
        match["preferred"] = comparable_waiting_periods and index == 0
    return matches[:3]
