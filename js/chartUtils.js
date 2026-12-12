// Chart utilities module

// Chart instances
let priceChart = null;
let returnsChart = null;

// Chart colors
const CHART_COLORS = [
    '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', 
    '#FF9F40', '#FF6384', '#C9CBCF', '#4BC0C0', '#FF6384'
];

// Initialize charts
function initializeCharts() {
    // Initialize price chart
    const priceCtx = document.getElementById('price-chart');
    if (priceCtx) {
        priceChart = new Chart(priceCtx, {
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
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Price'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: false,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Price (Higher Range)'
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'Stock Price Comparison'
                    }
                }
            }
        });
    }

    // Initialize returns distribution chart
    const returnsCtx = document.getElementById('returns-chart');
    if (returnsCtx) {
        returnsChart = new Chart(returnsCtx, {
            type: 'scatter',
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
                            text: 'Returns (%)'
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
                        text: 'Returns Distribution'
                    }
                }
            }
        });
    }
}

// Update price chart with dual y-axis support
function updatePriceChart(stocksData) {
    if (!priceChart) return;

    const datasets = [];
    const averagePrices = [];

    // Calculate average prices for each stock to determine axis assignment
    stocksData.forEach(stock => {
        if (stock.data && stock.data.length > 0) {
            const prices = stock.data.map(d => d.close);
            const avgPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
            averagePrices.push({ stock, avgPrice });
        }
    });

    // Sort by average price to group similar ranges
    averagePrices.sort((a, b) => a.avgPrice - b.avgPrice);

    // Determine if we need dual y-axis (if there's a 10x difference)
    const minAvg = averagePrices[0]?.avgPrice || 0;
    const maxAvg = averagePrices[averagePrices.length - 1]?.avgPrice || 0;
    const useDualAxis = maxAvg / minAvg > 10;

    // Assign stocks to left or right axis
    const midPoint = Math.sqrt(minAvg * maxAvg); // Geometric mean
    
    averagePrices.forEach(({ stock, avgPrice }, index) => {
        if (stock.data && stock.data.length > 0) {
            const useRightAxis = useDualAxis && avgPrice > midPoint;
            
            datasets.push({
                label: stock.name,
                data: stock.data.map(d => ({
                    x: d.date,
                    y: d.close
                })),
                borderColor: CHART_COLORS[index % CHART_COLORS.length],
                backgroundColor: CHART_COLORS[index % CHART_COLORS.length] + '20',
                fill: false,
                tension: 0.1,
                yAxisID: useRightAxis ? 'y1' : 'y'
            });
        }
    });

    // Update chart configuration for dual axis
    priceChart.options.scales.y1.display = useDualAxis;
    
    priceChart.data.datasets = datasets;
    priceChart.update();
}

// Update returns chart
function updateReturnsChart(returnsData, interval) {
    if (!returnsChart) return;

    const datasets = returnsData.map((stock, index) => ({
        label: stock.name,
        data: stock.returns.map((ret, i) => ({
            x: i + 1,
            y: ret
        })),
        borderColor: CHART_COLORS[index % CHART_COLORS.length],
        backgroundColor: CHART_COLORS[index % CHART_COLORS.length] + '20',
        fill: false,
        tension: 0.1
    }));

    returnsChart.data.datasets = datasets;
    returnsChart.options.plugins.title.text = `Returns Distribution`;
    returnsChart.update();
}

// Create statistics table HTML
function createStatsTableHTML(statistics) {
    let html = `
        <table class="stats-table">
            <thead>
                <tr>
                    <th>Stock</th>
                    <th>Total Return (%)</th>
                    <th>Annualized Return (%)</th>
                    <th>Average Return (%)</th>
                    <th>Standard Deviation (%)</th>
                    <th>Best Return (%)</th>
                    <th>Worst Return (%)</th>
                    <th>Positive Periods</th>
                    <th>Total Periods</th>
                </tr>
            </thead>
            <tbody>
    `;

    statistics.forEach(stat => {
        html += `
            <tr>
                <td><strong>${stat.stock}</strong></td>
                <td>${stat.totalReturn.toFixed(2)}%</td>
                <td>${stat.annualizedReturn.toFixed(2)}%</td>
                <td>${stat.averageReturn.toFixed(2)}%</td>
                <td>${stat.standardDeviation.toFixed(2)}%</td>
                <td>${stat.bestReturn.toFixed(2)}%</td>
                <td>${stat.worstReturn.toFixed(2)}%</td>
                <td>${stat.positivePeriods}</td>
                <td>${stat.totalPeriods}</td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    return html;
}

// Update statistics display
function updateStatistics(statistics) {
    const statsContainer = document.getElementById('stats-table');
    if (statsContainer) {
        statsContainer.innerHTML = createStatsTableHTML(statistics);
    }
}

// Destroy existing charts
function destroyCharts() {
    if (priceChart) {
        priceChart.destroy();
        priceChart = null;
    }
    if (returnsChart) {
        returnsChart.destroy();
        returnsChart = null;
    }
}

// Resize charts
function resizeCharts() {
    if (priceChart) {
        priceChart.resize();
    }
    if (returnsChart) {
        returnsChart.resize();
    }
}

// Export chart data as CSV
function exportChartsAsCSV(stocksData, returnsData, interval) {
    let csv = 'Date';
    
    // Add stock names as headers
    stocksData.forEach(stock => {
        csv += `,${stock.name}`;
    });
    csv += '\n';
    
    // Find all unique dates
    const allDates = new Set();
    stocksData.forEach(stock => {
        if (stock.data) {
            stock.data.forEach(item => {
                allDates.add(item.date.toDateString());
            });
        }
    });
    
    // Sort dates
    const sortedDates = Array.from(allDates).sort((a, b) => new Date(a) - new Date(b));
    
    // Add data rows
    sortedDates.forEach(dateStr => {
        const date = new Date(dateStr);
        csv += date.toISOString().split('T')[0];
        
        stocksData.forEach(stock => {
            const dataPoint = stock.data ? stock.data.find(item => 
                item.date.toDateString() === dateStr) : null;
            csv += `,${dataPoint ? dataPoint.close : ''}`;
        });
        csv += '\n';
    });
    
    // Create download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock_analysis_${interval}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
}

// Export functions for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    // Node.js environment
    module.exports = {
        initializeCharts,
        updatePriceChart,
        updateReturnsChart,
        updateStatistics,
        destroyCharts,
        resizeCharts,
        exportChartsAsCSV
    };
} 