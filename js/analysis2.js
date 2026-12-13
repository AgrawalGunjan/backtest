// Analysis 2 - Risk Analysis and Volatility Metrics

// Global variables
let loadedStocks = [];
let currentRiskData = null;

// Chart instances
let riskReturnChart = null;
let volatilityChart = null;
let drawdownChart = null;

// Initialize the risk analysis page
async function initializeRiskAnalysis() {
    try {
        // Initialize charts
        initializeRiskCharts();
        
        // Initialize filters with callback - reusing the same filter module!
        await initializeFilters('filters-container', handleRiskFilterChange);
        
        console.log('Risk analysis page initialized successfully');
    } catch (error) {
        console.error('Error initializing risk analysis:', error);
        showError(`Failed to initialize risk analysis: ${error.message}`);
    }
}

// Initialize risk-specific charts
function initializeRiskCharts() {
    // Risk vs Return Scatter Plot
    const riskReturnCtx = document.getElementById('risk-return-chart');
    if (riskReturnCtx) {
        riskReturnChart = new Chart(riskReturnCtx, {
            type: 'scatter',
            data: { datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Risk (Standard Deviation %)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Annualized Return (%)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'Risk vs Return Analysis'
                    }
                }
            }
        });
    }

    // Volatility Chart
    const volatilityCtx = document.getElementById('volatility-chart');
    if (volatilityCtx) {
        volatilityChart = new Chart(volatilityCtx, {
            type: 'bar',
            data: { datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Stocks'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Volatility (%)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'Volatility Comparison'
                    }
                }
            }
        });
    }

    // Drawdown Chart
    const drawdownCtx = document.getElementById('drawdown-chart');
    if (drawdownCtx) {
        drawdownChart = new Chart(drawdownCtx, {
            type: 'line',
            data: { datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: 'month'
                        },
                        title: {
                            display: true,
                            text: 'Date'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Drawdown (%)'
                        },
                        max: 0
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'Maximum Drawdown Over Time'
                    }
                }
            }
        });
    }
}

// Handle filter changes for risk analysis
async function handleRiskFilterChange(filters) {
    try {
        showLoading();
        console.log('Applying risk analysis filters:', filters);
        
        // Load stock data - reusing the same data loader!
        loadedStocks = await loadStockDataForRiskAnalysis(filters.stocks);
        
        // Update date range inputs
        updateDateRangeInputs(loadedStocks);
        
        // Filter data based on date range
        const filteredStocks = loadedStocks.map(stock => ({
            ...stock,
            data: getFilteredData(stock.data, filters.startDate, filters.endDate)
        }));
        
        // Calculate risk metrics
        const riskMetrics = calculateRiskMetrics(filteredStocks, filters.interval);
        
        // Calculate drawdown data
        const drawdownData = calculateDrawdownData(filteredStocks);
        
        // Store current analysis data
        currentRiskData = {
            stocksData: filteredStocks,
            riskMetrics: riskMetrics,
            drawdownData: drawdownData,
            filters: filters
        };
        
        // Update charts and statistics
        updateRiskReturnChart(riskMetrics);
        updateVolatilityChart(riskMetrics);
        updateDrawdownChart(drawdownData);
        updateRiskStatistics(riskMetrics);
        
        hideLoading();
        
    } catch (error) {
        console.error('Error in risk analysis:', error);
        showError(`Risk analysis failed: ${error.message}`);
    }
}

// Load stock data for risk analysis (reusing existing function)
async function loadStockDataForRiskAnalysis(stocks) {
    const loadedStocks = [];
    
    for (const stock of stocks) {
        try {
            const data = await loadStockData(stock); // Reusing from dataLoader.js!
            loadedStocks.push({
                ...stock,
                data: data
            });
        } catch (error) {
            console.error(`Failed to load data for ${stock.name}:`, error);
        }
    }
    
    return loadedStocks;
}

// Calculate risk metrics
function calculateRiskMetrics(stocks, interval) {
    return stocks.map(stock => {
        if (!stock.data || stock.data.length < 2) {
            return {
                name: stock.name,
                returns: [],
                volatility: 0,
                annualizedReturn: 0,
                sharpeRatio: 0,
                maxDrawdown: 0,
                calmarRatio: 0
            };
        }

        // Calculate returns using existing function
        const returns = calculateReturnsForStock(stock.data, interval);
        
        if (returns.length === 0) {
            return {
                name: stock.name,
                returns: [],
                volatility: 0,
                annualizedReturn: 0,
                sharpeRatio: 0,
                maxDrawdown: 0,
                calmarRatio: 0
            };
        }

        // Calculate metrics
        const avgReturn = returns.reduce((sum, ret) => sum + ret, 0) / returns.length;
        const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - avgReturn, 2), 0) / returns.length;
        const volatility = Math.sqrt(variance);
        
        // Annualized calculations
        let periodsPerYear = getPeriodsPerYear(interval);
        const annualizedReturn = avgReturn * periodsPerYear;
        const annualizedVolatility = volatility * Math.sqrt(periodsPerYear);
        
        // Sharpe ratio (assuming 5% risk-free rate)
        const riskFreeRate = 5;
        const sharpeRatio = annualizedVolatility > 0 ? (annualizedReturn - riskFreeRate) / annualizedVolatility : 0;
        
        // Maximum drawdown
        const maxDrawdown = calculateMaxDrawdown(stock.data);
        
        // Calmar ratio
        const calmarRatio = maxDrawdown < 0 ? annualizedReturn / Math.abs(maxDrawdown) : 0;

        return {
            name: stock.name,
            returns: returns,
            volatility: annualizedVolatility,
            annualizedReturn: annualizedReturn,
            sharpeRatio: sharpeRatio,
            maxDrawdown: maxDrawdown,
            calmarRatio: calmarRatio
        };
    });
}

// Calculate returns for a single stock: consecutive periods, end dates from js/utils.js
function calculateReturnsForStock(data, interval) {
    if (!data || data.length < 2) {
        return [];
    }
    
    const returns = [];
    let i = 0;
    
    while (i < data.length) {
        const startDate = data[i].date;
        const targetEndDate = getTargetEndDate(startDate, interval);
        const nearestEnd = findNearestEndDate(data, targetEndDate, i);
        
        if (nearestEnd.index !== -1) {
            const startPrice = data[i].close;
            const endPrice = data[nearestEnd.index].close;
            const returnPercent = ((endPrice - startPrice) / startPrice) * 100;
            
            returns.push(returnPercent);
            i = nearestEnd.index;
        } else {
            break;
        }
    }
    
    return returns;
}

// Get periods per year for different intervals
function getPeriodsPerYear(interval) {
    switch(interval) {
        case 'daily': return 252;
        case 'weekly': return 52;
        case 'monthly': return 12;
        case 'yearly': return 1;
        case '3yearly': return 1/3;
        case '5yearly': return 1/5;
        case '10yearly': return 1/10;
        default: return 12;
    }
}

// Calculate maximum drawdown
function calculateMaxDrawdown(data) {
    if (!data || data.length < 2) return 0;
    
    let peak = data[0].close;
    let maxDrawdown = 0;
    
    for (const point of data) {
        if (point.close > peak) {
            peak = point.close;
        }
        const drawdown = ((point.close - peak) / peak) * 100;
        if (drawdown < maxDrawdown) {
            maxDrawdown = drawdown;
        }
    }
    
    return maxDrawdown;
}

// Calculate drawdown data for chart
function calculateDrawdownData(stocks) {
    return stocks.map(stock => {
        if (!stock.data || stock.data.length < 2) {
            return { name: stock.name, drawdowns: [] };
        }
        
        let peak = stock.data[0].close;
        const drawdowns = [];
        
        for (const point of stock.data) {
            if (point.close > peak) {
                peak = point.close;
            }
            const drawdown = ((point.close - peak) / peak) * 100;
            drawdowns.push({
                x: point.date,
                y: drawdown
            });
        }
        
        return {
            name: stock.name,
            drawdowns: drawdowns
        };
    });
}

// Update risk vs return chart
function updateRiskReturnChart(riskMetrics) {
    if (!riskReturnChart) return;

    const datasets = riskMetrics.map((stock, index) => ({
        label: stock.name,
        data: [{
            x: stock.volatility,
            y: stock.annualizedReturn
        }],
        backgroundColor: `hsl(${index * 360 / riskMetrics.length}, 70%, 60%)`,
        borderColor: `hsl(${index * 360 / riskMetrics.length}, 70%, 50%)`,
        pointRadius: 8,
        pointHoverRadius: 10
    }));

    riskReturnChart.data.datasets = datasets;
    riskReturnChart.update();
}

// Update volatility chart
function updateVolatilityChart(riskMetrics) {
    if (!volatilityChart) return;

    const labels = riskMetrics.map(stock => stock.name);
    const data = riskMetrics.map(stock => stock.volatility);

    volatilityChart.data = {
        labels: labels,
        datasets: [{
            label: 'Annualized Volatility (%)',
            data: data,
            backgroundColor: data.map((_, index) => 
                `hsla(${index * 360 / data.length}, 70%, 60%, 0.7)`
            ),
            borderColor: data.map((_, index) => 
                `hsl(${index * 360 / data.length}, 70%, 50%)`
            ),
            borderWidth: 2
        }]
    };
    
    volatilityChart.update();
}

// Update drawdown chart
function updateDrawdownChart(drawdownData) {
    if (!drawdownChart) return;

    const datasets = drawdownData.map((stock, index) => ({
        label: stock.name,
        data: stock.drawdowns,
        borderColor: `hsl(${index * 360 / drawdownData.length}, 70%, 50%)`,
        backgroundColor: `hsla(${index * 360 / drawdownData.length}, 70%, 60%, 0.1)`,
        fill: true,
        tension: 0.1
    }));

    drawdownChart.data.datasets = datasets;
    drawdownChart.update();
}

// Update risk statistics table with sophisticated design
function updateRiskStatistics(riskMetrics) {
    const statsContainer = document.getElementById('risk-stats-table');
    if (!statsContainer) return;

    if (riskMetrics.length === 0) {
        statsContainer.innerHTML = '<div class="no-data">No data available for risk statistics</div>';
        return;
    }

    // Create table header
    const headerRow = `
        <tr>
            <th class="metric-header">Risk Metric</th>
            ${riskMetrics.map(stock => `<th class="stock-header">${stock.name}</th>`).join('')}
        </tr>
    `;

    // Define risk metrics with their properties
    const metrics = [
        {
            label: 'Annualized Return (%)',
            getValue: (stock) => stock.annualizedReturn.toFixed(2),
            getClass: (stock) => stock.annualizedReturn >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Volatility (%)',
            getValue: (stock) => stock.volatility.toFixed(2),
            getClass: () => ''
        },
        {
            label: 'Sharpe Ratio',
            getValue: (stock) => stock.sharpeRatio.toFixed(3),
            getClass: (stock) => stock.sharpeRatio >= 1.0 ? 'positive' : stock.sharpeRatio >= 0.5 ? '' : 'negative'
        },
        {
            label: 'Max Drawdown (%)',
            getValue: (stock) => stock.maxDrawdown.toFixed(2),
            getClass: (stock) => stock.maxDrawdown >= -10 ? '' : stock.maxDrawdown >= -20 ? 'negative' : 'negative'
        },
        {
            label: 'Calmar Ratio',
            getValue: (stock) => stock.calmarRatio.toFixed(3),
            getClass: (stock) => stock.calmarRatio >= 0.5 ? 'positive' : stock.calmarRatio >= 0.2 ? '' : 'negative'
        },
        {
            label: 'Risk-Adjusted Return',
            getValue: (stock) => {
                const riskAdjusted = stock.annualizedReturn / Math.max(stock.volatility, 0.1);
                return riskAdjusted.toFixed(3);
            },
            getClass: (stock) => {
                const riskAdjusted = stock.annualizedReturn / Math.max(stock.volatility, 0.1);
                return riskAdjusted >= 0.5 ? 'positive' : riskAdjusted >= 0.2 ? '' : 'negative';
            }
        },
        {
            label: 'Best Stock (Sharpe)',
            getValue: (stock, allStocks) => {
                const bestSharpe = Math.max(...allStocks.map(s => s.sharpeRatio));
                return stock.sharpeRatio === bestSharpe ? '★ Best' : '';
            },
            getClass: (stock, allStocks) => {
                const bestSharpe = Math.max(...allStocks.map(s => s.sharpeRatio));
                return stock.sharpeRatio === bestSharpe ? 'highlight' : '';
            }
        },
        {
            label: 'Risk Category',
            getValue: (stock) => {
                if (stock.volatility <= 15) return 'Low Risk';
                if (stock.volatility <= 25) return 'Medium Risk';
                return 'High Risk';
            },
            getClass: (stock) => {
                if (stock.volatility <= 15) return 'positive';
                if (stock.volatility <= 25) return '';
                return 'negative';
            }
        }
    ];

    // Create table rows for each metric
    const tableRows = metrics.map(metric => `
        <tr>
            <td class="metric-label">${metric.label}</td>
            ${riskMetrics.map(stock => `
                <td class="metric-value ${metric.getClass(stock, riskMetrics)}">${metric.getValue(stock, riskMetrics)}</td>
            `).join('')}
        </tr>
    `).join('');

    const tableHtml = `
        <div class="stats-table-container">
            <table class="stats-comparison-table">
                <thead>
                    ${headerRow}
                </thead>
                <tbody>
                    ${tableRows}
                </tbody>
            </table>
        </div>
    `;
    
    statsContainer.innerHTML = tableHtml;
}

// Export risk data functionality
function exportRiskData() {
    if (!currentRiskData) {
        alert('No data to export. Please run a risk analysis first.');
        return;
    }
    
    // Create CSV content for risk metrics
    let csv = 'Stock,Annualized Return (%),Volatility (%),Sharpe Ratio,Max Drawdown (%),Calmar Ratio\n';
    
    currentRiskData.riskMetrics.forEach(stock => {
        csv += `${stock.name},${stock.annualizedReturn.toFixed(2)},${stock.volatility.toFixed(2)},${stock.sharpeRatio.toFixed(2)},${stock.maxDrawdown.toFixed(2)},${stock.calmarRatio.toFixed(2)}\n`;
    });
    
    // Create download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `risk_analysis_${currentRiskData.filters.interval}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
}

// Add export button
function addRiskExportButton() {
    const exportBtn = document.createElement('button');
    exportBtn.id = 'export-risk-btn';
    exportBtn.textContent = 'Export Risk Data as CSV';
    exportBtn.className = 'export-btn';
    exportBtn.onclick = exportRiskData;
    
    const filtersContainer = document.getElementById('filters-container');
    if (filtersContainer) {
        filtersContainer.appendChild(exportBtn);
    }
}

// Cleanup function
function destroyRiskCharts() {
    if (riskReturnChart) {
        riskReturnChart.destroy();
        riskReturnChart = null;
    }
    if (volatilityChart) {
        volatilityChart.destroy();
        volatilityChart = null;
    }
    if (drawdownChart) {
        drawdownChart.destroy();
        drawdownChart = null;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeRiskAnalysis();
    addRiskExportButton();
});

// Cleanup on page unload
window.addEventListener('beforeunload', function() {
    destroyRiskCharts();
});

// Export functions for use in other modules or testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeRiskAnalysis,
        calculateRiskMetrics,
        calculateMaxDrawdown,
        exportRiskData
    };
} 