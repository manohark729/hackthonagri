import csv
import os
from statistics import mean


# Path to local Telangana mandi dataset
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_FILE = os.path.join(
    BASE_DIR,
    "data",
    "telangana_mandi_prices_2024-09-30.csv"
)


def _num(value):
    try:
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None


def fetch_mandi_prices(
    commodity,
    state=None,
    district=None,
    market=None,
    limit=100
):
    """
    Read mandi prices from the local Telangana CSV dataset
    and apply the requested filters.
    """

    if not os.path.exists(CSV_FILE):
        raise FileNotFoundError(
            f"Mandi dataset not found: {CSV_FILE}"
        )

    records = []

    with open(
        CSV_FILE,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.DictReader(file)

        for row in reader:

            # Convert CSV column names to simple names
            record = {
                "state": row.get("State", "").strip(),
                "district": row.get("District", "").strip(),
                "market": row.get("Market", "").strip(),
                "commodity": row.get("Commodity", "").strip(),
                "variety": row.get("Variety", "").strip(),
                "grade": row.get("Grade", "").strip(),
                "arrival_date": row.get("Arrival_Date", "").strip(),
                "min_price": row.get("Min_x0020_Price", "").strip(),
                "max_price": row.get("Max_x0020_Price", "").strip(),
                "modal_price": row.get("Modal_x0020_Price", "").strip()
            }

            # Apply commodity filter
            if commodity:
                if record["commodity"].lower() != commodity.lower():
                    continue

            # Apply state filter
            if state:
                if record["state"].lower() != state.lower():
                    continue

            # Apply district filter
            if district:
                if record["district"].lower() != district.lower():
                    continue

            # Apply market filter
            if market:
                if record["market"].lower() != market.lower():
                    continue

            records.append(record)

            if len(records) >= limit:
                break

    return records


def summarize_prices(records):

    clean = []

    for record in records:

        modal_price = _num(
            record.get("modal_price")
        )

        if modal_price is not None and modal_price > 0:
            clean.append(
                (record, modal_price)
            )

    if not clean:
        return {
            "records_found": 0
        }

    prices = [
        price
        for _, price in clean
    ]

    trend = "stable"

    if len(prices) >= 2:

        change = (
            (prices[0] - prices[-1])
            / prices[-1]
        ) * 100 if prices[-1] else 0

        if change > 3:
            trend = "increasing"

        elif change < -3:
            trend = "decreasing"

    top_markets = sorted(
        clean,
        key=lambda item: item[1],
        reverse=True
    )[:5]

    latest_date = max(
        (
            record.get("arrival_date", "")
            for record, _ in clean
        ),
        default=None
    )

    return {
        "records_found": len(clean),

        "commodity":
            clean[0][0].get("commodity"),

        "state":
            clean[0][0].get("state"),

        "district":
            clean[0][0].get("district"),

        "market":
            clean[0][0].get("market"),

        "modal_price_average":
            round(mean(prices), 2),

        "modal_price_min":
            min(prices),

        "modal_price_max":
            max(prices),

        "trend":
            trend,

        "latest_arrival_date":
            latest_date,

        "top_markets": [
            {
                "market":
                    record.get("market"),

                "district":
                    record.get("district"),

                "state":
                    record.get("state"),

                "modal_price":
                    record.get("modal_price"),

                "arrival_date":
                    record.get("arrival_date")
            }

            for record, _ in top_markets
        ]
    }