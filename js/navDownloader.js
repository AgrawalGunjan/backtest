class NAVDownloader {
    constructor() {
        this.apiBaseUrl = 'https://api.mfapi.in/mf/';
    }

    async downloadNAVData(schemeCode, schemeName) {
        try {
            // 1. Make API call to fetch NAV data
            const response = await this.fetchNAVData(schemeCode);
            
            // 2. Sanitize folder and file names
            const sanitizedName = this.sanitizeFileName(schemeName);
            
            // 3. Generate and download JSON file
            await this.saveAndDownloadJSON(response, sanitizedName, schemeName);
            
            return { 
                success: true, 
                message: `NAV data for "${schemeName}" downloaded successfully!` 
            };
        } catch (error) {
            console.error('NAV download error:', error);
            return { 
                success: false, 
                message: `Failed to download NAV data: ${error.message}` 
            };
        }
    }

    async fetchNAVData(schemeCode) {
        // mfapi's server cache can return a copy without the CORS header, which the browser then blocks;
        // a fresh request (unique query) always carries "Access-Control-Allow-Origin: *"
        const url = `${this.apiBaseUrl}${schemeCode}?t=${Date.now()}`;

        console.log(`Fetching NAV data from: ${url}`);

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`API request failed: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Validate response structure
        if (!data || typeof data !== 'object') {
            throw new Error('Invalid response format from API');
        }
        
        console.log('NAV data fetched successfully:', data);
        return data;
    }

    sanitizeFileName(name) {
        // Remove special characters and replace spaces with underscores
        // Keep only alphanumeric characters, spaces, and common punctuation
        return name
            .replace(/[^\w\s\-\.]/g, '') // Remove special characters except hyphens and dots
            .replace(/\s+/g, '_') // Replace spaces with underscores
            .replace(/_{2,}/g, '_') // Replace multiple underscores with single
            .replace(/^_|_$/g, '') // Remove leading/trailing underscores
            .substring(0, 100); // Limit length to avoid file system issues
    }

    async saveAndDownloadJSON(data, folderName, originalSchemeName) {
        try {
            // Create JSON content with proper formatting
            const jsonContent = JSON.stringify(data, null, 2);
            
            // Create filename with original scheme name
            const fileName = `${this.sanitizeFileName(originalSchemeName)}.json`;
            
            // Create blob with JSON content
            const blob = new Blob([jsonContent], { 
                type: 'application/json;charset=utf-8' 
            });
            
            // Create download URL
            const url = URL.createObjectURL(blob);
            
            // Create and trigger download
            const downloadLink = document.createElement('a');
            downloadLink.href = url;
            downloadLink.download = fileName;
            downloadLink.style.display = 'none';
            
            // Add to DOM, click, and cleanup
            document.body.appendChild(downloadLink);
            downloadLink.click();
            document.body.removeChild(downloadLink);
            
            // Clean up the URL object
            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 1000);
            
            console.log(`File "${fileName}" downloaded successfully`);
            
        } catch (error) {
            console.error('Error creating download:', error);
            throw new Error(`Failed to create download: ${error.message}`);
        }
    }

    // Utility method to validate scheme code
    validateSchemeCode(schemeCode) {
        if (!schemeCode || typeof schemeCode !== 'string') {
            throw new Error('Invalid scheme code provided');
        }
        
        // Remove any non-numeric characters
        const cleanCode = schemeCode.replace(/\D/g, '');
        
        if (cleanCode.length === 0) {
            throw new Error('Scheme code must contain numeric characters');
        }
        
        return cleanCode;
    }

    // Utility method to get API URL for a scheme
    getApiUrl(schemeCode) {
        const cleanCode = this.validateSchemeCode(schemeCode);
        return `${this.apiBaseUrl}${cleanCode}`;
    }
} 