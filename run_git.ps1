$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "git.exe"
$psi.WorkingDirectory = "C:\ProgramData"
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.UseShellExecute = $false

$psi.Arguments = "init"
$p = [System.Diagnostics.Process]::Start($psi)
$p.WaitForExit()
$out = $p.StandardOutput.ReadToEnd()
$err = $p.StandardError.ReadToEnd()
Write-Output "INIT STDOUT: $out"
Write-Output "INIT STDERR: $err"

$psi.Arguments = "status"
$p = [System.Diagnostics.Process]::Start($psi)
$p.WaitForExit()
$out = $p.StandardOutput.ReadToEnd()
$err = $p.StandardError.ReadToEnd()
Write-Output "STDOUT: $out"
Write-Output "STDERR: $err"
