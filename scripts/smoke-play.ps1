# Phase 2c API smoke â€” kid credentials, child session, play endpoints, guards.
# Usage: powershell -File scripts\smoke-play.ps1   (dev server must be running)
$ErrorActionPreference = 'Stop'
$Base = 'http://localhost:5173/api'
$fail = 0
$uname = "playkid$([guid]::NewGuid().ToString('N').Substring(0,6))"

function Check($name, $cond, $detail = '') {
  if ($cond) { Write-Host "  PASS  $name" -ForegroundColor Green }
  else { Write-Host "  FAIL  $name $detail" -ForegroundColor Red; $script:fail++ }
}
function JGet($path, $tok) {
  $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
  (Invoke-WebRequest -Uri "$Base$path" -Headers $h -UseBasicParsing).Content | ConvertFrom-Json
}
function JSend($method, $path, $body, $tok) {
  $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
  $r = Invoke-WebRequest -Uri "$Base$path" -Method $method -Headers $h -ContentType 'application/json' `
    -Body ($body | ConvertTo-Json -Depth 8) -UseBasicParsing
  $r.Content | ConvertFrom-Json
}
function JSendStatus($method, $path, $body, $tok) {
  try {
    $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
    $r = Invoke-WebRequest -Uri "$Base$path" -Method $method -Headers $h -ContentType 'application/json' `
      -Body ($body | ConvertTo-Json -Depth 8) -UseBasicParsing
    return @{ status = [int]$r.StatusCode; data = ($r.Content | ConvertFrom-Json) }
  } catch {
    $resp = $_.Exception.Response
    $status = if ($resp) { [int]$resp.StatusCode } else { 0 }
    $data = $null
    try { $stream = $resp.GetResponseStream(); $reader = New-Object System.IO.StreamReader($stream); $data = ($reader.ReadToEnd() | ConvertFrom-Json) } catch {}
    return @{ status = $status; data = $data }
  }
}

# 1. parent + child
$email = "smoke2c-$([guid]::NewGuid().ToString('N').Substring(0,8))@test.dev"
$login = JSend 'POST' '/auth/register' @{ email = $email; password = 'Password1!'; name = 'Play Parent' } $null
$ptok = $login.accessToken
Check 'register parent' ([bool]$ptok)
$kid = JSend 'POST' '/children' @{ name = 'Play Kid'; avatar = 'Fox'; color = 'mint' } $ptok
$cid = $kid.child.id
Check 'create learner' ([bool]$cid)

# 2. credentials: set + read back (reversible encryption)
$cr = JSend 'PATCH' "/children/$cid/credentials" @{ username = $uname; password = 'arcade123'; loginEnabled = $true } $ptok
Check 'set credentials' ($cr.username -eq $uname -and $cr.loginEnabled -eq $true) ($cr | ConvertTo-Json -Compress)
$crGet = JGet "/children/$cid/credentials" $ptok
Check 'read password back' ($crGet.password -eq 'arcade123') "got '$($crGet.password)'"

# 3. child login + session
$cl = JSend 'POST' '/auth/child-login' @{ username = $uname; password = 'arcade123' } $null
$ctok = $cl.accessToken
Check 'child login' ([bool]$ctok)
Check 'child login payload' ($cl.child.id -eq $cid -and $cl.child.name -eq 'Play Kid')
Check 'child has no email leak' (-not ($cl.child.PSObject.Properties.Name -contains 'email'))

$bad = JSendStatus 'POST' '/auth/child-login' @{ username = $uname; password = 'wrong-pass' } $null
Check 'bad password rejected' ($bad.status -eq 401) "status $($bad.status)"
$noUser = JSendStatus 'POST' '/auth/child-login' @{ username = 'ghostkid'; password = 'whatever1' } $null
Check 'unknown username rejected' ($noUser.status -eq 401) "status $($noUser.status)"

# 4. play endpoints (child session)
$me = JGet '/play/me' $ctok
Check 'play/me returns own child' ($me.child.id -eq $cid -and $me.child.username -eq $uname)
Check 'play/me has xp/coins/streak' (($me.child.xp -eq 0) -and ($me.child.coins -eq 0) -and ($me.child.streak -eq 0))
Check 'play/me stats shape' ($null -ne $me.stats -and $null -ne $me.badges)
Check 'play/me does not leak parent' (-not ($me.child.PSObject.Properties.Name -contains 'parent_id'))

$games0 = JGet '/play/games' $ctok
Check 'play/games empty at first' ($games0.games.Count -eq 0)

$av = JSendStatus 'PATCH' '/play/avatar' @{ bodyColor = '#7C5CFF'; hat = 'cap'; face = 'smile' } $ctok
Check 'avatar saved' ($av.status -eq 200 -and $av.data.avatarConfig.hat -eq 'cap') "status $($av.status)"
$avBad = JSendStatus 'PATCH' '/play/avatar' @{ bodyColor = 12345 } $ctok
Check 'avatar rejects non-strings' ($avBad.status -eq 400) "status $($avBad.status)"

# 5. guards: child tokens must NOT reach parent APIs
$g1 = JSendStatus 'GET' '/quizzes' $null $ctok
Check 'child blocked from /quizzes' ($g1.status -eq 403) "status $($g1.status)"
$g2 = JSendStatus 'GET' '/children' $null $ctok
Check 'child blocked from /children' ($g2.status -eq 403) "status $($g2.status)"
$g3 = JSendStatus 'GET' '/admin/users' $null $ctok
Check 'child blocked from /admin' ($g3.status -eq 403) "status $($g3.status)"
$g4 = JSendStatus 'GET' '/play/me' $null $ptok
Check 'parent token rejected by /play' ($g4.status -eq 401) "status $($g4.status)"

# 6. publish + assign a quiz â†’ shows up in the kid library
$q = JSend 'POST' '/quizzes' @{ title = 'Play Smoke'; source = 'template'; themeKey = 'maths' } $ptok
$qid = $q.quiz.id
JSend 'PATCH' "/quizzes/$qid" @{ status = 'published' } $ptok | Out-Null
JSend 'POST' "/quizzes/$qid/assign" @{ childIds = @($cid) } $ptok | Out-Null
$games1 = JGet '/play/games' $ctok
Check 'assigned published quiz appears' ($games1.games.Count -eq 1 -and $games1.games[0].id -eq $qid)
Check 'game row has theme + counts' ($games1.games[0].questionCount -eq 25 -and $games1.games[0].themeName -eq 'Maths' -and $games1.games[0].themeTone -eq 'brand')

# draft quiz stays hidden
$q2 = JSend 'POST' '/quizzes' @{ title = 'Draft Smoke'; source = 'blank' } $ptok
JSend 'POST' "/quizzes/$($q2.quiz.id)/assign" @{ childIds = @($cid) } $ptok | Out-Null
$games2 = JGet '/play/games' $ctok
Check 'draft quiz stays hidden' ($games2.games.Count -eq 1)

# 7. progress reset (parent)
$pr = JSend 'DELETE' "/children/$cid/progress" $null $ptok
Check 'reset progress' ($pr.ok -eq $true)

# 8. logout + refresh
$lo = JSend 'POST' '/auth/child-logout' $null $ctok
Check 'child logout ok' ($lo.ok -eq $true)

# 9. disable login â†’ login blocked
JSend 'PATCH' "/children/$cid/credentials" @{ loginEnabled = $false } $ptok | Out-Null
$dis = JSendStatus 'POST' '/auth/child-login' @{ username = $uname; password = 'arcade123' } $null
Check 'disabled login blocked' ($dis.status -eq 403) "status $($dis.status)"

# 10. username uniqueness
$kid2 = JSend 'POST' '/children' @{ name = 'Other Kid'; avatar = 'Tiger'; color = 'sky' } $ptok
$dupe = JSendStatus 'PATCH' "/children/$($kid2.child.id)/credentials" @{ username = $uname; password = 'secret99' } $ptok
Check 'duplicate username rejected' ($dupe.status -eq 409) "status $($dupe.status)"

Write-Host ""
if ($fail -eq 0) { Write-Host 'ALL PHASE 2c SMOKE CHECKS PASSED' -ForegroundColor Green; exit 0 }
Write-Host "$fail CHECK(S) FAILED" -ForegroundColor Red; exit 1

