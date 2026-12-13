# 📊 Modular Stock Analysis Dashboard

This project has been restructured into a **modular architecture** to enable easy code reuse and maintainability across multiple analysis pages.

## 🏗️ **File Structure**

```
Analysis/
├── index.html              # Returns Analysis page
├── analysis2.html           # Risk Analysis page  
├── script.js               # Returns analysis specific logic
├── css/
│   └── styles.css          # Shared stylesheets
├── js/                     # Modular JavaScript files
│   ├── utils.js            # Utility functions (date parsing, period end dates, loading, etc.)
│   ├── dataLoader.js       # Data loading & parsing (CSV/HTML/JSON/Excel), stock splits
│   ├── priceMovementChart.js # Price movement chart (% change, one hover for all lines) on Returns and Tracking Error
│   ├── filters.js          # Filter components & logic
│   ├── chartUtils.js       # Chart creation & management
│   └── analysis2.js        # Risk analysis specific logic
└── data/                   # Data files (unchanged)
```

## 🔧 **Core Modules**

### **1. utils.js**
Common utility functions used across all pages:
- `parseDate()` - Handle different date formats
- `getIntervalDisplayName()` - Format interval names  
- `showLoading()` / `hideLoading()` - Loading states
- `showError()` - Error messaging

### **2. dataLoader.js** 
Handles all data loading and parsing:
- `discoverDataFiles()` - Auto-discover available data files
- `loadStockData()` - Load data from CSV/HTML/Excel files
- `parseCSV()`, `parseHTMLTable()`, `parseExcel()` - Format-specific parsers

### **3. filters.js**
Reusable filter components:
- `initializeFilters()` - Create filter UI and setup event listeners
- `getCurrentFilters()` - Get current filter values
- `getFilteredData()` - Apply date range filtering
- `validateFilters()` - Input validation

### **4. chartUtils.js**
Chart creation and management:
- `initializeCharts()` - Setup Chart.js instances
- `updatePriceChart()` - Update price comparison charts
- `updateReturnsChart()` - Update returns distribution  
- `updateStatistics()` - Update statistics tables
- `exportChartsAsCSV()` - Data export functionality

## 🎯 **Creating New Analysis Pages**

To create a new analysis page, follow these steps:

### **Step 1: Create HTML File**
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Your Analysis - Dashboard</title>
    <link rel="stylesheet" href="css/styles.css">
    
    <!-- Chart.js and dependencies -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.3/chart.umd.min.js"></script>
    <script src="https://unpkg.com/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
    
    <!-- Modular JavaScript files -->
    <script src="js/utils.js"></script>
    <script src="js/dataLoader.js"></script>
    <script src="js/filters.js"></script>
    <script src="js/chartUtils.js"></script>
    <script src="js/analysis3.js"></script> <!-- Your analysis file -->
</head>
<body>
    <div class="container">
        <header>
            <h1>📊 Stock Market Analysis Dashboard</h1>
            <nav>
                <a href="index.html">Returns Analysis</a>
                <a href="analysis2.html">Risk Analysis</a>
                <a href="analysis3.html" class="active">Your Analysis</a>
            </nav>
        </header>

        <!-- Filters generated automatically -->
        <div id="filters-container"></div>

        <div class="results-section">
            <!-- Your custom charts and tables -->
        </div>
    </div>
</body>
</html>
```

### **Step 2: Create Analysis JavaScript File**
```javascript
// analysis3.js - Your Custom Analysis

// Initialize your analysis
async function initializeYourAnalysis() {
    try {
        // Initialize your custom charts
        initializeYourCharts();
        
        // Reuse the filters module!
        await initializeFilters('filters-container', handleYourFilterChange);
        
        console.log('Your analysis initialized successfully');
    } catch (error) {
        showError(`Failed to initialize: ${error.message}`);
    }
}

// Handle filter changes
async function handleYourFilterChange(filters) {
    try {
        showLoading();
        
        // Load stock data (reusing dataLoader.js)
        const stocks = await loadStockDataForAnalysis(filters.stocks);
        
        // Apply your custom analysis logic here
        const analysisResults = performYourAnalysis(stocks, filters);
        
        // Update your charts and tables
        updateYourCharts(analysisResults);
        
        hideLoading();
    } catch (error) {
        showError(`Analysis failed: ${error.message}`);
    }
}

// Your custom analysis functions
function performYourAnalysis(stocks, filters) {
    // Your analysis logic here
    return results;
}

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', initializeYourAnalysis);
```

## ✨ **Benefits of Modular Structure**

### **✅ Code Reuse**
- **Same filters** across all pages
- **Same data loading** logic  
- **Shared utilities** and error handling
- **Consistent UI** components

### **✅ Maintainability**
- Bug fixes in **one place** affect all pages
- **Easy to add** new data sources or formats
- **Consistent behavior** across the application

### **✅ Scalability**  
- **Quick to create** new analysis types
- **Easy to extend** existing functionality
- **Modular testing** possible

## 🔄 **Data Flow**

```mermaid
graph TD
    A[HTML Page] --> B[filters.js]
    B --> C[dataLoader.js]
    C --> D[utils.js]
    B --> E[analysisX.js]
    E --> F[chartUtils.js]
    E --> D
    F --> G[Chart.js]
```

## 🚀 **Usage Examples**

### **Reusing Filters**
```javascript
// Same filter initialization for any page
await initializeFilters('filters-container', yourCallback);
```

### **Loading Data**
```javascript  
// Same data loading for any analysis
const data = await loadStockData(selectedStock);
```

### **Applying Date Filters**
```javascript
// Same date filtering logic
const filtered = getFilteredData(stockData, startDate, endDate);
```

## 🎨 **Styling**

All styles are centralized in `css/styles.css` with classes for:
- `.filters` - Filter containers
- `.apply-btn` - Apply button styling  
- `.export-btn` - Export button styling
- `.chart-container` - Chart containers
- `header nav` - Navigation styling

## 📝 **Notes**

- **No code duplication** between analysis pages
- **Consistent user experience** across all analyses  
- **Easy to add** new stocks or data formats
- **Maintainable** and **testable** architecture

---

**Ready to create your next analysis page? Just follow the steps above! 🚀** 