using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using forex_exchange.Models;
using forex_exchange.Services;

namespace forex_exchange.Controllers
{
    public class HomeController : Controller
    {
        private readonly IExchangeRateService _exchangeRateService;
        private readonly ILogger<HomeController> _logger;

        public HomeController(IExchangeRateService exchangeRateService, ILogger<HomeController> logger)
        {
            _exchangeRateService = exchangeRateService;
            _logger = logger;
        }

        public async Task<IActionResult> Index()
        {
            var baseCurrency = "USD";
            var targetCurrency = "INR";
            
            var ratesResponse = await _exchangeRateService.GetRatesAsync(baseCurrency);
            
            double targetRate = 96.0; // Default fallback rate
            if (ratesResponse.Rates.TryGetValue(targetCurrency, out double rate))
            {
                targetRate = rate;
            }

            var model = new ForexDashboardViewModel
            {
                BaseCurrency = baseCurrency,
                TargetCurrency = targetCurrency,
                BaseAmount = 1.0,
                TargetAmount = targetRate,
                Rates = ratesResponse.Rates,
                CurrencyNames = _exchangeRateService.GetCurrencyNames(),
                CurrencySymbols = _exchangeRateService.GetCurrencySymbols(),
                LastUpdated = ratesResponse.TimeLastUpdateUtc
            };

            return View(model);
        }

        [HttpGet]
        public async Task<IActionResult> GetRates(string baseCurrency)
        {
            try
            {
                var ratesResponse = await _exchangeRateService.GetRatesAsync(baseCurrency);
                return Json(new
                {
                    success = true,
                    baseCurrency = ratesResponse.BaseCode,
                    lastUpdated = ratesResponse.TimeLastUpdateUtc,
                    rates = ratesResponse.Rates
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting rates for {Base}", baseCurrency);
                return Json(new { success = false, message = "Could not fetch exchange rates." });
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetLiveTicks(string baseCurrency, string targetCurrency)
        {
            try
            {
                var ratesResponse = await _exchangeRateService.GetRatesAsync(baseCurrency);
                
                if (!ratesResponse.Rates.TryGetValue(targetCurrency, out double baseRate))
                {
                    return Json(new { success = false, message = "Currency code not found." });
                }

                // Generate a micro-fluctuation: +/- 0.02%
                var rand = new Random();
                double fluctuationPercent = (rand.NextDouble() * 2 - 1) * 0.0002; 
                double midRate = baseRate * (1 + fluctuationPercent);

                // Add bid-ask spread (around 0.03% to 0.05%)
                double spreadPercent = 0.0003 + (rand.NextDouble() * 0.0002);
                double halfSpread = (midRate * spreadPercent) / 2;
                double bidRate = midRate - halfSpread;
                double askRate = midRate + halfSpread;

                // Overall change from baseline (simulate daily trend change +/- 0.25%)
                double dailyChange = (rand.NextDouble() * 2 - 1) * 0.0025;

                return Json(new LiveTickResponse
                {
                    BaseCurrency = baseCurrency,
                    TargetCurrency = targetCurrency,
                    BidRate = Math.Round(bidRate, 6),
                    AskRate = Math.Round(askRate, 6),
                    MidRate = Math.Round(midRate, 6),
                    Spread = Math.Round(askRate - bidRate, 6),
                    ChangePercentage = Math.Round(dailyChange * 100, 3),
                    Timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating live ticks for {Base} to {Target}", baseCurrency, targetCurrency);
                return Json(new { success = false, message = "Could not generate ticks." });
            }
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
