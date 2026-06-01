$source = "c:\Users\DELL\OneDrive\Apps\amul animation"
$target = "C:\Windows\Temp\amul-animation-push"

# 1. Create target folder if not exists
if (-not (Test-Path $target)) {
    New-Item -ItemType Directory -Force -Path $target | Out-Null
} else {
    # Clean previous temp folder files (except .git to speed up if it exists, or just clean everything)
    Remove-Item -Path "$target\*" -Recurse -Force -ErrorAction SilentlyContinue
}

# 2. Copy files (excluding node_modules and scripts)
Write-Output "Copying files to temporary staging folder..."
Copy-Item -Path "$source\*" -Destination $target -Recurse -Force -Exclude "node_modules", ".git", "*_push.ps1", "run_git.ps1", "git_status.ps1"

# 3. Define ProcessStartInfo runner helper function
function Run-Git($arguments, $workingDir) {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "git.exe"
    $psi.Arguments = $arguments
    $psi.WorkingDirectory = $workingDir
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.UseShellExecute = $false
    
    $p = [System.Diagnostics.Process]::Start($psi)
    $p.WaitForExit()
    
    $out = $p.StandardOutput.ReadToEnd()
    $err = $p.StandardError.ReadToEnd()
    
    return [PSCustomObject]@{
        Stdout = $out
        Stderr = $err
        ExitCode = $p.ExitCode
    }
}

# 4. Git Init
Write-Output "Initializing git repository in staging..."
$res = Run-Git "init" $target
Write-Output "Init Out: $($res.Stdout)"
Write-Output "Init Err: $($res.Stderr)"

# 5. Git Remote
Write-Output "Setting remote origin..."
# Check if remote already exists (in case we didn't wipe .git)
$res = Run-Git "remote add origin https://github.com/krishnaraju7674/amul-animation" $target
if ($res.ExitCode -ne 0) {
    $res = Run-Git "remote set-url origin https://github.com/krishnaraju7674/amul-animation" $target
}
Write-Output "Remote Out: $($res.Stdout)"
Write-Output "Remote Err: $($res.Stderr)"

# 6. Git Add
Write-Output "Staging files..."
$res = Run-Git "add -A" $target
Write-Output "Add Out: $($res.Stdout)"
Write-Output "Add Err: $($res.Stderr)"

# 7. Git Commit
Write-Output "Committing changes..."
$res = Run-Git "commit -m 'feat: Add premium glassmorphic navbar and aesthetic animations for Vercel deployment'" $target
Write-Output "Commit Out: $($res.Stdout)"
Write-Output "Commit Err: $($res.Stderr)"

# 8. Git Branch Rename
$res = Run-Git "branch -M main" $target

# 9. Git Push
Write-Output "Pushing to GitHub (main)..."
$res = Run-Git "push -u -f origin main" $target
Write-Output "Push Out: $($res.Stdout)"
Write-Output "Push Err: $($res.Stderr)"
Write-Output "Git Staging & Push Finished!"
