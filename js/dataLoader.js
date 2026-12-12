// Data loading and parsing module

// Stock data configuration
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
	]
};

// Stock splits configuration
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

// Apply stock split adjustments to historical data
function applyStockSplitAdjustments(stockId, data) {
    const splits = stockSplits[stockId];
    if (!splits || splits.length === 0) {
        console.log(`No splits found for stockId: ${stockId}`);
        return data; // No splits to apply
    }
    
            console.log(`[dataLoader.js] Applying stock split adjustments for ${stockId}`);
        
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
                
                return adjustedPoint;
            }
            
            return dataPoint;
        });
    
            // Log summary of adjustments
        const adjustedCount = adjustedData.filter(point => point._splitAdjusted).length;
        if (adjustedCount > 0) {
            console.log(`[dataLoader.js] Applied split adjustments to ${adjustedCount} data points for ${stockId}`);
        }
    
    return adjustedData;
}

// Validate stock split configuration
function validateSplitConfig() {
    Object.entries(stockSplits).forEach(([stockId, splits]) => {
        splits.forEach((split, index) => {
            if (!split.date || !split.ratio || split.ratio <= 0) {
                console.error(`Invalid split configuration for ${stockId}[${index}]:`, split);
            }
            
            // Validate date format
            const splitDate = new Date(split.date);
            if (isNaN(splitDate.getTime())) {
                console.error(`Invalid date format for ${stockId}[${index}]:`, split.date);
            }
        });
    });
}

// Helper function to add new stock splits (for future use)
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
    
    console.log(`Added stock split for ${stockId}: ${ratio}:1 on ${date}`);
}

// Discover available data files dynamically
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
    const discoveredStocks = [];
    try {
        // First, get the list of folders in the data directory
        const foldersResponse = await fetch('data/');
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
                const folderResponse = await fetch(`data/${folder}/`);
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
    const discoveredStocks = [];
    
    // Check each known folder and its files
    for (const [folder, fileList] of Object.entries(knownFoldersWithFiles)) {
        const availableFiles = [];
        
        // Test each file to see if it exists
        for (const fileName of fileList) {
            try {
                const response = await fetch(`data/${folder}/${fileName}`, { method: 'HEAD' });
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

// Parse CSV data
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

// Parse Excel data (handles both actual Excel and HTML tables)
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

// Parse HTML table data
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

// Load stock data from files
async function loadStockData(stock) {
    const allData = [];
    
    for (const filename of stock.files) {
        try {
            const filepath = stock.folder ? `data/${stock.folder}/${filename}` : `data/${filename}`;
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
                
                // Handle different data formats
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
    
    console.log(`Loaded ${uniqueData.length} data points for ${stock.name}`);
    
    // Apply stock split adjustments
    const adjustedData = applyStockSplitAdjustments(stock.id, uniqueData);
    
    return adjustedData;
}

// Test function to verify stock split adjustments (can be removed in production)
function testStockSplitAdjustments() {
    console.log('=== TESTING STOCK SPLIT ADJUSTMENTS ===');
    
    // Test stock ID generation
    const folder = 'Nippon-GoldBees';
    const generatedStockId = folder.toLowerCase().replace(/[^a-z0-9]/g, '-');
    console.log(`Generated stock ID for "${folder}": "${generatedStockId}"`);
    
    // Test split configuration
    console.log('Available stock splits:', stockSplits);
    console.log('Nippon Gold Bees splits:', stockSplits['nippon-goldbees']);
    
    // Sample data for testing
    const testData = [
        { date: new Date('2019-01-01'), close: 10000 },  // Pre-split: should be divided by 100
        { date: new Date('2019-12-22'), close: 10000 },  // Day before split: should be divided by 100
        { date: new Date('2019-12-23'), close: 100 },    // Split day: should remain unchanged
        { date: new Date('2020-01-01'), close: 100 }     // Post-split: should remain unchanged
    ];
    
    console.log('Original test data:', testData);
    
    // Test the adjustment function
    const adjustedData = applyStockSplitAdjustments('nippon-goldbees', testData);
    
    console.log('Adjusted test data:', adjustedData);
    
    // Show comparison
    console.log('=== COMPARISON ===');
    testData.forEach((original, index) => {
        const adjusted = adjustedData[index];
        console.log(`${original.date.toISOString().split('T')[0]}: ${original.close} → ${adjusted.close} ${adjusted._splitAdjusted ? '(ADJUSTED)' : '(UNCHANGED)'}`);
    });
    
    console.log('=== END TEST ===');
}

// Validate split configuration on module load
validateSplitConfig();

// Run test (disabled since main testing happens in script.js)
// testStockSplitAdjustments();

// Export functions for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    // Node.js environment
    module.exports = {
        discoverDataFiles,
        loadStockData,
        parseCSV,
        parseExcel,
        parseHTMLTable,
        parseJSON, // Added parseJSON to exports
        applyStockSplitAdjustments,
        validateSplitConfig,
        addStockSplit
    };
} 