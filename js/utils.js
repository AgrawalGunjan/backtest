// Utility functions module

// Analysis configuration for reuse across all analysis pages
const ANALYSIS_CONFIG = {
    // Switch Analysis config
    switch: {
        tradingCost: 0.005,      // 0.5%
        taxRate: 0.125,          // 12.5%
        defaultStartDate: '2005-04-01',
        defaultEndDate: '2025-03-31'
    },
    // Future analysis configs can be added here
    risk: {
        // Risk analysis specific config
    },
    momentum: {
        // Momentum analysis specific config  
    }
};

// Parse different date formats
function parseDate(dateStr) {
    if (dateStr.includes('/')) {
        const parts = dateStr.split('/');
        return new Date(parts[2], parts[0] - 1, parts[1]);
    } else if (dateStr.includes('-')) {
        // Handle formats like "22-Aug-2022", "2022-08-22", or "20-07-2023"
        const parts = dateStr.split('-');
        if (parts.length === 3) {
            // Check if middle part is a month name (like "Aug")
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                              'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const monthIndex = monthNames.indexOf(parts[1]);
            if (monthIndex !== -1) {
                // Format: dd-MMM-yyyy
                return new Date(parseInt(parts[2]), monthIndex, parseInt(parts[0]));
            } else {
                // Check if it's dd-mm-yyyy format (numeric month)
                const day = parseInt(parts[0]);
                const month = parseInt(parts[1]);
                const year = parseInt(parts[2]);
                
                if (!isNaN(day) && !isNaN(month) && !isNaN(year) && month >= 1 && month <= 12) {
                    // Format: dd-mm-yyyy
                    return new Date(year, month - 1, day);
                } else {
                    // Try standard Date constructor as fallback
                    return new Date(dateStr);
                }
            }
        }
        return new Date(dateStr);
    } else {
        return new Date(dateStr);
    }
}

// Get display name for intervals
function getIntervalDisplayName(interval) {
    const intervalNames = {
        'daily': 'Daily',
        'weekly': 'Weekly', 
        'monthly': 'Monthly',
        'yearly': 'Yearly',
        '3yearly': '3-Year',
        '5yearly': '5-Year',
        '10yearly': '10-Year'
    };
    return intervalNames[interval] || interval;
}

// Calculate target end date based on interval
function getTargetEndDate(startDate, interval) {
    const endDate = new Date(startDate);
    
    switch(interval) {
        case 'daily':
            endDate.setDate(endDate.getDate() + 1);
            break;
        case 'weekly':
            endDate.setDate(endDate.getDate() + 7);
            break;
        case 'monthly':
            endDate.setMonth(endDate.getMonth() + 1);
            break;
        case 'yearly':
            endDate.setFullYear(endDate.getFullYear() + 1);
            break;
        case '3yearly':
            endDate.setFullYear(endDate.getFullYear() + 3);
            break;
        case '5yearly':
            endDate.setFullYear(endDate.getFullYear() + 5);
            break;
        case '10yearly':
            endDate.setFullYear(endDate.getFullYear() + 10);
            break;
        default:
            endDate.setMonth(endDate.getMonth() + 1);
    }
    
    return endDate;
}

// End of a period that starts at data[startIndex] (one rule on every page):
// the last trading day on or before targetEndDate; if no trading day falls inside the period
// (Daily from a Friday or before a holiday), the next trading day.
// Returns { index, date }, index -1 when there is no later data.
function findNearestEndDate(data, targetEndDate, startIndex) {
    let index = startIndex + 1 < data.length ? startIndex + 1 : -1;
    for (let i = startIndex + 2; i < data.length && data[i].date <= targetEndDate; i++) {
        index = i;
    }
    return { index: index, date: index === -1 ? null : data[index].date };
}

// Same rule for a period that starts on startDate; returns the end data point, or null.
function findNearestEndDateInFullData(data, targetEndDate, startDate) {
    const next = data.findIndex(item => item.date > startDate);
    if (next === -1) return null;
    return data[findNearestEndDate(data, targetEndDate, next - 1).index];
}

// Show loading overlay
function showLoading() {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
        loadingOverlay.classList.add('show');
    }
}

// Hide loading overlay
function hideLoading() {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
        loadingOverlay.classList.remove('show');
    }
}

// Show error message
function showError(message) {
    hideLoading();
    const statsTable = document.getElementById('stats-table');
    if (statsTable) {
        statsTable.innerHTML = `
            <div class="error-message">
                <h3>Error</h3>
                <p>${message}</p>
            </div>
        `;
    }
}

// Export functions for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    // Node.js environment
    module.exports = {
        ANALYSIS_CONFIG,
        parseDate,
        getIntervalDisplayName,
        getTargetEndDate,
        findNearestEndDate,
        findNearestEndDateInFullData,
        showLoading,
        hideLoading,
        showError
    };
} 