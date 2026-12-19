from datetime import datetime
from statistics import mean

import requests


API_URL = (
    "https://api.agmarknet.gov.in/v1/"
    "prices-and-arrivals/commodity-price/lastweek"
)
SOURCE = "Agmarknet 2.0 (Government of India)"
API_HEADERS = {
    "Origin": "https://agmarknet.gov.in",
    "Referer": "https://agmarknet.gov.in/",
    "User-Agent": "AgriSethu/1.0",
}
COMMODITY_IDS = {
    "capsicum": 136,
    "maize": 4,
    "potato": 24,
    "tomato": 65,
}
TELANGANA_STATE_ID = 32
DEFAULT_MARKET_ID = 1078
DEFAULT_MARKET = "Gudimalkapur APMC"
DEFAULT_DISTRICT = "Hyderabad"


def _parse_arrival_date(value):
    if not value:
        return None

    value = str(value).strip()
    for date_format in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(value, date_format).date()
        except ValueError:
            continue

    try:
        return datetime.fromisoformat(value).date()
    except ValueError:
        return None


def _num(value):
    try:
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None


def _resolve_market(commodity, state, district, market):
    commodity_name = str(commodity or "").strip()
    commodity_id = COMMODITY_IDS.get(commodity_name.casefold())
    if commodity_id is None:
        supported = ", ".join(name.title() for name in COMMODITY_IDS)
        raise RuntimeError(f"Live market prices are available for: {supported}.")

    if state and str(state).strip().casefold() != "telangana":
        raise RuntimeError("Live market prices are currently configured for Telangana.")
    if district and str(district).strip().casefold() != DEFAULT_DISTRICT.casefold():
        raise RuntimeError(
            "Live market prices are currently configured for Hyderabad district."
        )
    if market and str(market).strip().casefold() not in {
        DEFAULT_MARKET.casefold(),
        "gudimalkapur",
    }:
        raise RuntimeError(
            "Live market prices are currently configured for Gudimalkapur APMC."
        )

    return commodity_name.title(), commodity_id


def fetch_mandi_prices(
    commodity,
    state=None,
    district=None,
    market=None,
):
    commodity_name, commodity_id = _resolve_market(
        commodity, state, district, market
    )
    params = {
        "marketId": DEFAULT_MARKET_ID,
        "stateId": TELANGANA_STATE_ID,
        "commodityId": commodity_id,
        "includeExcel": "false",
    }

    try:
        response = requests.get(
            API_URL,
            params=params,
            headers=API_HEADERS,
            timeout=20,
        )
    except requests.RequestException as error:
        raise RuntimeError(
            f"Could not reach the live mandi price service ({type(error).__name__})."
        ) from error

    if not response.ok:
        raise RuntimeError(
            f"The live mandi price service returned HTTP {response.status_code}."
        )

    try:
        payload = response.json()
    except ValueError as error:
        raise RuntimeError("The live mandi price service returned invalid JSON.") from error

    if not isinstance(payload, dict):
        raise RuntimeError("The live mandi price service returned an unexpected response.")
    if payload.get("success") is False:
        message = payload.get("message")
        raise RuntimeError(
            f"The live mandi price service could not return prices: {message or 'unknown error'}."
        )

    rows = payload.get("data")
    columns = payload.get("columns")
    if not isinstance(rows, list) or not isinstance(columns, list):
        raise RuntimeError("The live mandi price service returned an unexpected response.")

    date_columns = [
        column.get("key")
        for column in columns
        if isinstance(column, dict)
        and _parse_arrival_date(column.get("key")) is not None
    ]
    records = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        for date_column in date_columns:
            arrival_date = _parse_arrival_date(date_column)
            price = _num(row.get(date_column))
            if price is None or price <= 0:
                continue
            records.append(
                {
                    "arrival_date": arrival_date.isoformat(),
                    "commodity": commodity_name,
                    "state": "Telangana",
                    "district": DEFAULT_DISTRICT,
                    "market": DEFAULT_MARKET,
                    "variety": row.get("variety"),
                    "modal_price": price,
                    "price_unit": row.get("unitOfPrice") or "Rs./Quintal",
                }
            )
    return records


def summarize_prices(records):
    dated_records = [
        (record, _parse_arrival_date(record.get("arrival_date")))
        for record in records
    ]
    dated_records = [(record, date) for record, date in dated_records if date]
    if not dated_records:
        return {"records_found": 0}

    latest_date = max(date for _, date in dated_records)
    latest_records = [
        record for record, date in dated_records if date == latest_date
    ]
    previous_date = max(
        (date for _, date in dated_records if date < latest_date),
        default=None,
    )
    previous_records = [
        record for record, date in dated_records if date == previous_date
    ]

    clean = [
        (record, _num(record.get("modal_price")))
        for record in latest_records
    ]
    clean = [(record, price) for record, price in clean if price is not None and price > 0]
    if not clean:
        return {"records_found": 0}

    prices = [price for _, price in clean]
    previous_prices = [
        price
        for record in previous_records
        if (price := _num(record.get("modal_price"))) is not None and price > 0
    ]

    trend = "N/A"
    if previous_prices:
        previous_average = mean(previous_prices)
        change = ((mean(prices) - previous_average) / previous_average) * 100
        if change > 3:
            trend = "increasing"
        elif change < -3:
            trend = "decreasing"
        else:
            trend = "stable"

    top_markets = sorted(clean, key=lambda item: item[1], reverse=True)[:5]
    markets = {record.get("market") for record, _ in clean if record.get("market")}
    districts = {record.get("district") for record, _ in clean if record.get("district")}

    return {
        "records_found": len(clean),
        "commodity": clean[0][0].get("commodity"),
        "state": clean[0][0].get("state"),
        "district": next(iter(districts)) if len(districts) == 1 else None,
        "market": next(iter(markets)) if len(markets) == 1 else "Multiple markets",
        "modal_price_average": round(mean(prices), 2),
        "modal_price_min": min(prices),
        "modal_price_max": max(prices),
        "price_unit": clean[0][0].get("price_unit") or "Rs./Quintal",
        "trend": trend,
        "latest_arrival_date": latest_date.isoformat(),
        "top_markets": [
            {
                "market": record.get("market"),
                "district": record.get("district"),
                "state": record.get("state"),
                "modal_price": record.get("modal_price"),
                "arrival_date": record.get("arrival_date"),
            }
            for record, _ in top_markets
        ],
    }
