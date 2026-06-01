# 1. Run subst /d via .NET Process Start to clean up
$psiSub = New-Object System.Diagnostics.ProcessStartInfo
$psiSub.FileName = "C:\Windows\System32\subst.exe"
$psiSub.Arguments = "X: /d"
$psiSub.UseShellExecute = $false
try {
    $p = [System.Diagnostics.Process]::Start($psiSub)
    $p.WaitForExit()
} catch {}

# 2. Run subst X: path via .NET Process Start
$psiSub.Arguments = "X: `"c:\Users\DELL\OneDrive\Apps\amul animation`""
$p = [System.Diagnostics.Process]::Start($psiSub)
$p.WaitForExit()

# 3. Run git status in X:\
$psiGit = New-Object System.Diagnostics.ProcessStartInfo
$psiGit.FileName = "git.exe"
$psiGit.Arguments = "status"
$psiGit.WorkingDirectory = "X:\"
$psiGit.RedirectStandardOutput = $true
$psiGit.RedirectStandardError = $true
$psiGit.UseShellExecute = $false

$p = [System.Diagnostics.Process]::Start($psiGit)
$p.WaitForExit()

$out = $p.StandardOutput.ReadToEnd()
$err = $p.StandardError.ReadToEnd()
Write-Output "STDOUT: $out"
Write-Output "STDERR: $err"
