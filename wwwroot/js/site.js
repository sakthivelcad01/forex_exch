// Client-side JavaScript for Global FX Live Dashboard

$(document).ready(function () {
    // -------------------------------------------------------------
    // 1. Initial State & Configuration
    // -------------------------------------------------------------
    let state = {
        baseCurrency: window.initialForexData ? window.initialForexData.baseCurrency : 'USD',
        targetCurrency: window.initialForexData ? window.initialForexData.targetCurrency : 'INR',
        rates: window.initialForexData ? window.initialForexData.rates : {},
        names: window.initialForexData ? window.initialForexData.currencyNames : {},
        symbols: window.initialForexData ? window.initialForexData.currencySymbols : {},
        selectingFor: 'base', // 'base' or 'target'
        tickHistory: [],
        maxHistoryPoints: 20
    };

    let tickInterval = null;

    // Initialize inputs and labels
    updateCurrencyUIs();
    recalculateFromBase();
    initializeTheme();
    startLiveFeed();

    // -------------------------------------------------------------
    // 2. Dual Calculations (Interactive Inputs)
    // -------------------------------------------------------------
    $('#base-amount').on('input', function () {
        recalculateFromBase();
    });

    $('#target-amount').on('input', function () {
        recalculateFromTarget();
    });

    function getRate() {
        if (state.baseCurrency === state.targetCurrency) return 1.0;
        return state.rates[state.targetCurrency] || 1.0;
    }

    function recalculateFromBase() {
        let baseVal = parseFloat($('#base-amount').val());
        if (isNaN(baseVal) || baseVal < 0) {
            $('#target-amount').val('');
            return;
        }
        let rate = getRate();
        let targetVal = baseVal * rate;
        
        // Format based on value size
        let decimalPlaces = targetVal < 1 ? 6 : 4;
        $('#target-amount').val(targetVal.toFixed(decimalPlaces));
    }

    function recalculateFromTarget() {
        let targetVal = parseFloat($('#target-amount').val());
        if (isNaN(targetVal) || targetVal < 0) {
            $('#base-amount').val('');
            return;
        }
        let rate = getRate();
        let baseVal = targetVal / rate;
        
        let decimalPlaces = baseVal < 1 ? 6 : 4;
        $('#base-amount').val(baseVal.toFixed(decimalPlaces));
    }

    // -------------------------------------------------------------
    // 3. Currency Selection Modal & Search
    // -------------------------------------------------------------
    const modal = $('#currency-search-modal');

    $('#base-currency-trigger').on('click', function () {
        state.selectingFor = 'base';
        openModal();
    });

    $('#target-currency-trigger').on('click', function () {
        state.selectingFor = 'target';
        openModal();
    });

    $('#modal-close-btn, #currency-search-modal').on('click', function (e) {
        if (e.target === this || e.target.id === 'modal-close-btn') {
            closeModal();
        }
    });

    // Prevent closing when clicking card itself
    $('.modal-content-card').on('click', function (e) {
        e.stopPropagation();
    });

    function openModal() {
        modal.addClass('active');
        $('#modal-search-input').val('').focus();
        filterModalCurrencies('');
    }

    function closeModal() {
        modal.removeClass('active');
    }

    // Modal Live search filter
    $('#modal-search-input').on('input', function () {
        let query = $(this).val().toLowerCase().trim();
        filterModalCurrencies(query);
    });

    function filterModalCurrencies(query) {
        $('.currency-list-item').each(function () {
            let code = $(this).data('code').toLowerCase();
            let name = $(this).data('name').toLowerCase();
            if (code.includes(query) || name.includes(query)) {
                $(this).removeClass('d-none');
            } else {
                $(this).addClass('d-none');
            }
        });
    }

    // Select currency item click
    $('.currency-list-item').on('click', function () {
        let selectedCode = $(this).data('code');
        closeModal();
        selectCurrency(selectedCode);
    });

    async function selectCurrency(code) {
        if (state.selectingFor === 'base') {
            if (code === state.targetCurrency) {
                // Swap if they match
                swapCurrencies();
            } else {
                state.baseCurrency = code;
                await fetchNewRates(code);
            }
        } else {
            if (code === state.baseCurrency) {
                // Swap if they match
                swapCurrencies();
            } else {
                state.targetCurrency = code;
                state.tickHistory = []; // Reset chart history
                updateCurrencyUIs();
                recalculateFromBase();
                triggerLiveTickForce();
            }
        }
    }

    // Swap button click
    $('#swap-currencies-btn').on('click', function () {
        swapCurrencies();
    });

    async function swapCurrencies() {
        let oldBase = state.baseCurrency;
        state.baseCurrency = state.targetCurrency;
        state.targetCurrency = oldBase;
        state.tickHistory = []; // Reset history
        
        updateCurrencyUIs();
        await fetchNewRates(state.baseCurrency);
    }

    // Fetch rates via AJAX
    async function fetchNewRates(baseCode) {
        // Show loading state
        $('#exchange-rate-text').html('<span class="spinner-border spinner-border-sm text-primary" role="status"></span> Updating...');
        
        try {
            const response = await $.getJSON(`/Home/GetRates?baseCurrency=${baseCode}`);
            if (response.success) {
                state.rates = response.rates;
                updateCurrencyUIs();
                recalculateFromBase();
                updateRatesGrid();
                
                // Reset/Force dynamic ticks
                triggerLiveTickForce();
            } else {
                alert('Error fetching exchange rates. Falling back to cached local rates.');
            }
        } catch (err) {
            console.error('AJAX error fetching rates:', err);
        }
    }

    function updateCurrencyUIs() {
        // Update triggering labels
        $('#base-currency-trigger .trigger-code').text(state.baseCurrency);
        $('#target-currency-trigger .trigger-code').text(state.targetCurrency);
        
        // Update Grid descriptions
        $('#grid-base-code').text(state.baseCurrency);
        
        // Hide selected base item from grid
        $(`.currency-grid-item`).removeClass('d-none');
        $(`.currency-grid-item[data-currency="${state.baseCurrency}"]`).addClass('d-none');
    }

    function updateRatesGrid() {
        $(`.currency-grid-item`).each(function () {
            let code = $(this).data('currency');
            let rate = state.rates[code];
            if (rate !== undefined) {
                let symbol = state.symbols[code] || '';
                
                // Check if rate changed up/down to flash
                let oldRate = parseFloat($(this).find('.grid-item-rate').attr('data-raw-rate')) || rate;
                $(this).find('.grid-item-rate')
                    .attr('data-raw-rate', rate)
                    .text(`${symbol}${rate.toFixed(4)}`);
                
                $(this).find('.grid-item-formula').text(`1 ${state.baseCurrency} = ${symbol}${rate.toFixed(2)}`);

                if (rate > oldRate) {
                    flashElement($(this), 'up');
                } else if (rate < oldRate) {
                    flashElement($(this), 'down');
                }
            }
        });
    }

    // Helper to flash green or red on tick
    function flashElement(el, direction) {
        let flashClass = direction === 'up' ? 'tick-flash-up' : 'tick-flash-down';
        el.addClass(flashClass);
        setTimeout(() => {
            el.removeClass(flashClass);
        }, 1200);
    }

    // -------------------------------------------------------------
    // 4. Grid Search / Filter
    // -------------------------------------------------------------
    $('#grid-search').on('input', function () {
        let query = $(this).val().toLowerCase().trim();
        $('.currency-grid-item').each(function () {
            // Respect baseCurrency hiding
            let isBase = $(this).data('currency') === state.baseCurrency;
            if (isBase) {
                $(this).addClass('d-none');
                return;
            }

            let code = $(this).data('currency').toLowerCase();
            let name = $(this).data('name').toLowerCase();
            if (code.includes(query) || name.includes(query)) {
                $(this).removeClass('d-none');
            } else {
                $(this).addClass('d-none');
            }
        });
    });

    // -------------------------------------------------------------
    // 5. Live Pricing & Sparklines
    // -------------------------------------------------------------
    let lastMidRate = null;

    function startLiveFeed() {
        if (tickInterval) clearInterval(tickInterval);
        
        // Execute immediately
        fetchTick();
        
        // Setup interval for every 3 seconds
        tickInterval = setInterval(fetchTick, 3000);
        
        // Also setup a secondary visual feed generator for random currencies in the background
        // to make the grid look highly active
        setInterval(generateBackgroundGridTicks, 2000);
    }

    function triggerLiveTickForce() {
        lastMidRate = null;
        fetchTick();
    }

    async function fetchTick() {
        try {
            const tick = await $.getJSON(`/Home/GetLiveTicks?baseCurrency=${state.baseCurrency}&targetCurrency=${state.targetCurrency}`);
            if (tick.bidRate) {
                // Update converter stats
                $('#feed-bid').text(tick.bidRate.toFixed(5));
                $('#feed-ask').text(tick.askRate.toFixed(5));
                $('#feed-spread').text(tick.spread.toFixed(5));
                
                let changeStr = tick.changePercentage >= 0 ? `+${tick.changePercentage.toFixed(3)}%` : `${tick.changePercentage.toFixed(3)}%`;
                let changeEl = $('#feed-change');
                changeEl.text(changeStr);
                if (tick.changePercentage >= 0) {
                    changeEl.removeClass('text-danger').addClass('text-success');
                } else {
                    changeEl.removeClass('text-success').addClass('text-danger');
                }

                // Update center rate display
                let symbol = state.symbols[state.targetCurrency] || '';
                let rateValStr = tick.midRate.toFixed(4);
                $('#exchange-rate-text').html(`1 ${state.baseCurrency} = ~<span id="rate-value">${symbol}${rateValStr}</span> ${state.targetCurrency}`);
                
                // Let's flash the container
                let rateContainer = $('#exchange-rate-text');
                if (lastMidRate !== null) {
                    if (tick.midRate > lastMidRate) {
                        flashElement(rateContainer, 'up');
                    } else if (tick.midRate < lastMidRate) {
                        flashElement(rateContainer, 'down');
                    }
                }
                
                // Record history for sparkline
                state.tickHistory.push(tick.midRate);
                if (state.tickHistory.length > state.maxHistoryPoints) {
                    state.tickHistory.shift();
                }
                
                drawSparkline();
                lastMidRate = tick.midRate;

                // Keep rates table updated locally
                state.rates[state.targetCurrency] = tick.midRate;
                
                // Update the grid rate for this specific pair
                let targetCard = $(`.currency-grid-item[data-currency="${state.targetCurrency}"]`);
                if (targetCard.length > 0) {
                    let oldCardRate = parseFloat(targetCard.find('.grid-item-rate').attr('data-raw-rate')) || tick.midRate;
                    targetCard.find('.grid-item-rate')
                        .attr('data-raw-rate', tick.midRate)
                        .text(`${symbol}${tick.midRate.toFixed(4)}`);
                    targetCard.find('.grid-item-formula').text(`1 ${state.baseCurrency} = ${symbol}${tick.midRate.toFixed(2)}`);

                    if (tick.midRate > oldCardRate) {
                        flashElement(targetCard, 'up');
                    } else if (tick.midRate < oldCardRate) {
                        flashElement(targetCard, 'down');
                    }
                }

                // Re-trigger calculation if amounts are present
                recalculateFromBase();

                // Update timestamp
                let dateStr = new Date(tick.timestamp).toLocaleTimeString();
                $('#live-tick-indicator span').text(`Live pricing tick: ${dateStr}`);
            }
        } catch (err) {
            console.warn('Failed to fetch tick:', err);
        }
    }

    function drawSparkline() {
        let history = state.tickHistory;
        if (history.length < 2) {
            // Prefill with baseline rate
            let currentRate = getRate();
            for (let i = 0; i < 10; i++) {
                // Add minor random noise
                let noise = (Math.random() * 2 - 1) * 0.001;
                history.unshift(currentRate * (1 + noise));
            }
        }

        let svg = $('#sparkline-svg');
        let path = $('#sparkline-path');
        
        let width = 100;
        let height = 30;
        
        let min = Math.min(...history);
        let max = Math.max(...history);
        let range = max - min;
        
        // Prevent flat line error
        if (range === 0) {
            min -= 0.01;
            max += 0.01;
            range = 0.02;
        }

        let points = [];
        for (let i = 0; i < history.length; i++) {
            let x = (i / (history.length - 1)) * width;
            // Map rates to height: small margin of 2px top and bottom
            let y = height - (2 + ((history[i] - min) / range) * (height - 4));
            points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        }

        let dAttr = `M ${points.join(' L ')}`;
        path.attr('d', dAttr);

        // Color based on performance (compare last to first)
        if (history[history.length - 1] >= history[0]) {
            svg.css('stroke', 'var(--success)');
            $('#sparkline-status').text('Trending Up').removeClass('text-danger').addClass('text-success');
        } else {
            svg.css('stroke', 'var(--danger)');
            $('#sparkline-status').text('Trending Down').removeClass('text-success').addClass('text-danger');
        }
    }

    // Simulate minor background fluctuations on random grid cards to make the screen feel alive!
    function generateBackgroundGridTicks() {
        let cards = $('.currency-grid-item:not(.d-none)');
        if (cards.length === 0) return;

        // Pick 1-2 random cards to tick
        let randIndex1 = Math.floor(Math.random() * cards.length);
        let cardsToTick = [cards.eq(randIndex1)];
        
        if (cards.length > 5 && Math.random() > 0.5) {
            let randIndex2 = Math.floor(Math.random() * cards.length);
            if (randIndex2 !== randIndex1) {
                cardsToTick.push(cards.eq(randIndex2));
            }
        }

        cardsToTick.forEach(card => {
            let code = card.data('currency');
            // Don't tick the active target currency (it's handled by primary server feed)
            if (code === state.targetCurrency) return;

            let rate = state.rates[code];
            if (!rate) return;

            // Generate tiny fluctuation: +/- 0.008%
            let fluctuation = (Math.random() * 2 - 1) * 0.00008;
            let newRate = rate * (1 + fluctuation);
            state.rates[code] = newRate;

            let symbol = state.symbols[code] || '';
            card.find('.grid-item-rate')
                .attr('data-raw-rate', newRate)
                .text(`${symbol}${newRate.toFixed(4)}`);
            card.find('.grid-item-formula').text(`1 ${state.baseCurrency} = ${symbol}${newRate.toFixed(2)}`);

            if (newRate > rate) {
                flashElement(card, 'up');
            } else {
                flashElement(card, 'down');
            }
        });
    }

    // -------------------------------------------------------------
    // 6. Theme Toggle (Light / Dark)
    // -------------------------------------------------------------
    const themeBtn = $('#theme-toggle');

    themeBtn.on('click', function () {
        if ($('body').hasClass('dark-theme')) {
            setTheme('light');
        } else {
            setTheme('dark');
        }
    });

    function initializeTheme() {
        let savedTheme = localStorage.getItem('fx-theme');
        if (savedTheme === 'light') {
            setTheme('light');
        } else {
            setTheme('dark'); // default
        }
    }

    function setTheme(theme) {
        if (theme === 'light') {
            $('body').removeClass('dark-theme').addClass('light-theme');
            localStorage.setItem('fx-theme', 'light');
        } else {
            $('body').removeClass('light-theme').addClass('dark-theme');
            localStorage.setItem('fx-theme', 'dark');
        }
    }
});
