# Serves this folder for local testing at http://localhost:8765 (same port as .claude/launch.json).
# Usage:  .\start-server.ps1            or  .\start-server.ps1 -Port 9000
# Stop with Ctrl+C.
param([int]$Port = 8765)

$python = if (Get-Command python -ErrorAction SilentlyContinue) { 'python' }
          elseif (Get-Command py -ErrorAction SilentlyContinue) { 'py' }
          else { throw 'Python not found. Install it from python.org and tick "Add python.exe to PATH".' }

# Like "python -m http.server", plus "Cache-Control: no-cache" so the browser always checks for a newer
# file instead of reusing an old copy of a page after it is edited. Bound to this computer only.
# (Single quotes only inside: Windows PowerShell drops double quotes from arguments to python.)
$server = @'
import http.server, sys
class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
try:
    http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), NoCache).serve_forever()
except KeyboardInterrupt:
    print('Server stopped.')
'@

Set-Location $PSScriptRoot
Write-Host "Serving $PSScriptRoot at http://localhost:$Port  (Ctrl+C to stop)"
& $python -c $server $Port
