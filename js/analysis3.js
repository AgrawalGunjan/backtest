// Analysis 3 - Tracking Error Analysis

// Global variables
let availableStocks = [];
let selectedStocks = [];
let loadedStocksData = [];
let currentTrackingData = null;
let differencesChart = null; // Chart for return differences
let priceChart = null; // Chart for price comparison
let returnsChart = null; // Chart for returns comparison

// DOM elements
let stocksSelect, stocksDropdown, benchmarkSelect, intervalSelect;
let dateFromInput, dateToInput, analyzeTrackingBtn;
let loadingOverlay, trackingResults, trackingStatsTable;

// Initialize the tracking error analysis page
async function initializeTrackingErrorAnalysis() {
    try {
        console.log('Initializing tracking error analysis...');
        
        // Get DOM elements
        initializeDOMElements();
        
        // Show loading
        showLoading();
        
        // Discover available data files (copied from analysis2.js pattern)
        availableStocks = await discoverDataFiles();
        console.log('Discovered stocks for tracking error analysis:', availableStocks);
        
        // Initialize inline filters
        initializeInlineFilters();
        
        // Setup event listeners
        setupEventListeners();
        
        // Initialize chart
        initializeDifferencesChart();
        
        // Initialize additional charts
        initializePriceChart();
        initializeReturnsChart();
        
        // Restore saved filter values
        restoreFilterValues();
        
        hideLoading();
        
        console.log('Tracking error analysis initialized successfully');
        
    } catch (error) {
        console.error('Error initializing tracking error analysis:', error);
        showError(`Failed to initialize tracking error analysis: ${error.message}`);
    }
}

// Initialize DOM elements
function initializeDOMElements() {
    stocksSelect = document.getElementById('stocks-select');
    stocksDropdown = document.getElementById('stocks-dropdown');
    benchmarkSelect = document.getElementById('benchmark-select');
    intervalSelect = document.getElementById('interval-select');
    dateFromInput = document.getElementById('date-from');
    dateToInput = document.getElementById('date-to');
    analyzeTrackingBtn = document.getElementById('analyze-tracking-btn');
    loadingOverlay = document.getElementById('loading-overlay');
    trackingResults = document.getElementById('tracking-results');
    trackingStatsTable = document.getElementById('tracking-stats-table');
}

// Discover data files (copied from analysis2.js)
async function discoverDataFiles() {
    // Cloudflare Pages has no folder listing: read data/manifest.json (written by build-lists.mjs) first
    try {
        const manifestResponse = await fetch('data/manifest.json', { cache: 'no-cache' });
        if (manifestResponse.ok) {
            const manifest = await manifestResponse.json();
            return Object.entries(manifest).map(([folder, files]) => ({
                id: folder.toLowerCase().replace(/[^a-z0-9]/g, '-'),
                name: folder
                    .replace(/^Nifty-?/, 'NIFTY ')
                    .replace(/-/g, ' ')
                    .replace(/([a-z])([A-Z])/g, '$1 $2')
                    .replace(/(\d+)/g, ' $1')
                    .trim()
                    .toUpperCase(),
                folder: folder,
                files: files
            }));
        }
    } catch (error) {
        console.warn('No usable data/manifest.json, reading the folder listing instead:', error);
    }
    const dataFolder = 'data/';
    const discoveredStocks = [];
    try {
        // First, get the list of folders in the data directory
        const foldersResponse = await fetch(dataFolder);
        if (!foldersResponse.ok) {
            throw new Error('Could not access data directory');
        }
        // Parse the directory listing (assuming it returns HTML with links)
        const foldersText = await foldersResponse.text();
        // IIS-compatible regex, case-insensitive
        const folderMatches = foldersText.match(/href="([^\"]+\/)"/gi);
        if (!folderMatches) {
            console.warn('No folders found in data directory');
            // Debug: print a snippet of the HTML to help diagnose
            console.log('Directory listing HTML snippet:', foldersText.substring(0, 1000));
            return discoveredStocks;
        }
        // Extract folder names, filter out parent/self references and 'Parent Directory'
        const folders = folderMatches
            .map(match => match.match(/href="([^\"]+\/)"/i)[1])
            .filter(folder =>
                folder !== '../' &&
                folder !== './' &&
                !folder.toLowerCase().includes('parent directory')
            )
            .map(folder => {
                // Remove trailing slash
                let cleanFolder = folder.replace(/\/$/, '');
                // Split by '/' and get the last part (the actual folder name)
                const parts = cleanFolder.split('/');
                return parts[parts.length - 1];
            });
        console.log('Found folders:', folders);
        // For each folder, discover the files within it
        for (const folder of folders) {
            try {
                const folderResponse = await fetch(`${dataFolder}${folder}/`);
                if (!folderResponse.ok) {
                    console.warn(`Could not access folder: ${folder}`);
                    continue;
                }
                const folderText = await folderResponse.text();
                const fileMatches = folderText.match(/href="([^\"]+\.(csv|html|json))"/gi);
                if (!fileMatches) {
                    console.warn(`No data files found in folder: ${folder}`);
                    continue;
                }
                // Extract file names from href attributes
                const files = fileMatches
                    .map(match => match.match(/href="([^\"]+\.(csv|html|json))"/i)[1])
                    .filter(file => !file.startsWith('../') && !file.startsWith('./'));
                console.log(`Found ${files.length} files in ${folder}:`, files);
                // Create display name from folder name
                const displayName = folder
                    .replace(/^Nifty-?/, 'NIFTY ')
                    .replace(/-/g, ' ')
                    .replace(/([a-z])([A-Z])/g, '$1 $2')
                    .replace(/(\d+)/g, ' $1')
                    .trim()
                    .toUpperCase();
                const stockId = folder.toLowerCase().replace(/[^a-z0-9]/g, '-');
                discoveredStocks.push({
                    id: stockId,
                    name: displayName,
                    folder: folder,
                    files: files
                });
            } catch (error) {
                console.warn(`Error processing folder ${folder}:`, error);
            }
        }
    } catch (error) {
        console.error('Error discovering data files:', error);
        // Fallback to the original hardcoded method if dynamic discovery fails
        console.log('Falling back to hardcoded folder list...');
        return await discoverDataFilesFallback();
    }
    return discoveredStocks;
}

// Fallback function using the original hardcoded approach
async function discoverDataFilesFallback() {
    const dataFolder = 'data/';
    const discoveredStocks = [];

    // Known folders with their actual files (reused from analysis2.js)
    const knownFoldersWithFiles = {
        'Nifty50': [
            'NIFTY 50_Historical_PR_01042005to31032015.csv',
            'NIFTY 50_Historical_PR_01042015to31032025.csv',
            'NIFTY 50_Historical_PR_01042025to31052025.csv'
        ],
        'Nifty-Alpha-LowVolatility-30': [
            'NIFTY ALPHA QUALITY LOW-VOLATILITY 30_Historical_PR_01042025to31032030.csv',
            'NIFTY ALPHA QUALITY LOW-VOLATILITY 30_Historical_PR_01042011to31032025.csv',
            'NIFTY ALPHA LOW-VOLATILITY 30_Historical_PR_01042010to31032011.csv',
            'NIFTY ALPHA LOW-VOLATILITY 30_Historical_PR_01042009to31032010.csv',
            'NIFTY ALPHA LOW-VOLATILITY 30_Historical_PR_01042008to31032009.csv',
            'NIFTY ALPHA LOW-VOLATILITY 30_Historical_PR_01042007to31032008.csv',
            'NIFTY ALPHA LOW-VOLATILITY 30_Historical_PR_01042006to31032007.csv',
            'NIFTY ALPHA LOW-VOLATILITY 30_Historical_PR_01042005to31032006.csv'
        ],
        'Nippon-Alpha-LowVolatility-30': [
            'Nippon-Alpha-LowVolatility-30-20250401-20300331.html',
            'Nippon-Alpha-LowVolatility-30-20220822-20250331.html'
        ],
        'Tata-Nifty-MidCap150-Momentum-50': [
            'Tata-Nifty-MidCap150-Momentum-50-20250401-20300331.html',
            'Tata-Nifty-MidCap150-Momentum-50-20221031-20250331.html'
        ],
        'Motilal-Midcap': [
            'Motilal-MidCap-20250401-20300331.html',
            'Motilal-MidCap-20140225-20150402.html',
            'Motilal-MidCap-20150402-20200331.html',
            'Motilal-MidCap-20200401-20250331.html'
        ],
        'PPFAS-FlexiCap': [
            'PPFAS-FlexiCap-20250401-20300331.html',
            'PPFAS-FlexiCap-20130528-20150331.html',
            'PPFAS-FlexiCap-20150401-20200327.html',
            'PPFAS-FlexiCap-20200401-20250331.html'
        ],
        'Canara-LargeCap': [
            'Canara-LargeCap-20130102-20150402.html',
            'Canara-LargeCap-20150403-20200331.html',
            'Canara-LargeCap-20200401-20250331.html',
            'Canara-LargeCap-20250401-20300331.html'
        ],
        'Nifty-Midcap150-Momentum-50': [
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042011to31032025.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042010to31032011.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042009to31032010.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042008to31032009.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042007to31032008.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042006to31032007.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_01042005to31032006.csv',
            'NIFTY MIDCAP150 MOMENTUM 50_Historical_PR_16052026to25112026.csv',
            'NiftyM150Momntm50_Historical_PR_01012005to11122026.csv'
        ],
        'Nifty-Next50': [
            'NIFTY NEXT 50_Historical_PR_01042005to31032015.csv',
            'NIFTY NEXT 50_Historical_PR_01042015to31032025.csv',
            'NIFTY NEXT 50_Historical_PR_01042025to31052025.csv'
        ],
        'Nifty-Midcap150': [
            'NIFTY MIDCAP 150_Historical_PR_01042005to31032015.csv',
            'NIFTY MIDCAP 150_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-200-Alpha-30': [
            'NIFTY200 ALPHA 30_Historical_PR_01042005to31032015.csv',
            'NIFTY200 ALPHA 30_Historical_PR_01042015to31032025.csv',
            'NIFTY200 ALPHA 30_Historical_PR_01042025to31032030.csv'
        ],
        'Nifty-200-Momentum-30': [
            'NIFTY200 MOMENTUM 30_Historical_PR_01042015to31032025.csv',
            'NIFTY200 MOMENTUM 30_Historical_PR_01042005to31032015.csv',
            'Nifty200Momentm30_Historical_PR_01012005to11122026.csv'
        ],
        'Nifty-500-Momentum-50': ['NIFTY500 MOMENTUM 50_Historical_PR_01042005to28032025.csv', 'Nifty500Momentm50_Historical_PR_01012005to11122026.csv'],
        'Nifty-MidSmallcap400-Momentum-Quality-100': ['NIFTY MIDSMALLCAP400 MOMENTUM QUALITY 100_Historical_PR_01042005to28032025.csv', 'NiftyMS400 MQ 100_Historical_PR_01012005to11122026.csv'],
        'Nifty-Smallcap250-Momentum-Quality-100': ['NIFTY SMALLCAP250 MOMENTUM QUALITY 100_Historical_PR_01042005to28032025.csv', 'NiftySml250MQ 100_Historical_PR_01012005to11122026.csv'],
        'Nifty-500-Multicap-Momentum-Quality-50': ['NIFTY500 MULTICAP MOMENTUM QUALITY 50_Historical_PR_01042005to28032025.csv', 'Nifty Multi MQ 50_Historical_PR_01012005to11122026.csv'],
        'Nifty-Total-Market-Momentum-Quality-50': ['NIFTY TOTAL MARKET MOMENTUM QUALITY 50_Historical_PR_01042005to30032026.csv', 'Nifty TMMQ 50_Historical_PR_01012005to11122026.csv'],
        'Nifty-Alpha-50': [
            'NIFTY ALPHA 50_Historical_PR_01042005to31032015.csv',
            'NIFTY ALPHA 50_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-SmallCap250': [
            'NIFTY SMALLCAP 250_Historical_PR_01042005to31032015.csv',
            'NIFTY SMALLCAP 250_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-Smallcap50': [
            'NIFTY SMALLCAP 50_Historical_PR_01042005to31032015.csv',
            'NIFTY SMALLCAP 50_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-SmallCap100': [
            'NIFTY SMALLCAP 100_Historical_PR_01042005to31032015.csv',
            'NIFTY SMALLCAP 100_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-Midcap-Select': [
            'NIFTY MIDCAP SELECT_Historical_PR_01042005to31032015.csv',
            'NIFTY MIDCAP SELECT_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-Midcap100': [
            'NIFTY MIDCAP 100_Historical_PR_01042005to31032015.csv',
            'NIFTY MIDCAP 100_Historical_PR_01042015to31032025.csv'
        ],
        'Edelweiss-Nifty-MidCap150-Momentum-50': [
            'Edelweiss-Nifty-MidCap150-Momentum-50-20221202-20250331.html',
            'Edelweiss-Nifty-MidCap150-Momentum-50-20250401-20300331.html'
        ],
        'Kotak-Nifty-MidCap150-Momentum-50': [
            'Kotak-Nifty-MidCap150-Momentum-50-20241011-20250331.html',
            'Kotak-Nifty-MidCap150-Momentum-50-20250401-20300331.html'
        ],
        'Nippon-GoldBees': [
            'Nippon-GoldBees-20161107-20200331.html',
            'Nippon-GoldBees-20200401-20250331.html'
        ]
    };

    // Stock splits configuration for tracking error analysis
    // (Duplicate of dataLoader.js for independent operation)
    const stockSplits = {
        'nippon-goldbees': [
            {
                date: '2019-12-23',
                ratio: 100,  // 1:100 split - divide pre-split prices by 100
                type: 'split'
            }
        ]
        // Add more stock splits here as needed
    };

    // Apply stock split adjustments to historical data
    function applyStockSplitAdjustments(stockId, data) {
        const splits = stockSplits[stockId];
        if (!splits || splits.length === 0) {
            return data; // No splits to apply
        }
        
        console.log(`[analysis3.js] Applying stock split adjustments for ${stockId}`);
        
        // Sort splits by date (oldest first for easier processing)
        const sortedSplits = splits.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Apply adjustments to each data point
        const adjustedData = data.map((dataPoint) => {
            let cumulativeAdjustmentFactor = 1;
            
            // Calculate cumulative adjustment factor for all splits that occurred after this data point
            for (const split of sortedSplits) {
                const splitDate = new Date(split.date);
                
                // Use date-only comparison to avoid time component issues
                const dataDateOnly = new Date(dataPoint.date.getFullYear(), dataPoint.date.getMonth(), dataPoint.date.getDate());
                const splitDateOnly = new Date(splitDate.getFullYear(), splitDate.getMonth(), splitDate.getDate());
                
                // Only adjust if data point is STRICTLY BEFORE the split date (not on the split date)
                const isBeforeSplit = dataDateOnly < splitDateOnly;
                
                if (isBeforeSplit) {
                    cumulativeAdjustmentFactor *= split.ratio;
                }
            }
            
            // Apply adjustment to price fields if needed
            if (cumulativeAdjustmentFactor !== 1) {
                const adjustedPoint = {
                    ...dataPoint,
                    close: dataPoint.close / cumulativeAdjustmentFactor,
                    open: dataPoint.open ? dataPoint.open / cumulativeAdjustmentFactor : dataPoint.open,
                    high: dataPoint.high ? dataPoint.high / cumulativeAdjustmentFactor : dataPoint.high,
                    low: dataPoint.low ? dataPoint.low / cumulativeAdjustmentFactor : dataPoint.low,
                    volume: dataPoint.volume,
                    _splitAdjusted: true,
                    _adjustmentFactor: cumulativeAdjustmentFactor
                };
                
                return adjustedPoint;
            }
            
            return dataPoint;
        });
        
        // Log summary of adjustments
        const adjustedCount = adjustedData.filter(point => point._splitAdjusted).length;
        if (adjustedCount > 0) {
            console.log(`[analysis3.js] Applied split adjustments to ${adjustedCount} data points for ${stockId}`);
        }
        
        return adjustedData;
    }

    // Check each known folder and its files
    for (const [folder, fileList] of Object.entries(knownFoldersWithFiles)) {
        const availableFiles = [];
        
        // Test each file to see if it exists
        for (const fileName of fileList) {
            try {
                const response = await fetch(`${dataFolder}${folder}/${fileName}`, { method: 'HEAD' });
                if (response.ok) {
                    availableFiles.push(fileName);
                }
            } catch (error) {
                console.log(`File ${folder}/${fileName} not found, skipping`);
            }
        }
        
        // If we found any files for this folder, add it as a stock option
        if (availableFiles.length > 0) {
            const displayName = folder
                .replace(/^Nifty-?/, 'NIFTY ')
                .replace(/-/g, ' ')
                .replace(/([a-z])([A-Z])/g, '$1 $2')
                .replace(/(\d+)/g, ' $1')
                .trim()
                .toUpperCase();
            
            const stockId = folder.toLowerCase().replace(/[^a-z0-9]/g, '-');
            
            discoveredStocks.push({
                id: stockId,
                name: displayName,
                folder: folder,
                files: availableFiles
            });
        }
    }
    
    return discoveredStocks;
}

// Stock split adjustments are handled by dataLoader.js - no need for local wrapper

// Calculate returns for a stock (copied from analysis1.js for tracking error analysis)
function calculateReturnsEnhanced(data, interval, fromDate, toDate) {
    // Be more flexible with start dates - use max of data start and user's fromDate
    const dataStartDate = data.length > 0 ? new Date(Math.min(...data.map(d => d.date))) : fromDate;
    const dataEndDate = data.length > 0 ? new Date(Math.max(...data.map(d => d.date))) : toDate;
    
    // Use effective date range that overlaps with available data
    const effectiveFromDate = new Date(Math.max(fromDate.getTime(), dataStartDate.getTime()));
    const effectiveToDate = new Date(Math.min(toDate.getTime(), dataEndDate.getTime()));
    
    console.log(`Effective date range for returns calculation: ${effectiveFromDate.toDateString()} to ${effectiveToDate.toDateString()}`);
    
    const filteredStartDates = data.filter(item => 
        item.date >= effectiveFromDate && item.date <= effectiveToDate
    );
    
    console.log(`Filtered start dates count: ${filteredStartDates.length}`);
    
    if (filteredStartDates.length === 0) return [];
    
    const returns = [];
    
    // For each start date in the filtered period, calculate return using ALL available data
    for (let i = 0; i < filteredStartDates.length; i++) {
        const startDate = filteredStartDates[i].date;
        const startPrice = filteredStartDates[i].close;
        
        // Calculate the target end date based on interval
        const targetEndDate = getTargetEndDate(startDate, interval);
        
        // Find the nearest date <= targetEndDate using ALL available data
        const endDataPoint = findNearestEndDateInFullData(data, targetEndDate, startDate);
        
        if (endDataPoint && endDataPoint > startDate) {
            // Find the actual data point with this date
            const endPoint = data.find(d => d.date.getTime() === endDataPoint.getTime());
            if (endPoint) {
                const endPrice = endPoint.close;
                const returnPct = ((endPrice - startPrice) / startPrice) * 100;
                const period = Math.round((endDataPoint - startDate) / (1000 * 60 * 60 * 24));
                
                returns.push({
                    date: startDate,        // For chart: x-axis
                    return: returnPct,      // For chart: y-axis
                    close: startPrice,      // Start price (same as startPrice)
                    endDate: endDataPoint,  // End date
                    endPrice: endPrice,     // End price
                    period: period,         // Period in days
                    allTimeHigh: 0,         // Not needed for tracking error
                    week52High: 0,          // Not needed for tracking error
                    week52Low: 0            // Not needed for tracking error
                });
            }
        }
    }
    
    return returns;
}

// Initialize inline filters (similar to script.js approach)
function initializeInlineFilters() {
    stocksDropdown.innerHTML = '';
    
    availableStocks.forEach(stock => {
        const option = document.createElement('div');
        option.className = 'multi-select-option';
        option.innerHTML = `
            <input type="checkbox" id="${stock.id}" value="${stock.id}">
            <label for="${stock.id}">${stock.name}</label>
        `;
        
        const checkbox = option.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', handleStockSelection);

        stocksDropdown.appendChild(option);
    });
    addDropdownSearch(stocksDropdown, stocksSelect);
}

// Setup event listeners
function setupEventListeners() {
    // Multi-select dropdown
    stocksSelect.addEventListener('click', function() {
        const isActive = stocksSelect.classList.contains('active');
        if (isActive) {
            closeDropdown();
        } else {
            openDropdown();
        }
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!stocksSelect.contains(e.target) && !stocksDropdown.contains(e.target)) {
            closeDropdown();
        }
    });
    
    // Analyze button
    analyzeTrackingBtn.addEventListener('click', analyzeTrackingError);
    
    // Benchmark selection change
    benchmarkSelect.addEventListener('change', updateAnalyzeButton);
    
    // Add event listeners to save filter values when they change
    intervalSelect.addEventListener('change', saveFilterValues);
    dateFromInput.addEventListener('change', saveFilterValues);
    dateToInput.addEventListener('change', saveFilterValues);
    benchmarkSelect.addEventListener('change', saveFilterValues);
}

function openDropdown() {
    stocksSelect.classList.add('active');
    stocksDropdown.classList.add('show');
}

function closeDropdown() {
    stocksSelect.classList.remove('active');
    stocksDropdown.classList.remove('show');
}

// Handle stock selection
function handleStockSelection(e) {
    const stockId = e.target.value;
    const isChecked = e.target.checked;
    
    if (isChecked) {
        if (!selectedStocks.includes(stockId)) {
            selectedStocks.push(stockId);
        }
    } else {
        selectedStocks = selectedStocks.filter(id => id !== stockId);
    }
    
    updateSelectedStocksDisplay();
    updateBenchmarkDropdown();
    updateAnalyzeButton();
    saveFilterValues(); // Save when stock selection changes
}

// Update selected stocks display
function updateSelectedStocksDisplay() {
    const placeholder = stocksSelect.querySelector('.placeholder');
    
    if (selectedStocks.length === 0) {
        placeholder.textContent = 'Select stocks/indices...';
        placeholder.style.color = '#718096';
    } else {
        const selectedNames = selectedStocks.map(id => {
            const stock = availableStocks.find(s => s.id === id);
            return stock ? stock.name : id;
        });
        
        if (selectedNames.length === 1) {
            placeholder.textContent = selectedNames[0];
        } else {
            placeholder.textContent = `${selectedNames.length} stocks selected`;
        }
        placeholder.style.color = '#4a5568';
    }
}

// Update benchmark dropdown based on selected stocks
function updateBenchmarkDropdown() {
    const currentBenchmark = benchmarkSelect.value;
    
    // Clear existing options
    benchmarkSelect.innerHTML = '<option value="">Select benchmark...</option>';
    
    if (selectedStocks.length > 0) {
        // Add selected stocks as benchmark options
        selectedStocks.forEach(stockId => {
            const stock = availableStocks.find(s => s.id === stockId);
            if (stock) {
                const option = document.createElement('option');
                option.value = stockId;
                option.textContent = stock.name;
                benchmarkSelect.appendChild(option);
            }
        });
        
        benchmarkSelect.disabled = false;
        
        // Restore previous selection if still valid
        if (selectedStocks.includes(currentBenchmark)) {
            benchmarkSelect.value = currentBenchmark;
        }
    } else {
        benchmarkSelect.disabled = true;
    }
    
    updateAnalyzeButton();
}

// Update analyze button state
function updateAnalyzeButton() {
    const hasMinimumStocks = selectedStocks.length >= 2;
    const hasBenchmark = benchmarkSelect.value !== '';
    analyzeTrackingBtn.disabled = !hasMinimumStocks || !hasBenchmark;
}

// Show/hide loading (using utils.js)
function showLoading() {
    if (loadingOverlay) {
        loadingOverlay.style.display = 'flex';
    }
}

function hideLoading() {
    if (loadingOverlay) {
        loadingOverlay.style.display = 'none';
    }
}

// Show error message
function showError(message) {
    console.error('Tracking Error Analysis Error:', message);
    if (trackingStatsTable) {
        trackingStatsTable.innerHTML = `<div class="no-data">${message}</div>`;
    }
    // Hide charts if there's an error
    if (differencesChart) {
        differencesChart.data.datasets = [];
        differencesChart.update();
    }
    if (priceChart) {
        priceChart.data.datasets = [];
        priceChart.update();
    }
    if (returnsChart) {
        returnsChart.data.datasets = [];
        returnsChart.update();
    }
    hideLoading();
}

// Cleanup function to destroy charts
function destroyCharts() {
    if (differencesChart) {
        differencesChart.destroy();
        differencesChart = null;
    }
    if (priceChart) {
        priceChart.destroy();
        priceChart = null;
    }
    if (returnsChart) {
        returnsChart.destroy();
        returnsChart = null;
    }
}

// Placeholder for tracking error analysis (Step 2)
async function analyzeTrackingError() {
    try {
        console.log('Analyzing tracking error...');
        console.log('Selected stocks:', selectedStocks);
        console.log('Benchmark:', benchmarkSelect.value);
        console.log('Interval:', intervalSelect.value);
        console.log('Date range:', dateFromInput.value, 'to', dateToInput.value);
        
        showLoading();
        
        // Get selected fund and benchmark stock objects
        const fundStockIds = selectedStocks.filter(id => id !== benchmarkSelect.value);
        const benchmarkStockId = benchmarkSelect.value;
        
        if (fundStockIds.length === 0) {
            throw new Error('Please select at least one fund different from the benchmark.');
        }
        
        const fundStock = availableStocks.find(s => s.id === fundStockIds[0]); // For now, analyze first selected fund
        const benchmarkStock = availableStocks.find(s => s.id === benchmarkStockId);
        
        if (!fundStock || !benchmarkStock) {
            throw new Error('Unable to find selected fund or benchmark data.');
        }
        
        // Get date range
        const fromDate = new Date(dateFromInput.value);
        const toDate = new Date(dateToInput.value);
        const interval = intervalSelect.value;
        
        console.log(`Loading data for fund: ${fundStock.name}`);
        console.log(`Loading data for benchmark: ${benchmarkStock.name}`);
        
        // Load data for both fund and benchmark (split adjustments handled by dataLoader.js)
        const fundData = await loadStockData(fundStock);
        const benchmarkData = await loadStockData(benchmarkStock);
        
        console.log(`Fund data points: ${fundData.length}`);
        console.log(`Benchmark data points: ${benchmarkData.length}`);
        
        if (fundData.length < 2 || benchmarkData.length < 2) {
            throw new Error('Insufficient data for tracking error analysis. Need at least 2 data points for each.');
        }
        
        // Calculate returns for both using existing function
        const fundReturns = calculateReturnsEnhanced(fundData, interval, fromDate, toDate);
        const benchmarkReturns = calculateReturnsEnhanced(benchmarkData, interval, fromDate, toDate);
        
        console.log(`Fund returns calculated: ${fundReturns.length}`);
        console.log(`Benchmark returns calculated: ${benchmarkReturns.length}`);
        
        if (fundReturns.length === 0 || benchmarkReturns.length === 0) {
            throw new Error('No returns data available for the selected date range and interval.');
        }
        
        // Align the returns data to overlapping dates only
        const alignedData = alignReturnsData(fundReturns, benchmarkReturns);
        
        console.log(`Aligned periods: ${alignedData.fundReturns.length}`);
        
        if (alignedData.fundReturns.length < 2) {
            throw new Error('Insufficient overlapping data periods for tracking error analysis. Need at least 2 overlapping periods.');
        }
        
        // Calculate tracking error metrics
        const trackingMetrics = calculateTrackingMetrics(
            alignedData.fundReturns, 
            alignedData.benchmarkReturns, 
            fundStock.name, 
            benchmarkStock.name
        );
        
        // Display results
        displayTrackingResults(trackingMetrics, fundStock.name, benchmarkStock.name);
        
        // Display differences chart
        displayDifferencesChart(alignedData, fundStock.name, benchmarkStock.name);
        
        // Display price comparison chart
        displayPriceChart(alignedData, fundStock.name, benchmarkStock.name);
        
        // Display returns comparison chart
        displayReturnsChart(alignedData, fundStock.name, benchmarkStock.name);
        
        // Show results section
        trackingResults.style.display = 'block';
        
        hideLoading();
        
    } catch (error) {
        console.error('Error in tracking error analysis:', error);
        showError(`Analysis failed: ${error.message}`);
    }
}

// NEW FUNCTION 1: Align returns data to overlapping dates only
function alignReturnsData(fundReturns, benchmarkReturns) {
    const alignedFundReturns = [];
    const alignedBenchmarkReturns = [];
    
    // Create a map of benchmark returns by date for quick lookup
    const benchmarkMap = new Map();
    benchmarkReturns.forEach(ret => {
        const dateKey = ret.date.getTime();
        benchmarkMap.set(dateKey, ret);
    });
    
    // Find overlapping dates
    fundReturns.forEach(fundRet => {
        const dateKey = fundRet.date.getTime();
        const benchmarkRet = benchmarkMap.get(dateKey);
        
        if (benchmarkRet) {
            alignedFundReturns.push(fundRet);
            alignedBenchmarkReturns.push(benchmarkRet);
        }
    });
    
    console.log(`Original fund periods: ${fundReturns.length}, benchmark periods: ${benchmarkReturns.length}`);
    console.log(`Aligned overlapping periods: ${alignedFundReturns.length}`);
    
    return {
        fundReturns: alignedFundReturns,
        benchmarkReturns: alignedBenchmarkReturns
    };
}

// NEW FUNCTION 2: Calculate all tracking error metrics
function calculateTrackingMetrics(fundReturns, benchmarkReturns, fundName, benchmarkName) {
    const totalPeriods = fundReturns.length;
    
    // Calculate return differences
    const differences = [];
    let outperformedCount = 0;
    let underperformedCount = 0;
    
    for (let i = 0; i < totalPeriods; i++) {
        const fundReturn = fundReturns[i].return;
        const benchmarkReturn = benchmarkReturns[i].return;
        const difference = fundReturn - benchmarkReturn;
        
        differences.push(difference);
        
        if (difference > 0) {
            outperformedCount++;
        } else if (difference < 0) {
            underperformedCount++;
        }
    }
    
    // Calculate basic statistics
    const avgDifference = differences.reduce((sum, diff) => sum + diff, 0) / differences.length;
    
    // Calculate tracking error (standard deviation of differences)
    const squaredDiffs = differences.map(diff => Math.pow(diff - avgDifference, 2));
    const variance = squaredDiffs.reduce((sum, sq) => sum + sq, 0) / differences.length;
    const trackingError = Math.sqrt(variance);
    
    // Find best and worst single periods
    const bestPeriod = Math.max(...differences);
    const worstPeriod = Math.min(...differences);
    
    // Calculate total return difference (simple)
    const fundFinalReturn = fundReturns[fundReturns.length - 1].return;
    const benchmarkFinalReturn = benchmarkReturns[benchmarkReturns.length - 1].return;
    const totalReturnDifference = fundFinalReturn - benchmarkFinalReturn;
    
    // Calculate correlation
    const correlation = calculateCorrelation(
        fundReturns.map(r => r.return),
        benchmarkReturns.map(r => r.return)
    );
    
    // Calculate hit rate (same as outperformed percentage)
    const hitRate = (outperformedCount / totalPeriods) * 100;
    
    return {
        totalPeriods: totalPeriods,
        outperformedCount: outperformedCount,
        outperformedPercentage: hitRate,
        underperformedCount: underperformedCount,
        underperformedPercentage: (underperformedCount / totalPeriods) * 100,
        trackingError: trackingError,
        avgPeriodDifference: avgDifference,
        totalReturnDifference: totalReturnDifference,
        bestSinglePeriod: bestPeriod,
        worstSinglePeriod: worstPeriod,
        correlation: correlation,
        hitRate: hitRate,
        fundName: fundName,
        benchmarkName: benchmarkName
    };
}

// Helper function to calculate correlation coefficient
function calculateCorrelation(x, y) {
    const n = x.length;
    if (n !== y.length || n === 0) return 0;
    
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
}

// NEW FUNCTION 3: Display tracking error results
function displayTrackingResults(metrics, fundName, benchmarkName) {
    // Set dynamic table caption
    const tableCaption = document.getElementById('table-caption');
    if (tableCaption) {
        tableCaption.textContent = `${fundName} vs ${benchmarkName}`;
    }
    
    const tableHTML = `
        <div class="stats-table-container">
            <table class="stats-comparison-table">
                <thead>
                    <tr>
                        <th class="metric-header">Metric</th>
                        <th class="stock-header">Value</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td class="metric-label">Total Periods Analyzed</td>
                        <td class="metric-value">${metrics.totalPeriods}</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Periods Outperformed Base</td>
                        <td class="metric-value ${metrics.outperformedPercentage > 50 ? 'positive' : ''}">${metrics.outperformedCount} (${metrics.outperformedPercentage.toFixed(1)}%)</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Periods Underperformed Base</td>
                        <td class="metric-value ${metrics.underperformedPercentage > 50 ? 'negative' : ''}">${metrics.underperformedCount} (${metrics.underperformedPercentage.toFixed(1)}%)</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Tracking Error (Std Dev)</td>
                        <td class="metric-value highlight">${metrics.trackingError.toFixed(2)}%</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Average Period Difference</td>
                        <td class="metric-value ${metrics.avgPeriodDifference >= 0 ? 'positive' : 'negative'}">${metrics.avgPeriodDifference >= 0 ? '+' : ''}${metrics.avgPeriodDifference.toFixed(2)}%</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Total Return Difference</td>
                        <td class="metric-value ${metrics.totalReturnDifference >= 0 ? 'positive' : 'negative'}">${metrics.totalReturnDifference >= 0 ? '+' : ''}${metrics.totalReturnDifference.toFixed(2)}%</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Best Single Period (+)</td>
                        <td class="metric-value positive">${metrics.bestSinglePeriod >= 0 ? '+' : ''}${metrics.bestSinglePeriod.toFixed(2)}%</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Worst Single Period (-)</td>
                        <td class="metric-value negative">${metrics.worstSinglePeriod.toFixed(2)}%</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Correlation with Base</td>
                        <td class="metric-value ${metrics.correlation >= 0.9 ? 'positive' : metrics.correlation <= 0.7 ? 'negative' : ''}">${metrics.correlation.toFixed(3)}</td>
                    </tr>
                    <tr>
                        <td class="metric-label">Hit Rate (% Outperformed)</td>
                        <td class="metric-value ${metrics.hitRate > 50 ? 'positive' : 'negative'}">${metrics.hitRate.toFixed(1)}%</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
    
    trackingStatsTable.innerHTML = tableHTML;
}

// Initialize differences chart
function initializeDifferencesChart() {
    const ctx = document.getElementById('differences-chart');
    if (!ctx) {
        console.error('Differences chart canvas not found');
        return;
    }

    differencesChart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Return Differences Over Time',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'month',
                        displayFormats: {
                            month: 'MMM yyyy'
                        }
                    },
                    title: {
                        display: true,
                        text: 'Date'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Return Difference (%)'
                    },
                    grid: {
                        color: function(context) {
                            if (context.tick.value === 0) {
                                return '#666'; // Darker line for zero
                            }
                            return '#e0e0e0';
                        }
                    }
                }
            },
            elements: {
                point: {
                    radius: 2,
                    hoverRadius: 4
                },
                line: {
                    borderWidth: 2
                }
            }
        }
    });
}

// Display return differences chart
function displayDifferencesChart(alignedData, fundName, benchmarkName) {
    if (!differencesChart) {
        console.error('Differences chart not initialized');
        return;
    }

    // Calculate differences for each period
    const chartData = [];
    for (let i = 0; i < alignedData.fundReturns.length; i++) {
        const fundReturn = alignedData.fundReturns[i].return;
        const benchmarkReturn = alignedData.benchmarkReturns[i].return;
        const difference = fundReturn - benchmarkReturn;
        
        chartData.push({
            x: alignedData.fundReturns[i].date,
            y: difference
        });
    }

    // Update chart
    differencesChart.data.datasets = [{
        label: `${fundName} - ${benchmarkName}`,
        data: chartData,
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        fill: false,
        tension: 0.1
    }];

    differencesChart.options.plugins.title.text = `Return Differences: ${fundName} vs ${benchmarkName}`;
    differencesChart.update();
}

// Display price comparison chart
function displayPriceChart(alignedData, fundName, benchmarkName) {
    if (!priceChart) {
        console.error('Price chart not initialized');
        return;
    }

    // Get raw price data
    const fundPrices = alignedData.fundReturns.map(item => item.close);
    const benchmarkPrices = alignedData.benchmarkReturns.map(item => item.close);
    
    // Normalize all prices to start at 1000 for easy comparison
    const fundStartPrice = fundPrices[0];
    const benchmarkStartPrice = benchmarkPrices[0];
    
    // Apply normalization - all start at 1000
    const normalizedFundData = alignedData.fundReturns.map(item => ({
        x: item.date,
        y: (item.close / fundStartPrice) * 1000,
        original: item.close
    }));

    const normalizedBenchmarkData = alignedData.benchmarkReturns.map(item => ({
        x: item.date,
        y: (item.close / benchmarkStartPrice) * 1000,
        original: item.close
    }));

    // Create labels showing the normalization
    const fundLabel = `${fundName} (Start: ${fundStartPrice.toFixed(2)})`;
    const benchmarkLabel = `${benchmarkName} (Start: ${benchmarkStartPrice.toFixed(2)})`;

    // Update chart
    priceChart.data.datasets = [
        {
            label: fundLabel,
            data: normalizedFundData,
            borderColor: '#667eea',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
            fill: false,
            tension: 0.1
        },
        {
            label: benchmarkLabel,
            data: normalizedBenchmarkData,
            borderColor: '#f56565',
            backgroundColor: 'rgba(245, 101, 101, 0.1)',
            fill: false,
            tension: 0.1
        }
    ];

    // Update chart options for single y-axis (since we normalized)
    priceChart.options.scales.y1.display = false;
    priceChart.options.scales.y.title.text = 'Normalized Price (Base: 1000)';
    
    // Update tooltip to show both normalized and original values
    priceChart.options.plugins.tooltip = {
        callbacks: {
            label: function(context) {
                const dataPoint = context.raw;
                const normalizedValue = dataPoint.y.toFixed(2);
                const originalValue = dataPoint.original.toFixed(2);
                return `${context.dataset.label}: ${normalizedValue} (Original: ${originalValue})`;
            }
        }
    };

    priceChart.options.plugins.title.text = `Price Performance Comparison (Baseline: 1000)`;
    priceChart.update();
}

// Display returns comparison chart
function displayReturnsChart(alignedData, fundName, benchmarkName) {
    if (!returnsChart) {
        console.error('Returns chart not initialized');
        return;
    }

    // Prepare fund returns data
    const fundReturnsData = alignedData.fundReturns.map(item => ({
        x: item.date,
        y: item.return
    }));

    // Prepare benchmark returns data
    const benchmarkReturnsData = alignedData.benchmarkReturns.map(item => ({
        x: item.date,
        y: item.return
    }));

    // Update chart
    returnsChart.data.datasets = [
        {
            label: `${fundName} Returns`,
            data: fundReturnsData,
            borderColor: '#667eea',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
            fill: false,
            tension: 0.1
        },
        {
            label: `${benchmarkName} Returns`,
            data: benchmarkReturnsData,
            borderColor: '#f56565',
            backgroundColor: 'rgba(245, 101, 101, 0.1)',
            fill: false,
            tension: 0.1
        }
    ];

    returnsChart.options.plugins.title.text = `Returns Comparison: ${fundName} vs ${benchmarkName}`;
    returnsChart.update();
}

// Save filter values to localStorage
function saveFilterValues() {
    const filterValues = {
        selectedStocks: selectedStocks,
        benchmark: benchmarkSelect.value,
        interval: intervalSelect.value,
        dateFrom: dateFromInput.value,
        dateTo: dateToInput.value
    };
    
    localStorage.setItem('trackingErrorFilters', JSON.stringify(filterValues));
    console.log('Tracking error filter values saved:', filterValues);
}

// Restore filter values from localStorage
function restoreFilterValues() {
    try {
        const savedFilters = localStorage.getItem('trackingErrorFilters');
        if (!savedFilters) {
            console.log('No saved tracking error filter values found');
            return;
        }
        
        const filterValues = JSON.parse(savedFilters);
        console.log('Restoring tracking error filter values:', filterValues);
        
        // Restore interval selection
        if (filterValues.interval && intervalSelect) {
            intervalSelect.value = filterValues.interval;
        }
        
        // Restore date selections
        if (filterValues.dateFrom && dateFromInput) {
            dateFromInput.value = filterValues.dateFrom;
        }
        
        if (filterValues.dateTo && dateToInput) {
            dateToInput.value = filterValues.dateTo;
        }
        
        // Restore selected stocks
        if (filterValues.selectedStocks && Array.isArray(filterValues.selectedStocks)) {
            selectedStocks = [...filterValues.selectedStocks];
            
            // Update checkboxes to reflect restored selections
            filterValues.selectedStocks.forEach(stockId => {
                const checkbox = document.getElementById(stockId);
                if (checkbox) {
                    checkbox.checked = true;
                }
            });
            
            // Update the display and benchmark dropdown
            updateSelectedStocksDisplay();
            updateBenchmarkDropdown();
            
            // Restore benchmark selection
            if (filterValues.benchmark && benchmarkSelect) {
                benchmarkSelect.value = filterValues.benchmark;
            }
            
            updateAnalyzeButton();
        }
        
        // Show a brief notification that values were restored
        if (filterValues.selectedStocks?.length > 0 || filterValues.dateFrom || filterValues.dateTo || filterValues.benchmark) {
            showRestoredNotification();
        }
        
    } catch (error) {
        console.error('Error restoring tracking error filter values:', error);
        // Clear corrupted data
        localStorage.removeItem('trackingErrorFilters');
    }
}

// Clear saved filter values
function clearSavedFilterValues() {
    localStorage.removeItem('trackingErrorFilters');
    console.log('Saved tracking error filter values cleared');
}

// Show notification that values were restored
function showRestoredNotification() {
    const notification = document.createElement('div');
    notification.className = 'restored-notification';
    notification.innerHTML = `
        <span>✓ Previous filter values restored</span>
        <button onclick="clearSavedFilterValues(); this.parentElement.remove();" style="margin-left: 10px; background: none; border: none; color: white; cursor: pointer; text-decoration: underline;">Clear</button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 4000);
}

// Initialize returns comparison chart
function initializeReturnsChart() {
    const ctx = document.getElementById('returns-chart');
    if (!ctx) {
        console.error('Returns chart canvas not found');
        return;
    }

    returnsChart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Returns Comparison',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'month',
                        displayFormats: {
                            month: 'MMM yyyy'
                        }
                    },
                    title: {
                        display: true,
                        text: 'Date'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Return (%)'
                    }
                }
            },
            elements: {
                point: {
                    radius: 1,
                    hoverRadius: 3
                },
                line: {
                    borderWidth: 2
                }
            }
        }
    });
}

// Initialize price comparison chart
function initializePriceChart() {
    const ctx = document.getElementById('price-chart');
    if (!ctx) {
        console.error('Price chart canvas not found');
        return;
    }

    priceChart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: 'Price Comparison',
                    font: { size: 16, weight: 'bold' }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'month',
                        displayFormats: {
                            month: 'MMM yyyy'
                        }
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
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Price (Right Scale)'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                }
            },
            elements: {
                point: {
                    radius: 1,
                    hoverRadius: 3
                },
                line: {
                    borderWidth: 2
                }
            }
        }
    });
}

// Export functions for use in other modules or testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeTrackingErrorAnalysis,
        analyzeTrackingError
    };
} 