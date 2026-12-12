# Dynamic Discovery Implementation

## Overview

The `discoverDataFiles` function has been updated to dynamically read the directory structure instead of relying on hardcoded folder and file lists. This eliminates the need to manually update the code every time new folders or files are added to the data directory.

## Changes Made

### 1. Updated `js/dataLoader.js`
- **Before**: Used hardcoded `knownFoldersWithFiles` object
- **After**: Dynamic discovery that reads actual directory structure
- **Fallback**: Maintains original hardcoded approach as fallback

### 2. Updated `js/analysis3.js`
- **Before**: Used hardcoded `knownFoldersWithFiles` object
- **After**: Dynamic discovery with fallback to hardcoded approach
- **Note**: Maintains stock splits configuration for independent operation

### 3. Updated `script.js`
- **Before**: Used hardcoded `knownFoldersWithFiles` object
- **After**: Dynamic discovery with fallback to hardcoded approach

### 4. Automatic Updates
- `js/filters.js` and `js/analysis4.js` automatically benefit from the changes since they import `discoverDataFiles` from `dataLoader.js`

## How It Works

### Dynamic Discovery Process
1. **Fetch Directory Listing**: Makes a request to `data/` to get the directory listing
2. **Parse Folders**: Extracts folder names from HTML href attributes
3. **Discover Files**: For each folder, fetches the folder contents and extracts file names
4. **Filter Files**: Only includes files with `.csv`, `.html`, or `.json` extensions
5. **Generate Display Names**: Converts folder names to user-friendly display names
6. **Create Stock Objects**: Returns array of stock objects with id, name, folder, and files

### Fallback Mechanism
If dynamic discovery fails (e.g., server doesn't support directory listing), the system automatically falls back to the original hardcoded approach, ensuring reliability.

### Error Handling
- Graceful handling of missing folders or files
- Console warnings for debugging
- Continues processing even if individual folders fail

## Benefits

### 1. **Automatic Updates**
- No need to modify code when adding new folders or files
- System automatically discovers new data sources

### 2. **Reduced Maintenance**
- Eliminates manual updates to hardcoded lists
- Reduces risk of errors from forgetting to update lists

### 3. **Flexibility**
- Supports any folder structure in the data directory
- Works with any file naming convention

### 4. **Reliability**
- Fallback mechanism ensures system continues working
- Error handling prevents crashes

## File Structure Requirements

The dynamic discovery expects:
```
data/
├── folder1/
│   ├── file1.csv
│   ├── file2.html
│   └── file3.json
├── folder2/
│   ├── file1.csv
│   └── file2.html
└── ...
```

## Testing

A test file `test-dynamic-discovery.html` has been created to verify the functionality:
- Tests directory access
- Tests folder discovery
- Tests file discovery
- Provides detailed logging

## Usage

The function works exactly the same as before:

```javascript
const discoveredStocks = await discoverDataFiles();
console.log('Found stocks:', discoveredStocks);
```

## Migration Notes

### For Existing Code
- No changes needed to existing code that calls `discoverDataFiles()`
- Function signature and return format remain the same
- All existing functionality preserved

### For New Folders/Files
- Simply add new folders to the `data/` directory
- Add data files to the appropriate folders
- System will automatically discover them on next load

## Technical Details

### Directory Parsing
- Uses regex to extract folder and file names from HTML directory listings
- Filters out navigation links (`../`, `./`)
- Supports `.csv`, `.html`, and `.json` file extensions

### Display Name Generation
- Converts folder names to user-friendly display names
- Handles special cases like "Nifty" prefixes
- Maintains consistent formatting

### Stock ID Generation
- Converts folder names to lowercase, hyphen-separated IDs
- Ensures unique, URL-safe identifiers

## Future Enhancements

1. **Support for More File Types**: Easy to extend to support additional file formats
2. **Caching**: Could implement caching to improve performance
3. **Configuration**: Could add configuration options for custom folder structures
4. **Validation**: Could add validation for file contents and formats 