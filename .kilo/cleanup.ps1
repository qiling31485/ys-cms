Set-Location "C:\Users\qiling\Desktop\ys-cms"
$fixed = @("wt-plan","wt-code","wt-review","wt-test","wt-perf","wt-sec")
$wts = Get-ChildItem ".kilo\worktrees" -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }
if (-not $wts) { exit 0 }
$n = 0
foreach ($wt in $wts) {
  if ($fixed -contains $wt) { continue }
  $b = git branch --list $wt 2>$null
  if (-not $b) { continue }
  $pc = git merge-base $wt master 2>$null
  $hc = git rev-parse $wt 2>$null
  if ($pc -eq $hc) {
    Remove-Item -Recurse -Force ".kilo\worktrees\$wt" -ErrorAction SilentlyContinue
    git branch -D $wt 2>$null
  } else {
    git merge --squash $wt 2>$null
    if ($LASTEXITCODE -eq 0) { git commit -m "merge" 2>$null }
    Remove-Item -Recurse -Force ".kilo\worktrees\$wt" -ErrorAction SilentlyContinue
    git branch -D $wt 2>$null
  }
  $n++
}
git worktree prune 2>$null
Write-Output "cleaned $n"
