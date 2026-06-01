$paths = @(
    "C:\Users\Public",
    "C:\Users\Public\Downloads",
    "C:\Temp",
    "C:\Windows\Temp",
    "C:\"
)

foreach ($p in $paths) {
    $exists = Test-Path $p
    $writable = $false
    if ($exists) {
        try {
            $testFile = Join-Path $p "test_write.txt"
            Set-Content -Path $testFile -Value "test"
            Remove-Item -Path $testFile -Force
            $writable = $true
        } catch {
            $writable = $false
        }
    }
    Write-Output "Path: $p | Exists: $exists | Writable: $writable"
}
