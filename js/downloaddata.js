class DownloadDataManager {
    constructor() {
        this.schemes = [];
        this.selectedScheme = null;
        this.stocks = [];
        this.selectedStock = null;
        this.indices = [];
        this.selectedIndex = null;
        this.navDownloader = new NAVDownloader();
        this.init();
    }

    async init() {
        try {
            await Promise.all([
                this.loadSchemeData(),
                this.loadEquityData(),
                this.loadIndexData()
            ]);
            this.setupEventListeners();
            this.setupIndexSection();
            this.setupSearchFunctionality();
            this.setupEquitySearchFunctionality();
            this.loadSavedDates();
        } catch (error) {
            console.error('Failed to initialize DownloadDataManager:', error);
            this.showStatus('Error loading data. Please refresh the page.', 'error');
        }
    }

    async loadSchemeData() {
        try {
            const response = await fetch('data/DirectMutualFund.json');
            if (!response.ok) {
                throw new Error(`Failed to load scheme data: ${response.status}`);
            }
            
            this.schemes = await response.json();
            this.populateSchemeDropdown();
            console.log(`Loaded ${this.schemes.length} schemes (Direct + Growth variants only)`);
        } catch (error) {
            console.error('Error loading scheme data:', error);
            throw error;
        }
    }

    async loadEquityData() {
        try {
            const response = await fetch('data/NSE_EQ.json');
            if (!response.ok) {
                throw new Error(`Failed to load equity data: ${response.status}`);
            }
            
            this.stocks = await response.json();
            this.populateStockDropdown();
            console.log(`Loaded ${this.stocks.length} equity instruments`);
        } catch (error) {
            console.error('Error loading equity data:', error);
            throw error;
        }
    }

    populateSchemeDropdown() {
        const dropdown = document.getElementById('schemeDropdown');
        dropdown.innerHTML = '';

        this.schemes.forEach(scheme => {
            const option = document.createElement('div');
            option.className = 'multi-select-option';
            option.dataset.schemeCode = scheme.schemeCode;
            option.dataset.schemeName = scheme.schemeName;
            
            option.innerHTML = `
                <span class="scheme-name">${scheme.schemeName}</span>
                <span class="scheme-code">(${scheme.schemeCode})</span>
            `;
            
            option.addEventListener('click', () => this.selectScheme(scheme));
            dropdown.appendChild(option);
        });
    }

    populateStockDropdown() {
        const dropdown = document.getElementById('stockDropdown');
        dropdown.innerHTML = '';

        this.stocks.forEach(stock => {
            const option = document.createElement('div');
            option.className = 'multi-select-option';
            option.dataset.instrumentKey = stock.instrument_key;
            option.dataset.stockName = stock.name;
            option.dataset.tradingSymbol = stock.trading_symbol;
            
            option.innerHTML = `
                <span class="scheme-name">${stock.name}</span>
                <span class="scheme-code">(${stock.trading_symbol})</span>
            `;
            
            option.addEventListener('click', () => this.selectStock(stock));
            dropdown.appendChild(option);
        });
    }

    selectScheme(scheme) {
        this.selectedScheme = scheme;
        
        // Update search input with selected scheme name
        const searchInput = document.getElementById('schemeSearch');
        searchInput.value = scheme.schemeName;
        
        // Update dropdown display
        this.updateDropdownDisplay();
        
        // Enable download button
        const downloadBtn = document.getElementById('downloadBtn');
        downloadBtn.disabled = false;
        
        // Hide dropdown
        const dropdown = document.getElementById('schemeDropdown');
        dropdown.style.display = 'none';
        
        console.log('Selected scheme:', scheme);
    }

    selectStock(stock) {
        this.selectedStock = stock;
        
        // Update search input with selected stock name
        const searchInput = document.getElementById('stockSearch');
        searchInput.value = stock.name;
        
        // Update dropdown display
        this.updateEquityDropdownDisplay();
        
        // Check if we can enable equity download button
        this.checkEquityDownloadButton();
        
        // Hide dropdown
        const dropdown = document.getElementById('stockDropdown');
        dropdown.style.display = 'none';
        
        console.log('Selected stock:', stock);
    }

    updateDropdownDisplay() {
        const searchInput = document.getElementById('schemeSearch');
        const dropdown = document.getElementById('schemeDropdown');
        
        // Show/hide dropdown based on focus
        searchInput.addEventListener('focus', () => {
            dropdown.style.display = 'block';
        });
        
        // Hide dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.multi-select-container')) {
                dropdown.style.display = 'none';
            }
        });
    }

    updateEquityDropdownDisplay() {
        const searchInput = document.getElementById('stockSearch');
        const dropdown = document.getElementById('stockDropdown');
        
        // Show/hide dropdown based on focus
        searchInput.addEventListener('focus', () => {
            dropdown.style.display = 'block';
        });
        
        // Hide dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.multi-select-container')) {
                dropdown.style.display = 'none';
            }
        });
    }

    setupEventListeners() {
        const downloadBtn = document.getElementById('downloadBtn');
        downloadBtn.addEventListener('click', () => this.handleDownload());
        
        const downloadEquityBtn = document.getElementById('downloadEquityBtn');
        downloadEquityBtn.addEventListener('click', () => this.handleEquityDownload());
        
        // Toggle dropdown on header click
        const header = document.querySelector('.multi-select-header');
        header.addEventListener('click', () => {
            const dropdown = document.getElementById('schemeDropdown');
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
        });

        // Equity dropdown toggle
        const equityHeader = document.querySelectorAll('.multi-select-header')[1];
        equityHeader.addEventListener('click', () => {
            const dropdown = document.getElementById('stockDropdown');
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
        });

        // Date input listeners
        const fromDate = document.getElementById('fromDate');
        const toDate = document.getElementById('toDate');
        
        fromDate.addEventListener('change', () => {
            this.saveDatesToStorage();
            this.checkEquityDownloadButton();
        });
        
        toDate.addEventListener('change', () => {
            this.saveDatesToStorage();
            this.checkEquityDownloadButton();
        });
    }

    setupSearchFunctionality() {
        const searchInput = document.getElementById('schemeSearch');
        const dropdown = document.getElementById('schemeDropdown');
        
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const options = dropdown.querySelectorAll('.multi-select-option');
            
            options.forEach(option => {
                const schemeName = option.dataset.schemeName.toLowerCase();
                const schemeCode = option.dataset.schemeCode.toLowerCase();
                
                if (schemeName.includes(searchTerm) || schemeCode.includes(searchTerm)) {
                    option.style.display = 'block';
                } else {
                    option.style.display = 'none';
                }
            });
        });
    }

    setupEquitySearchFunctionality() {
        const searchInput = document.getElementById('stockSearch');
        const dropdown = document.getElementById('stockDropdown');
        
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const options = dropdown.querySelectorAll('.multi-select-option');
            
            options.forEach(option => {
                const stockName = option.dataset.stockName.toLowerCase();
                const tradingSymbol = option.dataset.tradingSymbol.toLowerCase();
                
                if (stockName.includes(searchTerm) || tradingSymbol.includes(searchTerm)) {
                    option.style.display = 'block';
                } else {
                    option.style.display = 'none';
                }
            });
        });
    }

    loadSavedDates() {
        const savedFromDate = localStorage.getItem('equityFromDate');
        const savedToDate = localStorage.getItem('equityToDate');
        
        if (savedFromDate) {
            document.getElementById('fromDate').value = savedFromDate;
        }
        
        if (savedToDate) {
            document.getElementById('toDate').value = savedToDate;
        }
    }

    saveDatesToStorage() {
        const fromDate = document.getElementById('fromDate').value;
        const toDate = document.getElementById('toDate').value;
        
        if (fromDate) {
            localStorage.setItem('equityFromDate', fromDate);
        }
        
        if (toDate) {
            localStorage.setItem('equityToDate', toDate);
        }
    }

    checkEquityDownloadButton() {
        const downloadBtn = document.getElementById('downloadEquityBtn');
        const fromDate = document.getElementById('fromDate').value;
        const toDate = document.getElementById('toDate').value;
        
        let isValid = true;
        let errorMessage = '';
        
        // Check if stock is selected
        if (!this.selectedStock) {
            isValid = false;
            errorMessage = 'Please select a stock first.';
        }
        // Check if dates are selected
        else if (!fromDate || !toDate) {
            isValid = false;
            errorMessage = 'Please select both from and to dates.';
        }
        // Check if date range is valid
        else if (fromDate > toDate) {
            isValid = false;
            errorMessage = 'From date must be before or equal to to date.';
        }
        // Check if date range exceeds one year
        else {
            const fromDateObj = new Date(fromDate);
            const toDateObj = new Date(toDate);
            const timeDiff = toDateObj.getTime() - fromDateObj.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
            
            if (daysDiff > 365) {
                isValid = false;
                errorMessage = 'Date range cannot exceed one year (365 days). Please select a smaller date range.';
            }
        }
        
        downloadBtn.disabled = !isValid;
        
        // Show or hide error message
        this.showEquityValidationError(errorMessage);
    }

    showEquityValidationError(message) {
        let errorDiv = document.getElementById('equityValidationError');
        
        // Create error div if it doesn't exist
        if (!errorDiv) {
            errorDiv = document.createElement('div');
            errorDiv.id = 'equityValidationError';
            errorDiv.className = 'validation-error';
            
            // Insert after the equity download button
            const downloadBtn = document.getElementById('downloadEquityBtn');
            downloadBtn.parentNode.insertBefore(errorDiv, downloadBtn.nextSibling);
        }
        
        if (message) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        } else {
            errorDiv.style.display = 'none';
        }
    }

    async handleDownload() {
        if (!this.selectedScheme) {
            this.showStatus('Please select a scheme first.', 'error');
            return;
        }

        this.showLoading(true);
        this.showStatus('Downloading NAV data...', 'info');

        try {
            const result = await this.navDownloader.downloadNAVData(this.selectedScheme.schemeCode, this.selectedScheme.schemeName);
            this.showStatus(result.success ? 'NAV data downloaded successfully!' : result.message, result.success ? 'success' : 'error');
        } catch (error) {
            console.error('Download failed:', error);
            this.showStatus(`Download failed: ${error.message}`, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async handleEquityDownload() {
        if (!this.selectedStock) {
            this.showStatus('Please select a stock first.', 'error');
            return;
        }

        const fromDate = document.getElementById('fromDate').value;
        const toDate = document.getElementById('toDate').value;

        if (!fromDate || !toDate) {
            this.showStatus('Please select both from and to dates.', 'error');
            return;
        }

        if (fromDate > toDate) {
            this.showStatus('From date must be before or equal to to date.', 'error');
            return;
        }

        // Check if date range exceeds one year (365 days)
        const fromDateObj = new Date(fromDate);
        const toDateObj = new Date(toDate);
        const timeDiff = toDateObj.getTime() - fromDateObj.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

        if (daysDiff > 365) {
            this.showStatus('Date range cannot exceed one year (365 days). Please select a smaller date range.', 'error');
            return;
        }

        this.showLoading(true);
        this.showStatus('Downloading equity data...', 'info');

        try {
            await this.downloadEquityData(this.selectedStock, fromDate, toDate);
            this.showStatus('Equity data downloaded successfully!', 'success');
        } catch (error) {
            console.error('Equity download failed:', error);
            this.showStatus(`Download failed: ${error.message}`, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async downloadEquityData(stock, fromDate, toDate) {
        const instrumentKey = stock.instrument_key;
        const tradingSymbol = stock.trading_symbol;
        
        // API endpoint: to_date comes first, then from_date
        const url = `https://api.upstox.com/v2/historical-candle/${instrumentKey}/day/${toDate}/${fromDate}`;
        
        console.log('Fetching equity data from:', url);
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API request failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        
        if (data.status !== 'success') {
            throw new Error(`API returned error: ${data.errors?.[0]?.message || 'Unknown error'}`);
        }

        // Create filename
        const filename = `${tradingSymbol}_${fromDate}_to_${toDate}.json`;
        
        // Download the file
        this.downloadJSONFile(data, filename);
        
        console.log('Equity data downloaded successfully:', filename);
    }

    downloadJSONFile(data, filename) {
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async loadIndexData() {
        // A missing index list must not stop the fund and stock sections from loading
        try {
            const response = await fetch('data/NSE_Index.json');
            if (!response.ok) {
                throw new Error(`Failed to load index list: ${response.status}`);
            }
            this.indices = await response.json();
        } catch (error) {
            console.error('Error loading index data:', error);
        }

        const dropdown = document.getElementById('indexDropdown');
        dropdown.innerHTML = '';
        this.indices.forEach(index => {
            const option = document.createElement('div');
            option.className = 'multi-select-option';
            option.dataset.search = `${index.name}${index.trading_symbol}`.toLowerCase().replace(/\s+/g, '');
            option.innerHTML = `
                <span class="scheme-name">${index.name}</span>
                <span class="scheme-code">(${index.trading_symbol})</span>
            `;
            option.addEventListener('click', () => this.selectIndex(index));
            dropdown.appendChild(option);
        });
        console.log(`Loaded ${this.indices.length} indices`);
    }

    setupIndexSection() {
        const search = document.getElementById('indexSearch');
        const dropdown = document.getElementById('indexDropdown');
        const show = visible => { dropdown.style.display = visible ? 'block' : 'none'; };

        // Clicking the box opens the list; clicking the arrow toggles it
        search.closest('.multi-select-header').addEventListener('click', (e) => {
            show(e.target === search || dropdown.style.display !== 'block');
        });
        search.addEventListener('input', () => {
            const term = search.value.toLowerCase().replace(/\s+/g, '');
            dropdown.querySelectorAll('.multi-select-option').forEach(option => {
                option.style.display = option.dataset.search.includes(term) ? 'block' : 'none';
            });
            show(true);
        });
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#indexSection .multi-select-container')) show(false);
        });

        document.getElementById('indexFromDate').addEventListener('change', () => this.checkIndexDownloadButton());
        document.getElementById('indexToDate').addEventListener('change', () => this.checkIndexDownloadButton());
        document.getElementById('downloadIndexBtn').addEventListener('click', () => this.handleIndexDownload());
    }

    selectIndex(index) {
        this.selectedIndex = index;
        document.getElementById('indexSearch').value = index.name;
        document.getElementById('indexDropdown').style.display = 'none';
        this.checkIndexDownloadButton();
    }

    checkIndexDownloadButton() {
        const fromDate = document.getElementById('indexFromDate').value;
        const toDate = document.getElementById('indexToDate').value;
        document.getElementById('downloadIndexBtn').disabled = !(this.selectedIndex && fromDate && toDate && fromDate <= toDate);
    }

    async handleIndexDownload() {
        const fromDate = document.getElementById('indexFromDate').value;
        const toDate = document.getElementById('indexToDate').value;

        if (!this.selectedIndex || !fromDate || !toDate || fromDate > toDate) {
            this.showStatus('Select an index, and a From date on or before the To date.', 'error');
            return;
        }

        this.showLoading(true);
        this.showStatus('Downloading index data...', 'info');

        try {
            const { csv, filename, rows } = await this.buildIndexCsv(this.selectedIndex, fromDate, toDate);
            this.downloadCSVFile(csv, filename);
            this.showStatus(`Index data downloaded: ${rows} days in ${filename}`, 'success');
        } catch (error) {
            console.error('Index download failed:', error);
            this.showStatus(`Download failed: ${error.message}`, 'error');
        } finally {
            this.showLoading(false);
        }
    }

    // Builds a CSV in the same layout as NSE's index files, so the analysis pages read it unchanged.
    // Upstox gives at most 10 years of daily candles per request, so longer ranges are fetched in pieces.
    async buildIndexCsv(index, fromDate, toDate) {
        const addDays = (iso, days) => {
            const d = new Date(`${iso}T00:00:00Z`);
            d.setUTCDate(d.getUTCDate() + days);
            return d.toISOString().slice(0, 10);
        };
        const pricesByDate = new Map();

        for (let start = fromDate; start <= toDate; ) {
            const tenYears = new Date(`${start}T00:00:00Z`);
            tenYears.setUTCFullYear(tenYears.getUTCFullYear() + 10);
            const pieceEnd = addDays(tenYears.toISOString().slice(0, 10), -1);
            const end = pieceEnd < toDate ? pieceEnd : toDate;

            const url = `https://api.upstox.com/v2/historical-candle/${encodeURIComponent(index.instrument_key)}/day/${end}/${start}`;
            const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.errors?.[0]?.message || `Upstox answered ${response.status}`);
            }
            // Candle: [time, open, high, low, close, volume, oi]. The date is read as text so time zones can't shift it.
            for (const [time, open, high, low, close] of data.data.candles) {
                pricesByDate.set(time.slice(0, 10), [open, high, low, close]);
            }
            start = addDays(end, 1);
        }

        if (pricesByDate.size === 0) {
            throw new Error(`Upstox has no prices for ${index.name} between ${fromDate} and ${toDate}`);
        }

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const nseDate = iso => `${iso.slice(8, 10)} ${months[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
        const ddmmyyyy = iso => iso.slice(8, 10) + iso.slice(5, 7) + iso.slice(0, 4);
        const lines = [...pricesByDate.keys()].sort().reverse()
            .map(iso => [index.name, nseDate(iso), ...pricesByDate.get(iso)].map(value => `"${value}"`).join(','));

        return {
            csv: ['"Index Name","Date","Open","High","Low","Close"', ...lines].join('\n') + '\n',
            filename: `${index.name}_Historical_PR_${ddmmyyyy(fromDate)}to${ddmmyyyy(toDate)}.csv`,
            rows: pricesByDate.size
        };
    }

    downloadCSVFile(csv, filename) {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        overlay.style.display = show ? 'flex' : 'none';
    }

    showStatus(message, type) {
        const statusDiv = document.getElementById('downloadStatus');
        statusDiv.textContent = message;
        statusDiv.className = `download-status ${type}`;
        
        // Auto-hide success messages after 5 seconds
        if (type === 'success') {
            setTimeout(() => {
                statusDiv.textContent = '';
                statusDiv.className = 'download-status';
            }, 5000);
        }
    }
}

// Initialize the download manager when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.downloadDataManager = new DownloadDataManager();
});