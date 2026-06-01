$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "cmd.exe"
$psi.Arguments = "/c `"c:\Users\DELL\OneDrive\Apps\amul animation\push.bat`""
$psi.WorkingDirectory = "c:\Users\DELL\Downloads\ezgif-29346afa2a743671-jpg"
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.UseShellExecute = $false

$p = [System.Diagnostics.Process]::Start($psi)
$p.WaitForExit()

$out = $p.StandardOutput.ReadToEnd()
$err = $p.StandardError.ReadToEnd()
Write-Output "STDOUT: $out"
Write-Output "STDERR: $err"
