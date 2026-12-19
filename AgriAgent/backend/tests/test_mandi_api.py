import unittest
from unittest.mock import patch

from services import mandi_api


class MandiApiTests(unittest.TestCase):
    def test_summarize_prices_uses_latest_arrival_date(self):
        records = [
            {
                "arrival_date": "2026-12-13",
                "commodity": "Tomato",
                "state": "Telangana",
                "district": "Hyderabad",
                "market": "Market A",
                "modal_price": "1800",
            },
            {
                "arrival_date": "2026-12-13",
                "commodity": "Tomato",
                "state": "Telangana",
                "district": "Rangareddy",
                "market": "Market B",
                "modal_price": "2200",
            },
            {
                "arrival_date": "2026-12-12",
                "commodity": "Tomato",
                "state": "Telangana",
                "district": "Hyderabad",
                "market": "Market A",
                "modal_price": "1600",
            },
        ]

        result = mandi_api.summarize_prices(records)

        self.assertEqual(result["records_found"], 2)
        self.assertEqual(result["modal_price_average"], 2000)
        self.assertEqual(result["modal_price_min"], 1800)
        self.assertEqual(result["modal_price_max"], 2200)
        self.assertEqual(result["latest_arrival_date"], "2026-12-13")
        self.assertEqual(result["trend"], "increasing")
        self.assertEqual(result["market"], "Multiple markets")

    @patch("services.mandi_api.requests.get")
    def test_fetch_mandi_prices_uses_official_2026_weekly_feed(self, mock_get):
        response = mock_get.return_value
        response.ok = True
        response.json.return_value = {
            "success": True,
            "columns": [
                {"key": "variety", "title": "Commodity - Variety"},
                {"key": "2026-12-12", "title": "12-12-2026"},
                {"key": "2026-12-11", "title": "11-12-2026"},
                {"key": "unitOfPrice", "title": "Unit of Price"},
            ],
            "data": [
                {
                    "variety": "Tomato - Tomato",
                    "2026-12-12": 800,
                    "2026-12-11": 800,
                    "unitOfPrice": "Rs./Quintal",
                },
                {
                    "variety": "Tomato - Cherry",
                    "2026-12-12": "NR",
                    "2026-12-11": 900,
                    "unitOfPrice": "Rs./Quintal",
                },
            ],
        }

        result = mandi_api.fetch_mandi_prices("Tomato", state="Telangana")
        summary = mandi_api.summarize_prices(result)

        self.assertEqual(len(result), 3)
        self.assertEqual(summary["latest_arrival_date"], "2026-12-12")
        self.assertEqual(summary["modal_price_average"], 800)
        self.assertEqual(result[0]["market"], "Gudimalkapur APMC")
        self.assertEqual(result[0]["price_unit"], "Rs./Quintal")
        self.assertEqual(mock_get.call_args.args[0], mandi_api.API_URL)
        params = mock_get.call_args.kwargs["params"]
        self.assertEqual(params["marketId"], 1078)
        self.assertEqual(params["stateId"], 32)
        self.assertEqual(params["commodityId"], 65)
        self.assertEqual(params["includeExcel"], "false")
        self.assertEqual(mock_get.call_args.kwargs["timeout"], 20)
        self.assertIn("User-Agent", mock_get.call_args.kwargs["headers"])

    @patch("services.mandi_api.requests.get")
    def test_fetch_mandi_prices_rejects_unconfigured_markets(self, mock_get):
        with self.assertRaisesRegex(RuntimeError, "currently configured for Telangana"):
            mandi_api.fetch_mandi_prices("Tomato", state="California")
        mock_get.assert_not_called()

    @patch("services.mandi_api.requests.get")
    def test_fetch_mandi_prices_rejects_unsupported_commodity(self, mock_get):
        with self.assertRaisesRegex(RuntimeError, "available for"):
            mandi_api.fetch_mandi_prices("Carrot", state="Telangana")
        mock_get.assert_not_called()

    @patch("services.mandi_api.requests.get")
    def test_fetch_mandi_prices_supports_capsicum(self, mock_get):
        response = mock_get.return_value
        response.ok = True
        response.json.return_value = {
            "success": True,
            "columns": [
                {"key": "variety", "title": "Commodity - Variety"},
                {"key": "2026-12-12", "title": "12-12-2026"},
                {"key": "unitOfPrice", "title": "Unit of Price"},
            ],
            "data": [
                {
                    "variety": "Capsicum - Capsicum",
                    "2026-12-12": 2000,
                    "unitOfPrice": "Rs./Quintal",
                },
            ],
        }

        result = mandi_api.fetch_mandi_prices("Capsicum", state="Telangana")

        self.assertEqual(result[0]["commodity"], "Capsicum")
        self.assertEqual(result[0]["modal_price"], 2000)
        self.assertEqual(mock_get.call_args.kwargs["params"]["commodityId"], 136)


if __name__ == "__main__":
    unittest.main()
