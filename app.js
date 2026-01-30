// Configuration
const CONFIG = {
    API_URL: 'https://your-backend-url.onrender.com', // Update this with your Render backend URL
    REFRESH_INTERVAL: 60000, // 60 seconds
    POLYMARKET_BASE_URL: 'https://polymarket.com'
};

// State
let refreshTimer = null;
let countdownTimer = null;
let countdownSeconds = 60;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    updateMarketTime();
    setInterval(updateMarketTime, 1000);
    
    // Bind refresh button
    document.getElementById('refreshBtn').addEventListener('click', () => {
        fetchAllData();
        resetCountdown();
    });
    
    // Initial data fetch
    fetchAllData();
    
    // Set up auto-refresh
    startAutoRefresh();
}

function updateMarketTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    const dateString = now.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    document.getElementById('marketTime').textContent = `${dateString} ${timeString} UTC`;
}

function updateStatus(connected, message) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    if (connected) {
        statusDot.classList.add('connected');
        statusText.textContent = message || 'LIVE';
    } else {
        statusDot.classList.remove('connected');
        statusText.textContent = message || 'DISCONNECTED';
    }
}

function updateLastUpdate() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    document.getElementById('lastUpdate').textContent = `LAST UPDATE: ${timeString}`;
}

async function fetchAllData() {
    updateStatus(false, 'FETCHING...');
    
    try {
        await Promise.all([
            fetchWhaleTrades(),
            fetchMarketStats()
        ]);
        
        updateStatus(true, 'LIVE');
        updateLastUpdate();
    } catch (error) {
        console.error('Error fetching data:', error);
        updateStatus(false, 'ERROR');
    }
}

async function fetchWhaleTrades() {
    try {
        const response = await fetch(`${CONFIG.API_URL}/api/whale-trades`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const trades = await response.json();
        renderWhaleTrades(trades);
    } catch (error) {
        console.error('Error fetching whale trades:', error);
        renderError('tradesTableBody', 'FAILED TO LOAD WHALE TRADES. CHECK CONNECTION.');
    }
}

async function fetchMarketStats() {
    try {
        const response = await fetch(`${CONFIG.API_URL}/api/market-stats`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const stats = await response.json();
        renderMarketStats(stats);
    } catch (error) {
        console.error('Error fetching market stats:', error);
        document.getElementById('topMarketsList').innerHTML = '<div class="loading-text">ERROR LOADING STATS</div>';
    }
}

function renderWhaleTrades(trades) {
    const tbody = document.getElementById('tradesTableBody');
    
    if (!trades || trades.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="loading-row">NO WHALE TRANSACTIONS FOUND</td></tr>';
        return;
    }
    
    tbody.innerHTML = trades.map(trade => {
        const timestamp = formatTimestamp(trade.timestamp);
        const accountLink = `${CONFIG.POLYMARKET_BASE_URL}/profile/${trade.account.address}`;
        const marketLink = trade.market.slug 
            ? `${CONFIG.POLYMARKET_BASE_URL}/event/${trade.market.slug}`
            : '#';
        
        const sideClass = trade.side === 'BUY' ? 'side-buy' : 'side-sell';
        const outcome = trade.outcome || trade.side;
        
        return `
            <tr>
                <td class="timestamp-cell">${timestamp}</td>
                <td>
                    <a href="${accountLink}" target="_blank" class="account-cell">${escapeHtml(trade.account.username)}</a>
                </td>
                <td class="money-moved">$${formatNumber(trade.moneyMoved)}</td>
                <td>
                    <a href="${marketLink}" target="_blank" class="market-cell" title="${escapeHtml(trade.market.title)}">
                        ${escapeHtml(trade.market.title)}
                    </a>
                </td>
                <td class="${sideClass}">${outcome}</td>
                <td class="price-cell">${trade.price.toFixed(4)}</td>
                <td class="size-cell">${formatNumber(trade.size)}</td>
                <td class="win-amount">$${formatNumber(trade.potentialWin)}</td>
                <td class="price-cell">${trade.impliedOdds}</td>
            </tr>
        `;
    }).join('');
}

function renderMarketStats(stats) {
    // Update stats
    document.getElementById('totalVolume').textContent = `$${formatNumber(stats.totalVolume)}`;
    document.getElementById('activeMarkets').textContent = stats.activeMarkets;
    
    // Render top markets
    const topMarketsList = document.getElementById('topMarketsList');
    
    if (!stats.topMarkets || stats.topMarkets.length === 0) {
        topMarketsList.innerHTML = '<div class="loading-text">NO DATA</div>';
        return;
    }
    
    topMarketsList.innerHTML = stats.topMarkets.map(market => {
        const marketLink = market.slug 
            ? `${CONFIG.POLYMARKET_BASE_URL}/event/${market.slug}`
            : '#';
        
        return `
            <div class="market-item">
                <a href="${marketLink}" target="_blank" class="market-title">
                    ${escapeHtml(market.title)}
                </a>
                <div class="market-volume">$${formatNumber(market.volume)}</div>
            </div>
        `;
    }).join('');
}

function renderError(elementId, message) {
    const element = document.getElementById(elementId);
    element.innerHTML = `<tr><td colspan="9" class="loading-row">${message}</td></tr>`;
}

function formatTimestamp(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) {
        return 'JUST NOW';
    } else if (diffMins < 60) {
        return `${diffMins}m AGO`;
    } else if (diffMins < 1440) {
        return `${Math.floor(diffMins / 60)}h AGO`;
    } else {
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    }
}

function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(2) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(2) + 'K';
    } else {
        return num.toFixed(2);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function startAutoRefresh() {
    // Clear existing timers
    if (refreshTimer) clearInterval(refreshTimer);
    if (countdownTimer) clearInterval(countdownTimer);
    
    // Start refresh timer
    refreshTimer = setInterval(() => {
        fetchAllData();
        resetCountdown();
    }, CONFIG.REFRESH_INTERVAL);
    
    // Start countdown timer
    startCountdown();
}

function startCountdown() {
    countdownSeconds = 60;
    updateCountdown();
    
    countdownTimer = setInterval(() => {
        countdownSeconds--;
        updateCountdown();
        
        if (countdownSeconds <= 0) {
            countdownSeconds = 60;
        }
    }, 1000);
}

function resetCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    startCountdown();
}

function updateCountdown() {
    document.getElementById('countdown').textContent = countdownSeconds;
}
