// Global variables
let stockData = {};
let chart = null;
let priceChartInstance = null;
let selectedStocks = [];
let availableStocks = []; // Will be populated dynamically
let detailedReturnsData = {}; // Store detailed returns for each stock

// Configuration for High detection with allowance
const ATH_ALLOWANCE_PERCENT = 0;        // 0% allowance for All-Time High (strict mode)
const WEEK52_ALLOWANCE_PERCENT = 20;     // 0% allowance for 52-Week High & Low (strict mode)

// Stock splits configuration (GLOBAL SCOPE)
// Format: stockId -> array of split objects
// Each split object has: date, ratio, type
// ratio: factor to divide pre-split prices by (e.g., 100 for 1:100 split)
//
// HOW TO ADD NEW STOCK SPLITS:
// 1. Find the stock ID (lowercase, hyphen-separated version of folder name)
// 2. Add entry to stockSplits object with:
//    - date: 'YYYY-MM-DD' format
//    - ratio: split factor (e.g., 2 for 1:2 split, 100 for 1:100 split)
//    - type: 'split' (or 'bonus', 'dividend' for future enhancements)
// 3. The system will automatically adjust all pre-split prices by dividing by the ratio
//
// Example: If a stock trades at ₹1000 and has a 1:10 split on 2020-01-15:
// - Before split: ₹1000 → After adjustment: ₹100
// - After split: ₹100 → No adjustment needed
//
const stockSplits = {
    'nippon-goldbees': [
        {
            date: '2019-12-23',
            ratio: 100,  // 1:100 split - divide pre-split prices by 100
            type: 'split'
        }
    ]
    // Add more stock splits here as needed
    // Example:
    // 'example-stock': [
    //     {
    //         date: '2020-06-15',
    //         ratio: 2,    // 1:2 split
    //         type: 'split'
    //     }
    // ]
};

// Apply stock split adjustments to historical data (GLOBAL SCOPE)
function applyStockSplitAdjustments(stockId, data) {
    const splits = stockSplits[stockId];
    if (!splits || splits.length === 0) {
        console.log(`No splits found for stockId: ${stockId}`);
        return data; // No splits to apply
    }
    
    console.log(`[script.js] Applying stock split adjustments for ${stockId}:`, splits);
    
    // Sort splits by date (oldest first for easier processing)
    const sortedSplits = splits.sort((a, b) => new Date(a.date) - new Date(b.date));
    console.log(`[script.js] Sorted splits:`, sortedSplits);
    
    // Apply adjustments to each data point
    const adjustedData = data.map((dataPoint, index) => {
        let cumulativeAdjustmentFactor = 1;
        
        // Calculate cumulative adjustment factor for all splits that occurred after this data point
        for (const split of sortedSplits) {
            const splitDate = new Date(split.date);
            
            // Use date-only comparison to avoid time component issues
            const dataDateOnly = new Date(dataPoint.date.getFullYear(), dataPoint.date.getMonth(), dataPoint.date.getDate());
            const splitDateOnly = new Date(splitDate.getFullYear(), splitDate.getMonth(), splitDate.getDate());
            
            // Only adjust if data point is STRICTLY BEFORE the split date (not on the split date)
            const isBeforeSplit = dataDateOnly < splitDateOnly;
            
            if (index < 5) { // Debug first few items
                console.log(`[script.js] DEBUG: Data point ${index} (${dataDateOnly.toISOString().split('T')[0]}) vs Split (${splitDateOnly.toISOString().split('T')[0]}) - Before split: ${isBeforeSplit}`);
            }
            
            if (isBeforeSplit) {
                cumulativeAdjustmentFactor *= split.ratio;
                if (index < 5) {
                    console.log(`[script.js] DEBUG: Applying split adjustment factor ${split.ratio} (cumulative: ${cumulativeAdjustmentFactor})`);
                }
            } else {
                if (index < 5) {
                    console.log(`[script.js] DEBUG: No adjustment - data point is on or after split date`);
                }
            }
        }
        
        // Apply adjustment to price fields if needed
        if (cumulativeAdjustmentFactor !== 1) {
            const adjustedPoint = {
                ...dataPoint,
                close: dataPoint.close / cumulativeAdjustmentFactor,
                // Apply to other price fields if they exist
                open: dataPoint.open ? dataPoint.open / cumulativeAdjustmentFactor : dataPoint.open,
                high: dataPoint.high ? dataPoint.high / cumulativeAdjustmentFactor : dataPoint.high,
                low: dataPoint.low ? dataPoint.low / cumulativeAdjustmentFactor : dataPoint.low,
                // Keep volume unchanged (or multiply by factor if needed for consistency)
                volume: dataPoint.volume,
                // Add metadata for tracking
                _splitAdjusted: true,
                _adjustmentFactor: cumulativeAdjustmentFactor
            };
            
            if (index < 5) { // Debug first few adjustments
                console.log(`[script.js] DEBUG: Adjusted point ${index}: ${dataPoint.close} → ${adjustedPoint.close} (factor: ${cumulativeAdjustmentFactor})`);
            }
            
            return adjustedPoint;
        }
        
        return dataPoint;
    });
    
    // Log summary of adjustments
    const adjustedCount = adjustedData.filter(point => point._splitAdjusted).length;
    if (adjustedCount > 0) {
        console.log(`[script.js] Applied split adjustments to ${adjustedCount} data points for ${stockId}`);
    } else {
        console.log(`[script.js] No adjustments applied for ${stockId} - this might indicate an issue`);
    }
    
    return adjustedData;
}

// Validate stock split configuration (GLOBAL SCOPE)
function validateSplitConfig() {
    Object.entries(stockSplits).forEach(([stockId, splits]) => {
        splits.forEach((split, index) => {
            if (!split.date || !split.ratio || split.ratio <= 0) {
                console.error(`[script.js] Invalid split configuration for ${stockId}[${index}]:`, split);
            }
            
            // Validate date format
            const splitDate = new Date(split.date);
            if (isNaN(splitDate.getTime())) {
                console.error(`[script.js] Invalid date format for ${stockId}[${index}]:`, split.date);
            }
        });
    });
}

// Helper function to add new stock splits (GLOBAL SCOPE)
function addStockSplit(stockId, date, ratio, type = 'split') {
    if (!stockSplits[stockId]) {
        stockSplits[stockId] = [];
    }
    
    stockSplits[stockId].push({
        date: date,
        ratio: ratio,
        type: type
    });
    
    // Sort by date to maintain chronological order
    stockSplits[stockId].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    console.log(`[script.js] Added stock split for ${stockId}: ${ratio}:1 on ${date}`);
}

// Test function to verify stock split adjustments (GLOBAL SCOPE)
function testStockSplitAdjustments() {
    console.log('[script.js] === TESTING STOCK SPLIT ADJUSTMENTS ===');
    
    // Test stock ID generation
    const folder = 'Nippon-GoldBees';
    const generatedStockId = folder.toLowerCase().replace(/[^a-z0-9]/g, '-');
    console.log(`[script.js] Generated stock ID for "${folder}": "${generatedStockId}"`);
    
    // Test split configuration
    console.log('[script.js] Available stock splits:', stockSplits);
    console.log('[script.js] Nippon Gold Bees splits:', stockSplits['nippon-goldbees']);
    
    // Sample data for testing
    const testData = [
        { date: new Date('2019-01-01'), close: 10000 },  // Pre-split: should be divided by 100
        { date: new Date('2019-12-22'), close: 10000 },  // Day before split: should be divided by 100
        { date: new Date('2019-12-23'), close: 100 },    // Split day: should remain unchanged
        { date: new Date('2020-01-01'), close: 100 }     // Post-split: should remain unchanged
    ];
    
    console.log('[script.js] Original test data:', testData);
    
    // Test the adjustment function
    const adjustedData = applyStockSplitAdjustments('nippon-goldbees', testData);
    
    console.log('[script.js] Adjusted test data:', adjustedData);
    
    // Show comparison
    console.log('[script.js] === COMPARISON ===');
    console.log('[script.js] EXPECTED BEHAVIOR:');
    console.log('[script.js] - Dates BEFORE 2019-12-23: should be divided by 100');
    console.log('[script.js] - Date ON 2019-12-23: should remain UNCHANGED');
    console.log('[script.js] - Dates AFTER 2019-12-23: should remain UNCHANGED');
    console.log('[script.js] ');
    testData.forEach((original, index) => {
        const adjusted = adjustedData[index];
        const dateStr = original.date.toISOString().split('T')[0];
        const status = adjusted._splitAdjusted ? '(ADJUSTED)' : '(UNCHANGED)';
        console.log(`[script.js] ${dateStr}: ${original.close} → ${adjusted.close} ${status}`);
    });
    
    console.log('[script.js] === END TEST ===');
}

// Initialize split configuration and run test
validateSplitConfig();
testStockSplitAdjustments();

// Function to discover all data files in the data folder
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
    
    // Known folders with their actual files (based on what we discovered)
    const knownFoldersWithFiles = {
        'Nifty50': [
            'NIFTY 50_Historical_PR_01042005to31032015.csv',
            'NIFTY 50_Historical_PR_01042015to31032025.csv'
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
            'Tata_Nifty_Midcap_150_Momentum_50_Index_Fund_-_Growth_-_Direct_Plan.json'
        ],
        'Motilal-Midcap': [
            'Motilal-MidCap-20250401-20300331.html',
            'Motilal-MidCap-20140225-20150402.html',
            'Motilal-MidCap-20150402-20200331.html',
            'Motilal-MidCap-20200401-20250331.html'
        ],
        'PPFAS-FlexiCap': [
			'Parag_Parikh_Flexi_Cap_Fund_-_Direct_Plan_-_Growth.json'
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
            'NIFTY NEXT 50_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-Midcap150': [
            'NIFTY MIDCAP 150_Historical_PR_01042005to31032015.csv',
            'NIFTY MIDCAP 150_Historical_PR_01042015to31032025.csv'
        ],
        'Nifty-200-Alpha-30': [
            'NIFTY200 ALPHA 30_Historical_PR_01042005to31032015.csv',
            'NIFTY200 ALPHA 30_Historical_PR_01042015to31032025.csv'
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
        ],
        'HDFC-MidCap': [
            'HDFC-MidCap-20150406-20200331.html',
            'HDFC-MidCap-20100402-20150401.html',
            'HDFC-MidCap-20070705-20100401.html',
            'HDFC-MidCap-20200401-20250331.html'
        ],
        'ABSL-Flexi-Cap': [
            'ABSL-Flexi-Cap-20130102-20150402.html',
            'ABSL-Flexi-Cap-20150406-20200331.html',
            'ABSL-Flexi-Cap-20200401-20250331.html'
		],
		'ICICI-Large-MidCap':[
			'ICICI_Large_Mid_Cap_Fund.json'
		],
		'BANDHAN-SmallCap': [
			'BANDHAN_SMALL_CAP_FUND.json'
		],
		'quant-SmallCap': [
			'quant_SMALL_CAP.json'
		],
		'Canara-LargeCap': [
			'CANARA_ROBECO_LARGE_CAP_FUND.json'
		]
    };
    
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

// DOM elements
const stocksSelect = document.getElementById('stocks-select');
const stocksDropdown = document.getElementById('stocks-dropdown');
const intervalSelect = document.getElementById('interval-select');
const dateFromInput = document.getElementById('date-from');
const dateToInput = document.getElementById('date-to');
const analyzeBtn = document.getElementById('analyze-btn');
const loadingOverlay = document.getElementById('loading-overlay');
const returnsChart = document.getElementById('returns-chart');
const statsTable = document.getElementById('stats-table');
const statsTitle = document.getElementById('stats-title');
const priceChart = document.getElementById('price-chart');
const detailsStockSelect = document.getElementById('details-stock-select');
const detailsTableContainer = document.getElementById('details-table-container');
const detailsTable = document.getElementById('details-table');

// Initialize the application
document.addEventListener('DOMContentLoaded', async function() {
    showLoading();
    try {
        // Discover available data files
        availableStocks = await discoverDataFiles();
        console.log('Discovered stocks:', availableStocks);
        
        // Initialize the interface
        initializeMultiSelect();
        setupEventListeners();
        
        // Restore last saved filter values
        restoreFilterValues();
    } catch (error) {
        console.error('Error initializing application:', error);
        showError('Failed to load data files. Please check that data files are available in the data folder.');
    } finally {
        hideLoading();
    }
});

// Initialize multi-select dropdown
function initializeMultiSelect() {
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
    stocksSelect.addEventListener('click', function() {
        const isActive = stocksSelect.classList.contains('active');
        if (isActive) {
            closeDropdown();
        } else {
            openDropdown();
        }
    });
    
    document.addEventListener('click', function(e) {
        if (!stocksSelect.contains(e.target) && !stocksDropdown.contains(e.target)) {
            closeDropdown();
        }
    });
    
    // Save filter values when they change
    intervalSelect.addEventListener('change', saveFilterValues);
    dateFromInput.addEventListener('change', saveFilterValues);
    dateToInput.addEventListener('change', saveFilterValues);
    
    analyzeBtn.addEventListener('click', analyzeReturns);
    updateAnalyzeButton();
    
    // Details stock selector
    detailsStockSelect.addEventListener('change', function() {
        const selectedStock = this.value;
        if (selectedStock && detailedReturnsData[selectedStock]) {
            showDetailsTable(selectedStock);
        } else {
            hideDetailsTable();
        }
    });
}

function openDropdown() {
    stocksSelect.classList.add('active');
    stocksDropdown.classList.add('show');
}

function closeDropdown() {
    stocksSelect.classList.remove('active');
    stocksDropdown.classList.remove('show');
}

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
    updateAnalyzeButton();
    
    // Save the updated filter values
    saveFilterValues();
}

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

function updateAnalyzeButton() {
    analyzeBtn.disabled = selectedStocks.length === 0;
}

// Save filter values to localStorage
function saveFilterValues() {
    const filterValues = {
        selectedStocks: selectedStocks,
        interval: intervalSelect.value,
        dateFrom: dateFromInput.value,
        dateTo: dateToInput.value
    };
    
    localStorage.setItem('stockAnalysisFilters', JSON.stringify(filterValues));
    console.log('Filter values saved:', filterValues);
}

// Restore filter values from localStorage
function restoreFilterValues() {
    try {
        const savedFilters = localStorage.getItem('stockAnalysisFilters');
        if (!savedFilters) {
            console.log('No saved filter values found');
            return;
        }
        
        const filterValues = JSON.parse(savedFilters);
        console.log('Restoring filter values:', filterValues);
        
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
            
            // Update the display
            updateSelectedStocksDisplay();
            updateAnalyzeButton();
        }
        
        // Show a brief notification that values were restored
        if (filterValues.selectedStocks?.length > 0 || filterValues.dateFrom || filterValues.dateTo) {
            showRestoredNotification();
        }
        
    } catch (error) {
        console.error('Error restoring filter values:', error);
        // Clear corrupted data
        localStorage.removeItem('stockAnalysisFilters');
    }
}

// Clear saved filter values
function clearSavedFilterValues() {
    localStorage.removeItem('stockAnalysisFilters');
    console.log('Saved filter values cleared');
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

function showLoading() {
    loadingOverlay.classList.add('show');
}

function hideLoading() {
    loadingOverlay.classList.remove('show');
}

function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.replace(/"/g, '').trim());
        if (values.length >= headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index];
            });
            data.push(row);
        }
    }
    
    return data;
}

function parseExcel(arrayBuffer) {
    try {
        // First try to parse as HTML (since some .xls files are actually HTML tables)
        const textDecoder = new TextDecoder('utf-8');
        const htmlContent = textDecoder.decode(arrayBuffer);
        
        if (htmlContent.includes('<table') || htmlContent.includes('<tr>') || htmlContent.includes('<td>')) {
            // Parse as HTML table
            return parseHTMLTable(htmlContent);
        }
        
        // Try to parse as actual Excel file
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON with header row
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (jsonData.length < 2) {
            throw new Error('Excel file must have at least a header row and one data row');
        }
        
        const headers = jsonData[0];
        const data = [];
        
        for (let i = 1; i < jsonData.length; i++) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = jsonData[i][index] || '';
            });
            data.push(row);
        }
        
        return data;
    } catch (error) {
        console.error('Error parsing Excel file:', error);
        throw new Error(`Failed to parse Excel file: ${error.message}`);
    }
}

function parseHTMLTable(htmlContent) {
    try {
        console.log('Parsing HTML content, length:', htmlContent.length);
        
        // Create a temporary DOM parser
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlContent, 'text/html');
        const table = doc.querySelector('table');
        
        if (!table) {
            console.error('No table found in HTML content');
            throw new Error('No table found in HTML content');
        }
        
        const rows = table.querySelectorAll('tr');
        console.log('Found', rows.length, 'rows in table');
        
        const data = [];
        
        // Find the header row (look for the row with "NAV date" or similar)
        let headerRowIndex = -1;
        let headers = [];
        
        for (let i = 0; i < rows.length; i++) {
            const cells = rows[i].querySelectorAll('th, td');
            const cellTexts = Array.from(cells).map(cell => cell.textContent.trim());
            
            console.log(`Row ${i}:`, cellTexts);
            
            // Look for the specific header row with the 4 expected columns
            if (cellTexts.length >= 4 && 
                cellTexts.some(text => text.toLowerCase().includes('net asset value')) &&
                cellTexts.some(text => text.toLowerCase().includes('repurchase price')) &&
                cellTexts.some(text => text.toLowerCase().includes('sale price')) &&
                cellTexts.some(text => text.toLowerCase().includes('nav date'))) {
                headerRowIndex = i;
                headers = cellTexts;
                console.log('Found header row at index', i, ':', headers);
                break;
            }
        }
        
        if (headerRowIndex === -1) {
            console.error('Could not find header row in HTML table');
            throw new Error('Could not find header row in HTML table');
        }
        
        // Parse data rows
        let dataRowCount = 0;
        for (let i = headerRowIndex + 1; i < rows.length; i++) {
            const cells = rows[i].querySelectorAll('td');
            if (cells.length === 0) continue;
            
            const cellTexts = Array.from(cells).map(cell => cell.textContent.trim());
            
            if (cellTexts.length >= headers.length && cellTexts[0] !== '') {
                const row = {};
                headers.forEach((header, index) => {
                    row[header] = cellTexts[index] || '';
                });
                data.push(row);
                dataRowCount++;
            }
        }
        
        console.log('Parsed', dataRowCount, 'data rows from HTML table');
        return data;
    } catch (error) {
        console.error('Error in parseHTMLTable:', error);
        throw error;
    }
}

// Parse JSON data with NAV structure
function parseJSON(jsonText) {
    try {
        console.log('Parsing JSON content, length:', jsonText.length);
        
        const jsonData = JSON.parse(jsonText);
        console.log('Parsed JSON structure:', jsonData);
        
        // Handle different JSON structures
        let dataArray = [];
        
        if (jsonData.data && Array.isArray(jsonData.data)) {
            // Structure: { "meta": {...}, "data": [{ "date": "...", "nav": "..." }], "status": "..." }
            dataArray = jsonData.data;
        } else if (Array.isArray(jsonData)) {
            // Structure: [{ "date": "...", "nav": "..." }]
            dataArray = jsonData;
        } else {
            throw new Error('Invalid JSON structure: expected "data" array or direct array');
        }
        
        console.log('Found', dataArray.length, 'data points in JSON');
        
        // Convert to standard format
        const data = dataArray.map(item => {
            if (!item.date || !item.nav) {
                console.warn('Skipping item without date or nav:', item);
                return null;
            }
            
            return {
                date: item.date,
                'Net Asset Value': item.nav
            };
        }).filter(item => item !== null);
        
        console.log('Converted', data.length, 'valid data points from JSON');
        return data;
        
    } catch (error) {
        console.error('Error in parseJSON:', error);
        throw error;
    }
}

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

async function loadStockData(stock) {
    const allData = [];
    
    for (const filename of stock.files) {
        try {
            const filepath = stock.folder ? `data/${stock.folder}/${filename}` : `data/${filename}`; //`${filename}`; //
            const response = await fetch(filepath);
            
            if (!response.ok) {
                console.warn(`Could not load ${filepath}: ${response.statusText}`);
                continue;
            }
            
            let data;
            const fileExtension = filename.toLowerCase().split('.').pop();
            
            if (fileExtension === 'xls' || fileExtension === 'xlsx') {
                // Handle Excel files
                const arrayBuffer = await response.arrayBuffer();
                data = parseExcel(arrayBuffer);
            } else if (fileExtension === 'html') {
                // Handle HTML files
                const htmlText = await response.text();
                data = parseHTMLTable(htmlText);
            } else if (fileExtension === 'json') {
                // Handle JSON files
                const jsonText = await response.text();
                data = parseJSON(jsonText);
            } else {
                // Handle CSV files
                const csvText = await response.text();
                data = parseCSV(csvText);
            }
            
            const processedData = data.map(row => {
                let dateValue, closeValue;
                
                // Handle different CSV formats
                if (row.Date) {
                    // Format: Date,Open,High,Low,Close,Adj Close,Volume
                    dateValue = parseDate(row.Date);
                    closeValue = parseFloat(row.Close) || parseFloat(row['Adj Close']);
                } else if (row.DateTime) {
                    // Format: "DateTime","NIFTY200 MOMENTUM 30"
                    dateValue = parseDate(row.DateTime.split(' ')[0]);
                    closeValue = parseFloat(row['NIFTY200 MOMENTUM 30']);
                } else if (row['Index Name'] && row['Date']) {
                    // Format: "Index Name","Date","Open","High","Low","Close"
                    dateValue = parseDate(row['Date']);
                    closeValue = parseFloat(row['Close']);
                } else if (row['NAV date'] && row['Net Asset Value']) {
                    // Format for mutual fund NAV data: "Net Asset Value","Repurchase Price","Sale Price","NAV date"
                    dateValue = parseDate(row['NAV date']);
                    closeValue = parseFloat(row['Net Asset Value']);
                } else if (row.date && row['Net Asset Value']) {
                    // Format for JSON NAV data: { "date": "...", "nav": "..." } converted to { "date": "...", "Net Asset Value": "..." }
                    dateValue = parseDate(row.date);
                    closeValue = parseFloat(row['Net Asset Value']);
                } else {
                    // Try to find any date and close column
                    const dateKeys = Object.keys(row).filter(key => 
                        key.toLowerCase().includes('date') || key.toLowerCase().includes('time')
                    );
                    const closeKeys = Object.keys(row).filter(key => 
                        key.toLowerCase().includes('close') || key.toLowerCase().includes('price') || key.toLowerCase().includes('nav')
                    );
                    
                    if (dateKeys.length > 0 && closeKeys.length > 0) {
                        dateValue = parseDate(row[dateKeys[0]]);
                        closeValue = parseFloat(row[closeKeys[0]]);
                    } else {
                        // Last resort - try to find numeric values
                        const numericKeys = Object.keys(row).filter(key => !isNaN(parseFloat(row[key])));
                        if (numericKeys.length > 0) {
                            dateValue = parseDate(row[Object.keys(row)[1]] || row[Object.keys(row)[0]]);
                            closeValue = parseFloat(row[numericKeys[numericKeys.length - 1]]);
                        }
                    }
                }
                
                return {
                    date: dateValue,
                    close: closeValue,
                    valid: !isNaN(closeValue) && dateValue instanceof Date && !isNaN(dateValue)
                };
            }).filter(item => item.valid);
            
            allData.push(...processedData);
        } catch (error) {
            console.error(`Error loading ${filename}:`, error);
        }
    }
    
    allData.sort((a, b) => a.date - b.date);
    const uniqueData = [];
    const seenDates = new Set();
    
    for (const item of allData) {
        const dateKey = item.date.toDateString();
        if (!seenDates.has(dateKey)) {
            seenDates.add(dateKey);
            uniqueData.push(item);
        }
    }
    
    console.log(`[script.js] Loaded ${uniqueData.length} data points for ${stock.name}`);
    
    // Apply stock split adjustments
    console.log(`[script.js] DEBUG: About to apply split adjustments for stock.id: "${stock.id}"`);
    console.log(`[script.js] DEBUG: Stock object:`, stock);
    console.log(`[script.js] DEBUG: Available splits:`, Object.keys(stockSplits));
    
    const adjustedData = applyStockSplitAdjustments(stock.id, uniqueData);
    
    console.log(`[script.js] DEBUG: Original data length: ${uniqueData.length}, Adjusted data length: ${adjustedData.length}`);
    if (uniqueData.length > 0 && adjustedData.length > 0) {
        console.log(`[script.js] DEBUG: Sample original data:`, uniqueData[0]);
        console.log(`[script.js] DEBUG: Sample adjusted data:`, adjustedData[0]);
    }
    
    return adjustedData;
}

function calculateAllTimeHighs(data, filteredStartDates) {
    const athData = [];
    
    for (let i = 0; i < filteredStartDates.length; i++) {
        const currentDate = filteredStartDates[i].date;
        const currentPrice = filteredStartDates[i].close;
        
        // Find the index of current date in the full data
        const currentIndex = data.findIndex(item => item.date.getTime() === currentDate.getTime());
        
        if (currentIndex === -1) continue;
        
        // Check if current price is higher than all previous prices
        let isATH = true;
        const bufferedPrice = currentPrice * (1 + ATH_ALLOWANCE_PERCENT / 100);
        
        for (let j = 0; j < currentIndex; j++) {
            if (data[j].close >= bufferedPrice) {
                isATH = false;
                break;
            }
        }
        
        athData.push({
            date: currentDate,
            isATH: isATH ? 1 : 0
        });
    }
    
    return athData;
}

function calculate52WeekHighsAndLows(data, filteredStartDates) {
    const weeklyData = [];
    
    for (let i = 0; i < filteredStartDates.length; i++) {
        const currentDate = filteredStartDates[i].date;
        const currentPrice = filteredStartDates[i].close;
        
        // Find the index of current date in the full data
        const currentIndex = data.findIndex(item => item.date.getTime() === currentDate.getTime());
        
        if (currentIndex === -1) continue;
        
        // Calculate date 52 weeks (364 days) ago
        const fiftyTwoWeeksAgo = new Date(currentDate);
        fiftyTwoWeeksAgo.setDate(fiftyTwoWeeksAgo.getDate() - 364);
        
        // Find data points within the last 52 weeks (including current date)
        const last52WeeksData = data.slice(0, currentIndex + 1).filter(item => 
            item.date >= fiftyTwoWeeksAgo && item.date <= currentDate
        );
        
        if (last52WeeksData.length === 0) {
            weeklyData.push({
                date: currentDate,
                is52WeekHigh: 0,
                is52WeekLow: 0
            });
            continue;
        }
        
        // Find highest and lowest prices in the last 52 weeks
        const highest52WeekPrice = Math.max(...last52WeeksData.map(item => item.close));
        const lowest52WeekPrice = Math.min(...last52WeeksData.map(item => item.close));
        
        // Check if current price is 52-week high or low (with allowance for both)
        const buffered52WeekPrice = currentPrice * (1 + WEEK52_ALLOWANCE_PERCENT / 100);
        const is52WeekHigh = (buffered52WeekPrice >= highest52WeekPrice) ? 1 : 0;
        const buffered52WeekLowPrice = currentPrice * (1 - WEEK52_ALLOWANCE_PERCENT / 100);
        const is52WeekLow = (buffered52WeekLowPrice <= lowest52WeekPrice) ? 1 : 0;
        
        weeklyData.push({
            date: currentDate,
            is52WeekHigh: is52WeekHigh,
            is52WeekLow: is52WeekLow
        });
    }
    
    return weeklyData;
}

function calculateReturns(data, interval, fromDate, toDate) {
    const filteredStartDates = data.filter(item => 
        item.date >= fromDate && item.date <= toDate
    );
    
    if (filteredStartDates.length === 0) return [];
    
    const returns = [];
    
    // Calculate all-time high data for filtered dates
    const athData = calculateAllTimeHighs(data, filteredStartDates);
    
    // Calculate 52-week high/low data for filtered dates
    const weeklyData = calculate52WeekHighsAndLows(data, filteredStartDates);
    
    // For each start date in the filtered period, calculate return using ALL available data
    for (let i = 0; i < filteredStartDates.length; i++) {
        const startDate = filteredStartDates[i].date;
        const startPrice = filteredStartDates[i].close;
        
        // Calculate the target end date based on interval
        const targetEndDate = getTargetEndDate(startDate, interval);
        
        // Find the nearest date <= targetEndDate using ALL available data
        const endDataPoint = findNearestEndDateInFullData(data, targetEndDate, startDate);
        
        if (endDataPoint && endDataPoint.date > startDate) {
            const endPrice = endDataPoint.close;
            const returnPct = ((endPrice - startPrice) / startPrice) * 100;
            const period = Math.round((endDataPoint.date - startDate) / (1000 * 60 * 60 * 24));
            
            // Find corresponding ATH data
            const athEntry = athData.find(ath => ath.date.getTime() === startDate.getTime());
            const allTimeHigh = athEntry ? athEntry.isATH : 0;
            
            // Find corresponding 52-week high/low data
            const weeklyEntry = weeklyData.find(weekly => weekly.date.getTime() === startDate.getTime());
            const week52High = weeklyEntry ? weeklyEntry.is52WeekHigh : 0;
            const week52Low = weeklyEntry ? weeklyEntry.is52WeekLow : 0;
            
            returns.push({
                date: startDate,        // For chart: x-axis
                return: returnPct,      // For chart: y-axis
                close: startPrice,      // Start price (same as startPrice)
                endDate: endDataPoint.date,   // End date
                endPrice: endPrice,     // End price
                period: period,         // Period in days
                allTimeHigh: allTimeHigh, // 1 if ATH, 0 if not
                week52High: week52High,   // 1 if 52-week high, 0 if not
                week52Low: week52Low      // 1 if 52-week low, 0 if not
            });
        }
    }
    
    return returns;
}

// Function removed - we now reuse the detailed data from calculateReturns

function getTargetEndDate(startDate, interval) {
    const targetDate = new Date(startDate);
    
    switch (interval) {
        case 'daily':
            targetDate.setDate(targetDate.getDate() + 1);
            break;
        case 'weekly':
            targetDate.setDate(targetDate.getDate() + 7);
            break;
        case 'monthly':
            targetDate.setMonth(targetDate.getMonth() + 1);
            break;
        case 'yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 1);
            break;
        case '3yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 3);
            break;
        case '5yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 5);
            break;
        case '10yearly':
            targetDate.setFullYear(targetDate.getFullYear() + 10);
            break;
        default:
            throw new Error(`Unknown interval: ${interval}`);
    }
    
    return targetDate;
}

function getIntervalDisplayName(interval) {
    switch (interval) {
        case 'daily':
            return 'Daily';
        case 'weekly':
            return 'Weekly';
        case 'monthly':
            return 'Monthly';
        case 'yearly':
            return 'Yearly';
        case '3yearly':
            return '3-Year';
        case '5yearly':
            return '5-Year';
        case '10yearly':
            return '10-Year';
        default:
            return interval.charAt(0).toUpperCase() + interval.slice(1);
    }
}

function findNearestEndDate(data, targetEndDate, startIndex) {
    let bestMatch = null;
    let bestMatchIndex = -1;
    
    // Look for the nearest date <= targetEndDate, starting from startIndex + 1
    // We want the LATEST date that is still <= targetEndDate
    for (let i = startIndex + 1; i < data.length; i++) {
        const currentDate = data[i].date;
        
        if (currentDate <= targetEndDate) {
            bestMatch = data[i];
            bestMatchIndex = i;
        } else {
            // If we've gone past the target date, we have our best match
            break;
        }
    }
    
    // If no match found within the target date, and we have data after start date,
    // use the first available data point after start date (this handles edge cases)
    if (!bestMatch && data.length > startIndex + 1) {
        bestMatch = data[startIndex + 1];
    }
    
    return bestMatch;
}

function findNearestEndDateInFullData(data, targetEndDate, startDate) {
    let bestMatch = null;
    
    // Search through ALL data to find the nearest date <= targetEndDate that is > startDate
    // We want the LATEST date that is still <= targetEndDate and > startDate
    for (let i = 0; i < data.length; i++) {
        const currentDate = data[i].date;
        
        // Only consider dates that are after the start date and <= target end date
        if (currentDate > startDate && currentDate <= targetEndDate) {
            bestMatch = data[i];
        } else if (currentDate > targetEndDate) {
            // If we've gone past the target date, we have our best match
            break;
        }
    }
    
    return bestMatch;
}

// Helper function to calculate CAGR (Compound Annual Growth Rate)
function calculateCAGR(avgReturn, interval) {
    if (avgReturn === 0) return 0;
    
    // Convert interval to periods per year for CAGR calculation
    let periodsPerYear;
    switch (interval) {
        case 'daily':
            periodsPerYear = 252; // Trading days per year
            break;
        case 'weekly':
            periodsPerYear = 52;
            break;
        case 'monthly':
            periodsPerYear = 12;
            break;
        case 'yearly':
            periodsPerYear = 1;
            break;
        case '3yearly':
            periodsPerYear = 1/3;
            break;
        case '5yearly':
            periodsPerYear = 1/5;
            break;
        case '10yearly':
            periodsPerYear = 1/10;
            break;
        default:
            periodsPerYear = 12; // Default to monthly
    }
    
    // CAGR formula: (1 + avgReturn/100)^periodsPerYear - 1
    const cagr = Math.pow(1 + avgReturn/100, periodsPerYear) - 1;
    return cagr * 100; // Convert to percentage
}

// Aggregation functions removed as we now calculate returns for each individual day

function calculateStatistics(returns) {
    if (returns.length === 0) return {};
    
    const returnValues = returns.map(r => r.return);
    const sum = returnValues.reduce((a, b) => a + b, 0);
    const mean = sum / returnValues.length;
    
    const squaredDiffs = returnValues.map(r => Math.pow(r - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returnValues.length;
    const stdDev = Math.sqrt(variance);
    
    const sortedReturns = [...returnValues].sort((a, b) => a - b);
    const minReturn = sortedReturns[0];
    const maxReturn = sortedReturns[sortedReturns.length - 1];
    
    // Count positive and negative returns
    const positiveReturns = returnValues.filter(r => r > 0).length;
    const negativeReturns = returnValues.filter(r => r < 0).length;
    const zeroReturns = returnValues.filter(r => r === 0).length;
    
    // Count ATH days
    const athDays = returns.filter(r => r.allTimeHigh === 1).length;
    
    // Count 52-week high/low days
    const week52HighDays = returns.filter(r => r.week52High === 1).length;
    const week52LowDays = returns.filter(r => r.week52Low === 1).length;
    
    // Calculate positive returns during significant price events
    const athReturns = returns.filter(r => r.allTimeHigh === 1);
    const week52HighReturns = returns.filter(r => r.week52High === 1);
    const week52LowReturns = returns.filter(r => r.week52Low === 1);
    
    const athPositiveReturns = athReturns.filter(r => r.return > 0).length;
    const week52HighPositiveReturns = week52HighReturns.filter(r => r.return > 0).length;
    const week52LowPositiveReturns = week52LowReturns.filter(r => r.return > 0).length;
    
    const athPositiveRate = athReturns.length > 0 ? (athPositiveReturns / athReturns.length * 100) : 0;
    const week52HighPositiveRate = week52HighReturns.length > 0 ? (week52HighPositiveReturns / week52HighReturns.length * 100) : 0;
    const week52LowPositiveRate = week52LowReturns.length > 0 ? (week52LowPositiveReturns / week52LowReturns.length * 100) : 0;
    
    // Calculate average period length
    const periods = returns.map(r => r.period || 0);
    const avgPeriod = periods.reduce((a, b) => a + b, 0) / periods.length;
    
    // Calculate cumulative return
    let cumulativeReturn = 1;
    returnValues.forEach(r => {
        cumulativeReturn *= (1 + r / 100);
    });
    const totalReturn = (cumulativeReturn - 1) * 100;
    
    // Calculate CAGR (Compound Annual Growth Rate)
    const cagr = calculateCAGR(mean, intervalSelect.value);
    
    return {
        count: returns.length,
        mean: mean,
        cagr: cagr,
        variance: variance,
        minReturn: minReturn,
        maxReturn: maxReturn,
        positiveReturns: positiveReturns,
        negativeReturns: negativeReturns,
        zeroReturns: zeroReturns,
        athDays: athDays,
        week52HighDays: week52HighDays,
        week52LowDays: week52LowDays,
        athPositiveReturns: athPositiveReturns,
        week52HighPositiveReturns: week52HighPositiveReturns,
        week52LowPositiveReturns: week52LowPositiveReturns,
        athPositiveRate: athPositiveRate,
        week52HighPositiveRate: week52HighPositiveRate,
        week52LowPositiveRate: week52LowPositiveRate,
        stdDev: stdDev,
        totalReturn: totalReturn,
        avgPeriod: avgPeriod,
        returns: returns // Keep the returns data for highest return analysis
    };
}

function calculate52WeekHighStatistics(allReturnsData) {
    const stockStats = [];
    
    // Calculate statistics for each stock individually
    Object.entries(allReturnsData).forEach(([stockId, returns]) => {
        // Filter to get only 52-week high days for this stock
        const week52HighReturns = returns.filter(r => r.week52High === 1);
        
        // Find stock name
        const stock = availableStocks.find(s => s.id === stockId);
        const stockName = stock ? stock.name : stockId;
        
        if (week52HighReturns.length === 0) {
            stockStats.push({
                name: stockName,
                count: 0,
                mean: 0,
                cagr: 0,
                stdDev: 0,
                minReturn: 0,
                maxReturn: 0,
                positiveReturns: 0,
                negativeReturns: 0,
                positiveRate: 0,
                negativeRate: 0
            });
            return;
        }
        
        // Calculate statistics using same logic as calculateStatistics()
        const returnValues = week52HighReturns.map(r => r.return);
        const sum = returnValues.reduce((a, b) => a + b, 0);
        const mean = sum / returnValues.length;
        
        const squaredDiffs = returnValues.map(r => Math.pow(r - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returnValues.length;
        const stdDev = Math.sqrt(variance);
        
        const sortedReturns = [...returnValues].sort((a, b) => a - b);
        const minReturn = sortedReturns[0];
        const maxReturn = sortedReturns[sortedReturns.length - 1];
        
        // Count positive and negative returns
        const positiveReturns = returnValues.filter(r => r > 0).length;
        const negativeReturns = returnValues.filter(r => r < 0).length;
        
        const positiveRate = (positiveReturns / returnValues.length) * 100;
        const negativeRate = (negativeReturns / returnValues.length) * 100;
        
        // Calculate CAGR for 52-week high days
        const cagr = calculateCAGR(mean, intervalSelect.value);
        
        stockStats.push({
            name: stockName,
            count: week52HighReturns.length,
            mean: mean,
            cagr: cagr,
            stdDev: stdDev,
            minReturn: minReturn,
            maxReturn: maxReturn,
            positiveReturns: positiveReturns,
            negativeReturns: negativeReturns,
            positiveRate: positiveRate,
            negativeRate: negativeRate
        });
    });
    
    return stockStats;
}

function calculate52WeekLowStatistics(allReturnsData) {
    const stockStats = [];
    
    // Calculate statistics for each stock individually
    Object.entries(allReturnsData).forEach(([stockId, returns]) => {
        // Filter to get only 52-week low days for this stock
        const week52LowReturns = returns.filter(r => r.week52Low === 1);
        
        // Find stock name
        const stock = availableStocks.find(s => s.id === stockId);
        const stockName = stock ? stock.name : stockId;
        
        if (week52LowReturns.length === 0) {
            stockStats.push({
                name: stockName,
                count: 0,
                mean: 0,
                cagr: 0,
                stdDev: 0,
                minReturn: 0,
                maxReturn: 0,
                positiveReturns: 0,
                negativeReturns: 0,
                positiveRate: 0,
                negativeRate: 0
            });
            return;
        }
        
        // Calculate statistics using same logic as calculateStatistics()
        const returnValues = week52LowReturns.map(r => r.return);
        const sum = returnValues.reduce((a, b) => a + b, 0);
        const mean = sum / returnValues.length;
        
        const squaredDiffs = returnValues.map(r => Math.pow(r - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returnValues.length;
        const stdDev = Math.sqrt(variance);
        
        const sortedReturns = [...returnValues].sort((a, b) => a - b);
        const minReturn = sortedReturns[0];
        const maxReturn = sortedReturns[sortedReturns.length - 1];
        
        // Count positive and negative returns
        const positiveReturns = returnValues.filter(r => r > 0).length;
        const negativeReturns = returnValues.filter(r => r < 0).length;
        
        const positiveRate = (positiveReturns / returnValues.length) * 100;
        const negativeRate = (negativeReturns / returnValues.length) * 100;
        
        // Calculate CAGR for 52-week low days
        const cagr = calculateCAGR(mean, intervalSelect.value);
        
        stockStats.push({
            name: stockName,
            count: week52LowReturns.length,
            mean: mean,
            cagr: cagr,
            stdDev: stdDev,
            minReturn: minReturn,
            maxReturn: maxReturn,
            positiveReturns: positiveReturns,
            negativeReturns: negativeReturns,
            positiveRate: positiveRate,
            negativeRate: negativeRate
        });
    });
    
    return stockStats;
}

function calculateAllTimeHighStatistics(allReturnsData) {
    const stockStats = [];
    
    // Calculate statistics for each stock individually
    Object.entries(allReturnsData).forEach(([stockId, returns]) => {
        // Filter to get only all-time high days for this stock
        const allTimeHighReturns = returns.filter(r => r.allTimeHigh === 1);
        
        // Find stock name
        const stock = availableStocks.find(s => s.id === stockId);
        const stockName = stock ? stock.name : stockId;
        
        if (allTimeHighReturns.length === 0) {
            stockStats.push({
                name: stockName,
                count: 0,
                mean: 0,
                cagr: 0,
                stdDev: 0,
                minReturn: 0,
                maxReturn: 0,
                positiveReturns: 0,
                negativeReturns: 0,
                positiveRate: 0,
                negativeRate: 0
            });
            return;
        }
        
        // Calculate statistics using same logic as calculateStatistics()
        const returnValues = allTimeHighReturns.map(r => r.return);
        const sum = returnValues.reduce((a, b) => a + b, 0);
        const mean = sum / returnValues.length;
        
        const squaredDiffs = returnValues.map(r => Math.pow(r - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / returnValues.length;
        const stdDev = Math.sqrt(variance);
        
        const sortedReturns = [...returnValues].sort((a, b) => a - b);
        const minReturn = sortedReturns[0];
        const maxReturn = sortedReturns[sortedReturns.length - 1];
        
        // Count positive and negative returns
        const positiveReturns = returnValues.filter(r => r > 0).length;
        const negativeReturns = returnValues.filter(r => r < 0).length;
        
        const positiveRate = (positiveReturns / returnValues.length) * 100;
        const negativeRate = (negativeReturns / returnValues.length) * 100;
        
        // Calculate CAGR for all-time high days
        const cagr = calculateCAGR(mean, intervalSelect.value);
        
        stockStats.push({
            name: stockName,
            count: allTimeHighReturns.length,
            mean: mean,
            cagr: cagr,
            stdDev: stdDev,
            minReturn: minReturn,
            maxReturn: maxReturn,
            positiveReturns: positiveReturns,
            negativeReturns: negativeReturns,
            positiveRate: positiveRate,
            negativeRate: negativeRate
        });
    });
    
    return stockStats;
}

function display52WeekHighStatistics(stockStats) {
    const container = document.getElementById('week52-high-stats-table');
    
    if (stockStats.length === 0) {
        container.innerHTML = '<div class="no-data">No data available for 52-week high statistics</div>';
        return;
    }
    
    // Create table header with stock names as columns
    const headerRow = `
        <tr>
            <th class="metric-header">Metric</th>
            ${stockStats.map(stat => `<th class="stock-header">${stat.name}</th>`).join('')}
        </tr>
    `;
    
    // Define metrics to display (similar to main statistics table)
    const metricsRows = [
        {
            label: '# of 52W High Days',
            getValue: (stat) => stat.count.toString(),
            getClass: () => 'highlight'
        },
        {
            label: 'Average Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.mean.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.mean >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'CAGR (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.cagr.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.cagr >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Standard Deviation (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.stdDev.toFixed(2),
            getClass: () => ''
        },
        {
            label: 'Min Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.minReturn.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.minReturn >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Max Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.maxReturn.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.maxReturn >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Positive Returns',
            getValue: (stat) => {
                if (stat.count === 0) return 'N/A';
                return `${stat.positiveReturns} (${stat.positiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.count === 0 ? '' : 'positive'
        },
        {
            label: 'Negative Returns',
            getValue: (stat) => {
                if (stat.count === 0) return 'N/A';
                return `${stat.negativeReturns} (${stat.negativeRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.count === 0 ? '' : 'negative'
        }
    ];
    
    // Create table rows for each metric
    const tableRows = metricsRows.map(metric => `
        <tr>
            <td class="metric-label">${metric.label}</td>
            ${stockStats.map(stat => `
                <td class="metric-value ${metric.getClass(stat)}">${metric.getValue(stat)}</td>
            `).join('')}
        </tr>
    `).join('');
    
    const tableHTML = `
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
    
    container.innerHTML = tableHTML;
}

function display52WeekLowStatistics(stockStats) {
    const container = document.getElementById('week52-low-stats-table');
    
    if (stockStats.length === 0) {
        container.innerHTML = '<div class="no-data">No data available for 52-week low statistics</div>';
        return;
    }
    
    // Create table header with stock names as columns
    const headerRow = `
        <tr>
            <th class="metric-header">Metric</th>
            ${stockStats.map(stat => `<th class="stock-header">${stat.name}</th>`).join('')}
        </tr>
    `;
    
    // Define metrics to display (similar to main statistics table)
    const metricsRows = [
        {
            label: '# of 52W Low Days',
            getValue: (stat) => stat.count.toString(),
            getClass: () => 'highlight'
        },
        {
            label: 'Average Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.mean.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.mean >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'CAGR (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.cagr.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.cagr >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Standard Deviation (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.stdDev.toFixed(2),
            getClass: () => ''
        },
        {
            label: 'Min Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.minReturn.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.minReturn >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Max Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.maxReturn.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.maxReturn >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Positive Returns',
            getValue: (stat) => {
                if (stat.count === 0) return 'N/A';
                return `${stat.positiveReturns} (${stat.positiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.count === 0 ? '' : 'positive'
        },
        {
            label: 'Negative Returns',
            getValue: (stat) => {
                if (stat.count === 0) return 'N/A';
                return `${stat.negativeReturns} (${stat.negativeRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.count === 0 ? '' : 'negative'
        }
    ];
    
    // Create table rows for each metric
    const tableRows = metricsRows.map(metric => `
        <tr>
            <td class="metric-label">${metric.label}</td>
            ${stockStats.map(stat => `
                <td class="metric-value ${metric.getClass(stat)}">${metric.getValue(stat)}</td>
            `).join('')}
        </tr>
    `).join('');
    
    const tableHTML = `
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
    
    container.innerHTML = tableHTML;
}

function displayAllTimeHighStatistics(stockStats) {
    const container = document.getElementById('all-time-high-stats-table');
    
    if (stockStats.length === 0) {
        container.innerHTML = '<div class="no-data">No data available for all-time high statistics</div>';
        return;
    }
    
    // Create table header with stock names as columns
    const headerRow = `
        <tr>
            <th class="metric-header">Metric</th>
            ${stockStats.map(stat => `<th class="stock-header">${stat.name}</th>`).join('')}
        </tr>
    `;
    
    // Define metrics to display (similar to main statistics table)
    const metricsRows = [
        {
            label: '# of All Time High Days',
            getValue: (stat) => stat.count.toString(),
            getClass: () => 'highlight'
        },
        {
            label: 'Average Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.mean.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.mean >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'CAGR (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.cagr.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.cagr >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Standard Deviation (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.stdDev.toFixed(2),
            getClass: () => ''
        },
        {
            label: 'Min Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.minReturn.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.minReturn >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Max Return (%)',
            getValue: (stat) => stat.count === 0 ? 'N/A' : stat.maxReturn.toFixed(2),
            getClass: (stat) => stat.count === 0 ? '' : (stat.maxReturn >= 0 ? 'positive' : 'negative')
        },
        {
            label: 'Positive Returns',
            getValue: (stat) => {
                if (stat.count === 0) return 'N/A';
                return `${stat.positiveReturns} (${stat.positiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.count === 0 ? '' : 'positive'
        },
        {
            label: 'Negative Returns',
            getValue: (stat) => {
                if (stat.count === 0) return 'N/A';
                return `${stat.negativeReturns} (${stat.negativeRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.count === 0 ? '' : 'negative'
        }
    ];
    
    // Create table rows for each metric
    const tableRows = metricsRows.map(metric => `
        <tr>
            <td class="metric-label">${metric.label}</td>
            ${stockStats.map(stat => `
                <td class="metric-value ${metric.getClass(stat)}">${metric.getValue(stat)}</td>
            `).join('')}
        </tr>
    `).join('');
    
    const tableHTML = `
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
    
    container.innerHTML = tableHTML;
}

function createChart(datasets) {
    // Properly destroy existing chart and clean up
    if (chart) {
        chart.destroy();
        chart = null;
    }
    
    // Clear any existing Chart.js instances on this canvas
    const canvas = document.getElementById('returns-chart');
    const existingChart = Chart.getChart(canvas);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const ctx = canvas.getContext('2d');
    
    const colors = [
        '#667eea', '#764ba2', '#f093fb', '#f5576c',
        '#4facfe', '#00f2fe', '#43e97b', '#38f9d7'
    ];
    
    const chartDatasets = datasets.map((dataset, index) => ({
        label: dataset.name,
        data: dataset.data.map(point => ({
            x: point.date,
            y: point.return
        })),
        borderColor: colors[index % colors.length],
        backgroundColor: colors[index % colors.length] + '20',
        fill: false,
        tension: 0.1
    }));
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: chartDatasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `${getIntervalDisplayName(intervalSelect.value)} Returns - ${new Date(dateFromInput.value).toLocaleDateString()} to ${new Date(dateToInput.value).toLocaleDateString()}`,
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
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
                        displayFormats: {
                            day: 'MMM dd',
                            week: 'MMM dd',
                            month: 'MMM yyyy',
                            year: 'yyyy'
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
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.1)'
                    }
                }
            },
            elements: {
                point: {
                    radius: 2,
                    hoverRadius: 5
                }
            }
        }
    });
}

function createPriceChart(datasets) {
    // Properly destroy existing price chart and clean up
    if (priceChartInstance) {
        priceChartInstance.destroy();
        priceChartInstance = null;
    }
    
    // Clear any existing Chart.js instances on this canvas
    const canvas = document.getElementById('price-chart');
    const existingChart = Chart.getChart(canvas);
    if (existingChart) {
        existingChart.destroy();
    }
    
    const ctx = canvas.getContext('2d');
    
    const colors = [
        '#667eea', '#764ba2', '#f093fb', '#f5576c',
        '#4facfe', '#00f2fe', '#43e97b', '#38f9d7'
    ];
    
    // Calculate average price for each dataset to determine axis assignment
    const datasetPrices = datasets.map(dataset => {
        const prices = dataset.data.map(point => point.close);
        const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
        const maxPrice = Math.max(...prices);
        return { dataset, avgPrice, maxPrice };
    });
    
    // Sort by average price to separate high and low priced stocks
    datasetPrices.sort((a, b) => a.avgPrice - b.avgPrice);
    
    // Split datasets into two groups for dual axes
    const midpoint = Math.floor(datasetPrices.length / 2);
    const leftAxisDatasets = datasetPrices.slice(0, midpoint);
    const rightAxisDatasets = datasetPrices.slice(midpoint);
    
    // If there's a significant price difference, use dual axes
    const minAvgPrice = datasetPrices[0].avgPrice;
    const maxAvgPrice = datasetPrices[datasetPrices.length - 1].avgPrice;
    const useDualAxis = (maxAvgPrice / minAvgPrice) > 10; // Use dual axis if 10x difference
    
    const priceDatasets = datasets.map((dataset, index) => {
        const isRightAxis = useDualAxis && rightAxisDatasets.some(d => d.dataset === dataset);
        
        return {
            label: dataset.name,
            data: dataset.data.map(point => ({
                x: point.date,
                y: point.close // Use the start price (close field) for each date
            })),
            borderColor: colors[index % colors.length],
            backgroundColor: colors[index % colors.length] + '20',
            fill: false,
            tension: 0.1,
            yAxisID: isRightAxis ? 'y1' : 'y'
        };
    });
    
    priceChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            datasets: priceDatasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Price Movement - ${new Date(dateFromInput.value).toLocaleDateString()} to ${new Date(dateToInput.value).toLocaleDateString()}`,
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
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
                        displayFormats: {
                            day: 'MMM dd',
                            week: 'MMM dd',
                            month: 'MMM yyyy',
                            year: 'yyyy'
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
                        text: useDualAxis ? 'Price (Lower Range)' : 'Price'
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.1)'
                    },
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(2);
                        }
                    }
                },
                ...(useDualAxis ? {
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Price (Higher Range)'
                        },
                        grid: {
                            drawOnChartArea: false, // Only show grid lines for left axis
                        },
                        ticks: {
                            callback: function(value) {
                                return value.toFixed(2);
                            }
                        }
                    }
                } : {})
            },
            elements: {
                point: {
                    radius: 2,
                    hoverRadius: 5
                }
            }
        }
    });
}



function calculateHighestReturnCounts(statsData) {
    if (statsData.length <= 1) {
        // If only one stock selected, it wins all the time - mark all returns as highest
        statsData.forEach(stat => {
            stat.returns.forEach(returnData => {
                returnData.isHighestReturn = 1;
            });
        });
        return statsData.map(stat => ({ ...stat, highestReturnCount: stat.count }));
    }
    
    // Step 1: Create a map of dates to returns for comparison
    const dateReturnMap = {};
    
    statsData.forEach(stat => {
        stat.returns.forEach(returnData => {
            const dateKey = returnData.date.getTime(); // Use timestamp for consistency
            if (!dateReturnMap[dateKey]) {
                dateReturnMap[dateKey] = [];
            }
            dateReturnMap[dateKey].push({
                stockName: stat.name,
                return: returnData.return,
                returnData: returnData // Reference to original return data
            });
        });
    });
    
    // Step 2: For each date, mark which stocks had the highest return
    Object.keys(dateReturnMap).forEach(dateKey => {
        const returnsForDate = dateReturnMap[dateKey];
        
        // Only process if all selected stocks have data for this date
        if (returnsForDate.length === statsData.length) {
            const maxReturn = Math.max(...returnsForDate.map(r => r.return));
            
            // Mark stocks that achieved the highest return
            returnsForDate.forEach(stockReturn => {
                stockReturn.returnData.isHighestReturn = (stockReturn.return === maxReturn) ? 1 : 0;
            });
        } else {
            // If not all stocks have data, mark all as 0
            returnsForDate.forEach(stockReturn => {
                stockReturn.returnData.isHighestReturn = 0;
            });
        }
    });
    
    // Step 3: Count highest return days and price event coincidences for each stock
    return statsData.map(stat => {
        const highestReturnDays = stat.returns.filter(r => r.isHighestReturn === 1);
        const highestReturnCount = highestReturnDays.length;
        
        // Count individual events (for breakdown display)
        const highestReturnAtATH = highestReturnDays.filter(r => r.allTimeHigh === 1).length;
        const highestReturnAt52WH = highestReturnDays.filter(r => r.week52High === 1).length;
        const highestReturnAt52WL = highestReturnDays.filter(r => r.week52Low === 1).length;
        
        // Count unique days with ANY significant event (no double counting)
        const highestReturnAtSignificantEvents = highestReturnDays.filter(r => 
            r.allTimeHigh === 1 || r.week52High === 1 || r.week52Low === 1
        ).length;
        
        return {
            ...stat,
            highestReturnCount: highestReturnCount,
            highestReturnAtATH: highestReturnAtATH,
            highestReturnAt52WH: highestReturnAt52WH,
            highestReturnAt52WL: highestReturnAt52WL,
            highestReturnAtSignificantEvents: highestReturnAtSignificantEvents
        };
    });
}

function updateStatistics(statsData) {
    // Update the statistics title with period information
    const intervalText = getIntervalDisplayName(intervalSelect.value);
    const fromDate = new Date(dateFromInput.value).toLocaleDateString();
    const toDate = new Date(dateToInput.value).toLocaleDateString();
    statsTitle.textContent = `${intervalText} Performance Statistics - ${fromDate} to ${toDate}`;
    
    if (statsData.length === 0) {
        statsTable.innerHTML = '<div class="no-data">No data available for statistics</div>';
        return;
    }
    
    // Calculate highest return counts
    const enhancedStatsData = calculateHighestReturnCounts(statsData);

    // Create table header
    const headerRow = `
        <tr>
            <th class="metric-header">Metric</th>
            ${enhancedStatsData.map(stat => `<th class="stock-header">${stat.name}</th>`).join('')}
        </tr>
    `;

    // Calculate total common dates for percentage calculation
    const totalCommonDates = enhancedStatsData.length > 1 ? 
        enhancedStatsData.reduce((sum, stat) => sum + stat.highestReturnCount, 0) : 
        enhancedStatsData[0]?.count || 0;

    // Create table rows for each metric
    const metricsRows = [
        {
            label: 'Returns Calculated',
            getValue: (stat) => stat.count.toString(),
            getClass: () => ''
        },
        {
            label: 'Average Return (%)',
            getValue: (stat) => stat.mean.toFixed(2),
            getClass: (stat) => stat.mean >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'CAGR (%)',
            getValue: (stat) => stat.cagr.toFixed(2),
            getClass: (stat) => stat.cagr >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Standard Deviation (%)',
            getValue: (stat) => stat.stdDev.toFixed(2),
            getClass: () => ''
        },
        {
            label: 'Min Return (%)',
            getValue: (stat) => stat.minReturn.toFixed(2),
            getClass: (stat) => stat.minReturn >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Max Return (%)',
            getValue: (stat) => stat.maxReturn.toFixed(2),
            getClass: (stat) => stat.maxReturn >= 0 ? 'positive' : 'negative'
        },
        {
            label: 'Positive Returns',
            getValue: (stat) => {
                const positivePercent = ((stat.positiveReturns / stat.count) * 100).toFixed(1);
                return `${stat.positiveReturns} (${positivePercent}%)`;
            },
            getClass: () => 'positive'
        },
        {
            label: 'Negative Returns',
            getValue: (stat) => {
                const negativePercent = ((stat.negativeReturns / stat.count) * 100).toFixed(1);
                return `${stat.negativeReturns} (${negativePercent}%)`;
            },
            getClass: () => 'negative'
        },
        {
            label: 'Times Highest Return',
            getValue: (stat) => {
                if (enhancedStatsData.length <= 1) {
                    return `${stat.highestReturnCount} (100.0%)`;
                }
                const percentage = totalCommonDates > 0 ? 
                    ((stat.highestReturnCount / totalCommonDates) * 100).toFixed(1) : 
                    '0.0';
                return `${stat.highestReturnCount} (${percentage}%)`;
            },
            getClass: () => 'highlight'
        },
        {
            label: 'Highest Returns @ Key Events',
            getValue: (stat) => {
                if (stat.highestReturnCount === 0) return 'N/A';
                const percentage = ((stat.highestReturnAtSignificantEvents / stat.highestReturnCount) * 100).toFixed(1);
                return `${stat.highestReturnAtSignificantEvents}/${stat.highestReturnCount} (${percentage}%) [ATH:${stat.highestReturnAtATH}, 52WH:${stat.highestReturnAt52WH}, 52WL:${stat.highestReturnAt52WL}]`;
            },
            getClass: (stat) => {
                if (stat.highestReturnCount === 0) return '';
                const percentage = (stat.highestReturnAtSignificantEvents / stat.highestReturnCount) * 100;
                return percentage >= 30 ? 'highlight' : '';
            }
        },
        {
            label: 'All Time High Days',
            getValue: (stat) => {
                const athPercentage = ((stat.athDays / stat.count) * 100).toFixed(1);
                return `${stat.athDays} (${athPercentage}%)`;
            },
            getClass: () => 'highlight'
        },
        {
            label: '52 Week High Days',
            getValue: (stat) => {
                const week52HighPercentage = ((stat.week52HighDays / stat.count) * 100).toFixed(1);
                return `${stat.week52HighDays} (${week52HighPercentage}%)`;
            },
            getClass: () => 'highlight'
        },
        {
            label: '52 Week Low Days',
            getValue: (stat) => {
                const week52LowPercentage = ((stat.week52LowDays / stat.count) * 100).toFixed(1);
                return `${stat.week52LowDays} (${week52LowPercentage}%)`;
            },
            getClass: () => 'negative'
        },
        {
            label: 'Positive Returns @ ATH',
            getValue: (stat) => {
                if (stat.athDays === 0) return 'N/A';
                return `${stat.athPositiveReturns}/${stat.athDays} (${stat.athPositiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.athPositiveRate >= 50 ? 'positive' : 'negative'
        },
        {
            label: 'Positive Returns @ 52W High',
            getValue: (stat) => {
                if (stat.week52HighDays === 0) return 'N/A';
                return `${stat.week52HighPositiveReturns}/${stat.week52HighDays} (${stat.week52HighPositiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.week52HighPositiveRate >= 50 ? 'positive' : 'negative'
        },
        {
            label: 'Positive Returns @ 52W Low',
            getValue: (stat) => {
                if (stat.week52LowDays === 0) return 'N/A';
                return `${stat.week52LowPositiveReturns}/${stat.week52LowDays} (${stat.week52LowPositiveRate.toFixed(1)}%)`;
            },
            getClass: (stat) => stat.week52LowPositiveRate >= 50 ? 'positive' : 'negative'
        }
    ];

    const tableRows = metricsRows.map(metric => `
        <tr>
            <td class="metric-label">${metric.label}</td>
            ${enhancedStatsData.map(stat => `
                <td class="metric-value ${metric.getClass(stat)}">${metric.getValue(stat)}</td>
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
    
    statsTable.innerHTML = tableHtml;
}

function updateFilterInfo() {
    const chartFilterInfo = document.getElementById('chart-filter-info');
    const statsFilterInfo = document.getElementById('stats-filter-info');
    const priceChartFilterInfo = document.getElementById('price-chart-filter-info');
    
    // Hide all filter info lines since we're showing info in titles now
    chartFilterInfo.style.display = 'none';
    statsFilterInfo.style.display = 'none';
    priceChartFilterInfo.style.display = 'none';
}

function updateDetailsStockOptions() {
    // Clear existing options except the first one
    detailsStockSelect.innerHTML = '<option value="">Select a stock...</option>';
    
    // Add options for each analyzed stock
    selectedStocks.forEach(stockId => {
        const stock = availableStocks.find(s => s.id === stockId);
        if (stock && detailedReturnsData[stockId]) {
            const option = document.createElement('option');
            option.value = stockId;
            option.textContent = stock.name;
            detailsStockSelect.appendChild(option);
        }
    });
}

// Global variables for table functionality
let currentTableData = [];
let filteredTableData = [];
let currentPage = 1;
let rowsPerPage = 50;
let sortColumn = null;
let sortDirection = 'asc';

function showDetailsTable(stockId) {
    const stock = availableStocks.find(s => s.id === stockId);
    const returnsData = detailedReturnsData[stockId];
    
    if (!stock || !returnsData || returnsData.length === 0) {
        hideDetailsTable();
        return;
    }
    
    // Store the data globally for table operations
    currentTableData = [...returnsData];
    filteredTableData = [...returnsData];
    currentPage = 1;
    
    // Setup event listeners for table controls
    setupTableControls();
    
    // Render the table
    renderDetailsTable();
    
    detailsTableContainer.style.display = 'block';
}

function setupTableControls() {
    // Get control elements
    const tableSearch = document.getElementById('table-search');
    const returnFilter = document.getElementById('return-filter');
    const eventFilter = document.getElementById('event-filter');
    const rowsPerPageSelect = document.getElementById('rows-per-page');
    const firstPageBtn = document.getElementById('first-page');
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    const lastPageBtn = document.getElementById('last-page');
    
    // Remove existing event listeners to avoid duplicates
    tableSearch.removeEventListener('input', handleTableSearch);
    returnFilter.removeEventListener('change', handleTableFilter);
    eventFilter.removeEventListener('change', handleTableFilter);
    rowsPerPageSelect.removeEventListener('change', handleRowsPerPageChange);
    firstPageBtn.removeEventListener('click', () => goToPage(1));
    prevPageBtn.removeEventListener('click', () => goToPage(currentPage - 1));
    nextPageBtn.removeEventListener('click', () => goToPage(currentPage + 1));
    lastPageBtn.removeEventListener('click', () => goToPage(Math.ceil(filteredTableData.length / rowsPerPage)));
    
    // Add event listeners
    tableSearch.addEventListener('input', handleTableSearch);
    returnFilter.addEventListener('change', handleTableFilter);
    eventFilter.addEventListener('change', handleTableFilter);
    rowsPerPageSelect.addEventListener('change', handleRowsPerPageChange);
    firstPageBtn.addEventListener('click', () => goToPage(1));
    prevPageBtn.addEventListener('click', () => goToPage(currentPage - 1));
    nextPageBtn.addEventListener('click', () => goToPage(currentPage + 1));
    lastPageBtn.addEventListener('click', () => goToPage(Math.ceil(filteredTableData.length / rowsPerPage)));
}

function handleTableSearch() {
    const searchTerm = document.getElementById('table-search').value.toLowerCase();
    applyFilters();
}

function handleTableFilter() {
    applyFilters();
}

function handleRowsPerPageChange() {
    const newRowsPerPage = document.getElementById('rows-per-page').value;
    rowsPerPage = newRowsPerPage === 'all' ? filteredTableData.length : parseInt(newRowsPerPage);
    currentPage = 1;
    renderDetailsTable();
}

function applyFilters() {
    const searchTerm = document.getElementById('table-search').value.toLowerCase();
    const returnFilter = document.getElementById('return-filter').value;
    const eventFilter = document.getElementById('event-filter').value;
    
    filteredTableData = currentTableData.filter(row => {
        // Search filter
        const searchMatch = !searchTerm || 
            new Date(row.date).toLocaleDateString().toLowerCase().includes(searchTerm) ||
            new Date(row.endDate).toLocaleDateString().toLowerCase().includes(searchTerm) ||
            row.close.toString().includes(searchTerm) ||
            row.endPrice.toString().includes(searchTerm) ||
            row.return.toFixed(2).includes(searchTerm);
        
        // Return filter
        let returnMatch = true;
        if (returnFilter === 'positive') returnMatch = row.return > 0;
        else if (returnFilter === 'negative') returnMatch = row.return < 0;
        
        // Event filter
        let eventMatch = true;
        if (eventFilter === 'ath') eventMatch = row.allTimeHigh === 1;
        else if (eventFilter === '52wh') eventMatch = row.week52High === 1;
        else if (eventFilter === '52wl') eventMatch = row.week52Low === 1;
        else if (eventFilter === 'any-event') eventMatch = row.allTimeHigh === 1 || row.week52High === 1 || row.week52Low === 1;
        else if (eventFilter === 'highest-return') eventMatch = row.isHighestReturn === 1;
        
        return searchMatch && returnMatch && eventMatch;
    });
    
    currentPage = 1;
    renderDetailsTable();
}

function sortTable(column) {
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }
    
    filteredTableData.sort((a, b) => {
        let aVal, bVal;
        
        switch (column) {
            case 'date':
                aVal = new Date(a.date);
                bVal = new Date(b.date);
                break;
            case 'endDate':
                aVal = new Date(a.endDate);
                bVal = new Date(b.endDate);
                break;
            case 'startPrice':
                aVal = a.close;
                bVal = b.close;
                break;
            case 'endPrice':
                aVal = a.endPrice;
                bVal = b.endPrice;
                break;
            case 'return':
                aVal = a.return;
                bVal = b.return;
                break;
            default:
                return 0;
        }
        
        if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });
    
    renderDetailsTable();
}

function goToPage(page) {
    const totalPages = Math.ceil(filteredTableData.length / rowsPerPage);
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    renderDetailsTable();
}

function renderDetailsTable() {
    const totalRows = filteredTableData.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage);
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = Math.min(startIndex + rowsPerPage, totalRows);
    const pageData = filteredTableData.slice(startIndex, endIndex);
    
    // Create table HTML with sortable headers
    const tableHtml = `
        <div class="details-table">
            <table class="details-data-table">
                <thead>
                    <tr>
                        <th class="date-col sortable ${sortColumn === 'date' ? 'sort-' + sortDirection : ''}" onclick="sortTable('date')">Start Date</th>
                        <th class="date-col sortable ${sortColumn === 'endDate' ? 'sort-' + sortDirection : ''}" onclick="sortTable('endDate')">End Date</th>
                        <th class="price-col sortable ${sortColumn === 'startPrice' ? 'sort-' + sortDirection : ''}" onclick="sortTable('startPrice')">Start Price</th>
                        <th class="price-col sortable ${sortColumn === 'endPrice' ? 'sort-' + sortDirection : ''}" onclick="sortTable('endPrice')">End Price</th>
                        <th class="return-col sortable ${sortColumn === 'return' ? 'sort-' + sortDirection : ''}" onclick="sortTable('return')">Return (%)</th>
                        <th class="indicator-col">All Time High</th>
                        <th class="indicator-col">52W High</th>
                        <th class="indicator-col">52W Low</th>
                        <th class="indicator-col">Highest Return</th>
                    </tr>
                </thead>
                <tbody>
                    ${pageData.map(row => {
                        const returnClass = row.return > 0 ? 'return-positive' : 
                                          row.return < 0 ? 'return-negative' : 'return-zero';
                        
                        // Format indicator values
                        const athIndicator = row.allTimeHigh === 1 ? '✓' : '';
                        const week52HighIndicator = row.week52High === 1 ? '✓' : '';
                        const week52LowIndicator = row.week52Low === 1 ? '✓' : '';
                        const highestReturnIndicator = row.isHighestReturn === 1 ? '✓' : '';
                        
                        // Add classes for styling indicators
                        const athClass = row.allTimeHigh === 1 ? 'indicator-positive' : '';
                        const week52HighClass = row.week52High === 1 ? 'indicator-positive' : '';
                        const week52LowClass = row.week52Low === 1 ? 'indicator-negative' : '';
                        const highestReturnClass = row.isHighestReturn === 1 ? 'indicator-positive' : '';
                        
                        return `
                            <tr>
                                <td class="date-col">${new Date(row.date).toLocaleDateString()}</td>
                                <td class="date-col">${new Date(row.endDate).toLocaleDateString()}</td>
                                <td class="price-col">${row.close.toFixed(2)}</td>
                                <td class="price-col">${row.endPrice.toFixed(2)}</td>
                                <td class="return-col ${returnClass}">${row.return.toFixed(2)}%</td>
                                <td class="indicator-col ${athClass}">${athIndicator}</td>
                                <td class="indicator-col ${week52HighClass}">${week52HighIndicator}</td>
                                <td class="indicator-col ${week52LowClass}">${week52LowIndicator}</td>
                                <td class="indicator-col ${highestReturnClass}">${highestReturnIndicator}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    detailsTable.innerHTML = tableHtml;
    
    // Update pagination controls
    updatePaginationControls(totalRows, totalPages);
}

function updatePaginationControls(totalRows, totalPages) {
    const tableInfo = document.getElementById('table-info-text');
    const pageInfo = document.getElementById('page-info');
    const firstPageBtn = document.getElementById('first-page');
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    const lastPageBtn = document.getElementById('last-page');
    
    // Update info text
    const startRow = totalRows === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
    const endRow = Math.min(currentPage * rowsPerPage, totalRows);
    tableInfo.textContent = `Showing ${startRow}-${endRow} of ${totalRows} rows`;
    
    // Update page info
    pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;
    
    // Update button states
    firstPageBtn.disabled = currentPage === 1;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages || totalPages === 0;
    lastPageBtn.disabled = currentPage === totalPages || totalPages === 0;
}

function hideDetailsTable() {
    detailsTableContainer.style.display = 'none';
    detailsTable.innerHTML = '';
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    const filtersSection = document.querySelector('.filters-section');
    filtersSection.parentNode.insertBefore(errorDiv, filtersSection.nextSibling);
    
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
}

async function analyzeReturns() {
    if (selectedStocks.length === 0) {
        showError('Please select at least one stock or index to analyze.');
        return;
    }
    
    showLoading();
    
    try {
        const fromDate = new Date(dateFromInput.value);
        const toDate = new Date(dateToInput.value);
        const interval = intervalSelect.value;
        
        if (fromDate >= toDate) {
            throw new Error('From date must be before to date.');
        }
        
        const datasets = [];
        const statsData = [];
        
        // Clear previous detailed returns data
        detailedReturnsData = {};
        
        console.log(`Processing ${selectedStocks.length} selected stocks:`, selectedStocks);
        
        for (const stockId of selectedStocks) {
            const stock = availableStocks.find(s => s.id === stockId);
            if (!stock) {
                console.error(`Stock not found for ID: ${stockId}`);
                continue;
            }
            
            try {
                console.log(`Loading data for ${stock.name}... (Files: ${stock.files.length})`);
                const data = await loadStockData(stock);
                console.log(`Loaded ${data.length} data points for ${stock.name}`);
                
                if (data.length < 2) {
                    console.warn(`Insufficient data for ${stock.name}: only ${data.length} data points`);
                    continue;
                }
                
                const returns = calculateReturns(data, interval, fromDate, toDate);
                console.log(`Calculated ${returns.length} returns for ${stock.name}`);
                
                if (returns.length === 0) {
                    console.warn(`No returns calculated for ${stock.name} in the selected date range`);
                    continue;
                }
                
                // Store returns data for the details table (same data, used directly)
                detailedReturnsData[stockId] = returns;
                
                datasets.push({
                    name: stock.name,
                    data: returns
                });
                
                const stats = calculateStatistics(returns);
                statsData.push({
                    name: stock.name,
                    ...stats
                });
                
                console.log(`Successfully processed ${stock.name}`);
                
            } catch (error) {
                console.error(`Error processing ${stock.name}:`, error);
            }
        }
        
        console.log(`Final datasets count: ${datasets.length}, statsData count: ${statsData.length}`);
        
        if (datasets.length === 0) {
            throw new Error('No data available for the selected stocks and date range.');
        }
        
        createChart(datasets);
        createPriceChart(datasets);
        updateStatistics(statsData);
        
        // Calculate and display all-time high performance statistics
        const allTimeHighStats = calculateAllTimeHighStatistics(detailedReturnsData);
        displayAllTimeHighStatistics(allTimeHighStats);
        
        // Calculate and display 52-week high performance statistics
        const week52HighStats = calculate52WeekHighStatistics(detailedReturnsData);
        display52WeekHighStatistics(week52HighStats);
        
        // Calculate and display 52-week low performance statistics
        const week52LowStats = calculate52WeekLowStatistics(detailedReturnsData);
        display52WeekLowStatistics(week52LowStats);
        
        updateFilterInfo();
        updateDetailsStockOptions();
        
    } catch (error) {
        console.error('Analysis error:', error);
        showError(error.message);
    } finally {
        hideLoading();
    }
} 