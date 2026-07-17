Set-Location "C:\Users\qiling\Desktop\ys-cms"
$fixed = @("wt-plan","wt-code","wt-review","wt-test","wt-perf","wt-sec")
$wts = Get-ChildItem ".kilo\worktrees" -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }
$n = 0
$deleted = @()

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
  $deleted = $deleted + $wt
  $n = $n + 1
}
git worktree prune 2>$null

$am = ".kilo\agent-manager.json"
if (Test-Path $am) {
  $raw = Get-Content $am -Raw -ErrorAction SilentlyContinue
  if ($raw -and $raw -ne "{}") {
    $json = $raw | ConvertFrom-Json -ErrorAction SilentlyContinue
    if ($json -and $json.worktrees) {
      $validBranches = @(git branch --list 2>$null | ForEach-Object { $_ -replace "^\*?\s*", "" })
      $removeKeys = @()
      foreach ($kv in $json.worktrees.PSObject.Properties) {
        if ($kv.Value.branch -and $validBranches -notcontains $kv.Value.branch) {
          $removeKeys = $removeKeys + $kv.Name
        }
      }
      foreach ($k in $removeKeys) { $json.worktrees.PSObject.Properties.Remove($k) }
      $removeSessions = @()
      foreach ($kv in $json.sessions.PSObject.Properties) {
        if ($null -eq $kv.Value.worktreeId -or $removeKeys -contains $kv.Value.worktreeId) {
          $removeSessions = $removeSessions + $kv.Name
        }
      }
      foreach ($k in $removeSessions) { $json.sessions.PSObject.Properties.Remove($k) }
      $json | ConvertTo-Json -Depth 10 | Set-Content $am -Force
    }
  }
}

Write-Output ("cleaned " + $n)
