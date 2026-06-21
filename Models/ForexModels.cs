using System.Text.Json.Serialization;

namespace forex_exchange.Models
{
    public class ExchangeRatesResponse
    {
        [JsonPropertyName("result")]
        public string Result { get; set; } = string.Empty;

        [JsonPropertyName("provider")]
        public string Provider { get; set; } = string.Empty;

        [JsonPropertyName("documentation")]
        public string Documentation { get; set; } = string.Empty;

        [JsonPropertyName("terms_of_use")]
        public string TermsOfUse { get; set; } = string.Empty;

        [JsonPropertyName("time_last_update_unix")]
        public long TimeLastUpdateUnix { get; set; }

        [JsonPropertyName("time_last_update_utc")]
        public string TimeLastUpdateUtc { get; set; } = string.Empty;

        [JsonPropertyName("time_next_update_unix")]
        public long TimeNextUpdateUnix { get; set; }

        [JsonPropertyName("time_next_update_utc")]
        public string TimeNextUpdateUtc { get; set; } = string.Empty;

        [JsonPropertyName("base_code")]
        public string BaseCode { get; set; } = string.Empty;

        [JsonPropertyName("rates")]
        public Dictionary<string, double> Rates { get; set; } = new();
    }

    public class ForexDashboardViewModel
    {
        public string BaseCurrency { get; set; } = "USD";
        public string TargetCurrency { get; set; } = "INR";
        public double BaseAmount { get; set; } = 1.0;
        public double TargetAmount { get; set; } = 96.0; // Initial placeholder rate, will be updated from real data
        public Dictionary<string, double> Rates { get; set; } = new();
        public Dictionary<string, string> CurrencyNames { get; set; } = new();
        public Dictionary<string, string> CurrencySymbols { get; set; } = new();
        public string LastUpdated { get; set; } = string.Empty;
    }

    public class LiveTickResponse
    {
        public string BaseCurrency { get; set; } = string.Empty;
        public string TargetCurrency { get; set; } = string.Empty;
        public double BidRate { get; set; }
        public double AskRate { get; set; }
        public double MidRate { get; set; }
        public double Spread { get; set; }
        public double ChangePercentage { get; set; }
        public long Timestamp { get; set; }
    }

    public static class CurrencyMetadata
    {
        public static readonly Dictionary<string, string> Names = new()
        {
            { "USD", "US Dollar" },
            { "EUR", "Euro" },
            { "GBP", "British Pound" },
            { "INR", "Indian Rupee" },
            { "AUD", "Australian Dollar" },
            { "CAD", "Canadian Dollar" },
            { "CHF", "Swiss Franc" },
            { "JPY", "Japanese Yen" },
            { "CNY", "Chinese Yuan" },
            { "NZD", "New Zealand Dollar" },
            { "SGD", "Singapore Dollar" },
            { "HKD", "Hong Kong Dollar" },
            { "SEK", "Swedish Krona" },
            { "KRW", "South Korean Won" },
            { "NOK", "Norwegian Krone" },
            { "MXN", "Mexican Peso" },
            { "RUB", "Russian Ruble" },
            { "ZAR", "South African Rand" },
            { "TRY", "Turkish Lira" },
            { "BRL", "Brazilian Real" },
            { "TWD", "New Taiwan Dollar" },
            { "DKK", "Danish Krone" },
            { "PLN", "Polish Zloty" },
            { "THB", "Thai Baht" },
            { "IDR", "Indonesian Rupiah" },
            { "HUF", "Hungarian Forint" },
            { "CZK", "Czech Koruna" },
            { "ILS", "Israeli New Shekel" },
            { "CLP", "Chilean Peso" },
            { "PHP", "Philippine Peso" },
            { "AED", "UAE Dirham" },
            { "COP", "Colombian Peso" },
            { "SAR", "Saudi Riyal" },
            { "MYR", "Malaysian Ringgit" },
            { "RON", "Romanian Leu" },
            { "ARS", "Argentine Peso" },
            { "PKR", "Pakistani Rupee" },
            { "EGP", "Egyptian Pound" },
            { "VND", "Vietnamese Dong" },
            { "UAH", "Ukrainian Hryvnia" },
            { "KWD", "Kuwaiti Dinar" },
            { "QAR", "Qatari Rial" },
            { "BDT", "Bangladeshi Taka" }
        };

        public static readonly Dictionary<string, string> Symbols = new()
        {
            { "USD", "$" },
            { "EUR", "€" },
            { "GBP", "£" },
            { "INR", "₹" },
            { "AUD", "A$" },
            { "CAD", "C$" },
            { "CHF", "CHF" },
            { "JPY", "¥" },
            { "CNY", "¥" },
            { "NZD", "NZ$" },
            { "SGD", "S$" },
            { "HKD", "HK$" },
            { "SEK", "kr" },
            { "KRW", "₩" },
            { "NOK", "kr" },
            { "MXN", "$" },
            { "RUB", "₽" },
            { "ZAR", "R" },
            { "TRY", "₺" },
            { "BRL", "R$" },
            { "TWD", "NT$" },
            { "DKK", "kr" },
            { "PLN", "zł" },
            { "THB", "฿" },
            { "IDR", "Rp" },
            { "HUF", "Ft" },
            { "CZK", "Kč" },
            { "ILS", "₪" },
            { "CLP", "$" },
            { "PHP", "₱" },
            { "AED", "د.إ" },
            { "COP", "$" },
            { "SAR", "ر.س" },
            { "MYR", "RM" },
            { "RON", "lei" },
            { "ARS", "$" },
            { "PKR", "₨" },
            { "EGP", "E£" },
            { "VND", "₫" },
            { "UAH", "₴" },
            { "KWD", "د.ك" },
            { "QAR", "ر.ق" },
            { "BDT", "৳" }
        };
    }
}
