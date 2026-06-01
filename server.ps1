# Simplified Dev Server binding to 0.0.0.0 with short read timeouts
$port = 8000
$server = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $port)

$rootPath = $PSScriptRoot
if (-not $rootPath) {
    try {
        $rootPath = (Get-Item $MyInvocation.MyCommand.Path).Directory.FullName
    } catch {
        $rootPath = "c:\Users\DELL\OneDrive\Apps\amul animation"
    }
}

try {
    $server.Start()
    Write-Output "--------------------------------------------------------"
    Write-Output "  Amul Scroll Animation Dev Server Running (Any IP Mode)!"
    Write-Output "  Root directory: $rootPath"
    Write-Output "  Local URL: http://localhost:$port/"
    Write-Output "  Alternative URL: http://127.0.0.1:$port/"
    Write-Output "  Press Ctrl+C in terminal to stop"
    Write-Output "--------------------------------------------------------"
} catch {
    Write-Error "Failed to start listener: $_"
    exit 1
}

while ($true) {
    $client = $null
    $stream = $null
    try {
        if ($server.Pending()) {
            $client = $server.AcceptTcpClient()
            $stream = $client.GetStream()
            
            # Dynamic timeout prevents connections from hanging the server loop
            $stream.ReadTimeout = 3000
            $stream.WriteTimeout = 5000
            
            $buffer = New-Object System.Byte[] 8192
            $bytesRead = $stream.Read($buffer, 0, $buffer.Length)
            if ($bytesRead -gt 0) {
                $request = [System.Text.Encoding]::UTF8.GetString($buffer, 0, $bytesRead)
                if ($request -match "GET (\S+) HTTP") {
                    $path = $Matches[1]
                    
                    # Unescape URL character encoding
                    $path = [System.Uri]::UnescapeDataString($path)
                    if ($path -eq "/" -or $path -eq "") { $path = "/index.html" }
                    if ($path.StartsWith("/")) { $path = $path.Substring(1) }
                    
                    # Resolve filepath using pure .NET System.IO
                    $fullPath = [System.IO.Path]::Combine($rootPath, $path)
                    if (-not [System.IO.File]::Exists($fullPath)) {
                        $fullPath = [System.IO.Path]::Combine([System.IO.Path]::Combine($rootPath, "public"), $path)
                    }
                    
                    if ([System.IO.File]::Exists($fullPath)) {
                        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
                        $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
                        $contentType = switch ($ext) {
                            ".html" { "text/html; charset=utf-8" }
                            ".css"  { "text/css; charset=utf-8" }
                            ".js"   { "text/javascript; charset=utf-8" }
                            ".jpg"  { "image/jpeg" }
                            ".jpeg" { "image/jpeg" }
                            ".png"  { "image/png" }
                            ".svg"  { "image/svg+xml" }
                            default { "application/octet-stream" }
                        }
                        
                        $header = "HTTP/1.1 200 OK`r`n" +
                                  "Content-Type: $contentType`r`n" +
                                  "Content-Length: $($bytes.Length)`r`n" +
                                  "Access-Control-Allow-Origin: *`r`n" +
                                  "Cache-Control: no-cache, no-store, must-revalidate`r`n" +
                                  "Connection: close`r`n`r`n"
                                  
                        $headerBytes = [System.Text.Encoding]::UTF8.GetBytes($header)
                        $stream.Write($headerBytes, 0, $headerBytes.Length)
                        $stream.Write($bytes, 0, $bytes.Length)
                    } else {
                        $responseBody = "404 Not Found"
                        $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($responseBody)
                        $header = "HTTP/1.1 404 Not Found`r`n" +
                                  "Content-Type: text/plain`r`n" +
                                  "Content-Length: $($bodyBytes.Length)`r`n" +
                                  "Connection: close`r`n`r`n"
                                  
                        $headerBytes = [System.Text.Encoding]::UTF8.GetBytes($header)
                        $stream.Write($headerBytes, 0, $headerBytes.Length)
                        $stream.Write($bodyBytes, 0, $bodyBytes.Length)
                    }
                }
            }
            $stream.Close()
            $client.Close()
        }
    } catch {
        # Safe cleanup for connection errors
        if ($stream -ne $null) { try { $stream.Close() } catch {} }
        if ($client -ne $null) { try { $client.Close() } catch {} }
    }
    
    # Tiny yield to prevent high CPU utilization
    Start-Sleep -Milliseconds 15
}
