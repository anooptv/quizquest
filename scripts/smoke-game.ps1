# Phase 2d API smoke — game engine: start / answer / finish, timers, badges.
# Usage: powershell -File scripts\smoke-game.ps1   (dev server must be running)
$ErrorActionPreference = 'Stop'
$Base = 'http://localhost:5173/api'
$fail = 0
$uname = "gamekid$([guid]::NewGuid().ToString('N').Substring(0,6))"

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
      -Body ($(if ($null -ne $body) { $body | ConvertTo-Json -Depth 8 } else { $null })) -UseBasicParsing
    return @{ status = [int]$r.StatusCode; data = ($r.Content | ConvertFrom-Json) }
  } catch {
    $resp = $_.Exception.Response
    $status = if ($resp) { [int]$resp.StatusCode } else { 0 }
    $data = $null
    try { $stream = $resp.GetResponseStream(); $reader = New-Object System.IO.StreamReader($stream); $data = ($reader.ReadToEnd() | ConvertFrom-Json) } catch {}
    return @{ status = $status; data = $data }
  }
}

# 1. parent + kid + published assigned quiz
$email = "smoke2d-$([guid]::NewGuid().ToString('N').Substring(0,8))@test.dev"
$login = JSend 'POST' '/auth/register' @{ email = $email; password = 'Password1!'; name = 'Game Parent' } $null
$ptok = $login.accessToken
Check 'register parent' ([bool]$ptok)

$kid = JSend 'POST' '/children' @{ name = 'Game Kid'; avatar = 'Fox'; color = 'mint' } $ptok
$cid = $kid.child.id
JSend 'PATCH' "/children/$cid/credentials" @{ username = $uname; password = 'arcade123'; loginEnabled = $true } $ptok | Out-Null
$cl = JSend 'POST' '/auth/child-login' @{ username = $uname; password = 'arcade123' } $null
$ctok = $cl.accessToken
Check 'kid login' ([bool]$ctok)

$q = JSend 'POST' '/quizzes' @{ title = 'Game Smoke'; source = 'template'; themeKey = 'maths' } $ptok
$qid = $q.quiz.id
JSend 'PATCH' "/quizzes/$qid" @{ status = 'published' } $ptok | Out-Null
JSend 'POST' "/quizzes/$qid/assign" @{ childIds = @($cid) } $ptok | Out-Null

# Parent editor view has the answers (used to compute correct play indices)
$editor = JGet "/quizzes/$qid" $ptok
$origById = @{}
foreach ($oq in $editor.questions) { $origById[[int]$oq.id] = $oq }

# 2. start
$start = JSend 'POST' "/play/quizzes/$qid/start" @{} $ctok
Check 'start returns attempt' ([bool]$start.attemptId) ($start | ConvertTo-Json -Compress)
Check 'start has questions' ($start.questions.Count -eq 25) "got $($start.questions.Count)"
$leak = $false
foreach ($pq in $start.questions) {
  if ($pq.PSObject.Properties.Name -contains 'answerIndex' -or $pq.PSObject.Properties.Name -contains 'answer_index') { $leak = $true }
}
Check 'answers never sent to client' (-not $leak)
Check 'start returns server clock' ([bool]$start.serverNow)

# 3. answer every question CORRECTLY (map play order back via parent editor)
$allCorrect = $true
$combo = 0
foreach ($pq in $start.questions) {
  $orig = $origById[[int]$pq.id]
  $answerText = $orig.choices[$orig.answerIndex]
  $playIdx = [array]::IndexOf([string[]]$pq.choices, [string]$answerText)
  if ($playIdx -lt 0) { $allCorrect = $false; continue }
  $a = JSend 'POST' "/play/attempts/$($start.attemptId)/answer" @{ questionId = $pq.id; choiceIndex = $playIdx; ms = 700 } $ctok
  if (-not $a.correct) { $allCorrect = $false }
  if ($a.combo -ne 0) { $combo = [Math]::Max($combo, $a.combo) }
}
Check 'all answers scored correct' $allCorrect
Check 'combo counts consecutive correct' ($combo -ge 5) "max combo $combo"

# double-answer rejected
$firstQ = $start.questions[0]
$dup = JSendStatus 'POST' "/play/attempts/$($start.attemptId)/answer" @{ questionId = $firstQ.id; choiceIndex = 0; ms = 100 } $ctok
Check 'double answer rejected' ($dup.status -eq 409) "status $($dup.status)"

# unknown question rejected
$badQ = JSendStatus 'POST' "/play/attempts/$($start.attemptId)/answer" @{ questionId = 999999999; choiceIndex = 0; ms = 100 } $ctok
Check 'unknown question rejected' ($badQ.status -eq 400) "status $($badQ.status)"

# 4. finish → perfect score, XP/coins/badges
$fin = JSend 'POST' "/play/attempts/$($start.attemptId)/finish" @{} $ctok
Check 'finish scores 25/25' ($fin.result.correct -eq 25 -and $fin.result.total -eq 25) ($fin.result | ConvertTo-Json -Compress)
Check 'finish 100 percent' ($fin.result.scorePercent -eq 100)
Check 'finish awards XP' ($fin.result.xpEarned -gt 0) "xp $($fin.result.xpEarned)"
Check 'finish awards coins' ($fin.result.coinsEarned -gt 0) "coins $($fin.result.coinsEarned)"
Check 'finish 3 stars' ($fin.result.stars -eq 3)
Check 'badge first_quiz' ($fin.badges -contains 'first_quiz') ($fin.badges -join ',')
Check 'badge perfect_score' ($fin.badges -contains 'perfect_score') ($fin.badges -join ',')
Check 'child counters updated' ($fin.child.xp -gt 0 -and $fin.child.coins -gt 0) ($fin.child | ConvertTo-Json -Compress)

# idempotent replay
$replay = JSend 'POST' "/play/attempts/$($start.attemptId)/finish" @{} $ctok
Check 'finish is idempotent' ($replay.alreadyFinished -eq $true -and $replay.result.correct -eq 25)

# GET attempt (results page refresh)
$att = JGet "/play/attempts/$($start.attemptId)" $ctok
Check 'GET attempt result' ($att.attempt.scorePercent -eq 100 -and $att.stars -eq 3)
Check 'GET attempt has quiz title' ($att.attempt.quizTitle -eq 'Game Smoke')
$attWrong = JSendStatus 'GET' '/play/attempts/999999999' $null $ctok
Check 'foreign attempt blocked' ($attWrong.status -eq 404 -or $attWrong.status -eq 400) "status $($attWrong.status)"

# 5. retake rules: turn retakes OFF, second start must 409
JSend 'PATCH' "/quizzes/$qid" @{ allowRetake = $false } $ptok | Out-Null
$noRetake = JSendStatus 'POST' "/play/quizzes/$qid/start" @{} $ctok
Check 'retake blocked when off' ($noRetake.status -eq 409) "status $($noRetake.status)"
JSend 'PATCH' "/quizzes/$qid" @{ allowRetake = $true } $ptok | Out-Null

# 6. wrong answers score correctly (second attempt, answer everything wrong)
$start2 = JSend 'POST' "/play/quizzes/$qid/start" @{} $ctok
foreach ($pq in $start2.questions) {
  $orig = $origById[[int]$pq.id]
  $answerText = $orig.choices[$orig.answerIndex]
  $playIdx = [array]::IndexOf([string[]]$pq.choices, [string]$answerText)
  $wrongIdx = 0; if ($playIdx -eq 0) { $wrongIdx = 1 }
  JSend 'POST' "/play/attempts/$($start2.attemptId)/answer" @{ questionId = $pq.id; choiceIndex = $wrongIdx; ms = 400 } $ctok | Out-Null
}
$fin2 = JSend 'POST' "/play/attempts/$($start2.attemptId)/finish" @{} $ctok
Check 'all-wrong scores 0' ($fin2.result.correct -eq 0 -and $fin2.result.scorePercent -eq 0) ($fin2.result | ConvertTo-Json -Compress)
Check 'all-wrong no stars' ($fin2.result.stars -eq 0)
Check 'streak not double-counted same day' ($fin2.child.streak -eq $fin.child.streak) "streak $($fin2.child.streak)"

# 7. unassigned kid cannot start
$kid2 = JSend 'POST' '/children' @{ name = 'Other Player'; avatar = 'Tiger'; color = 'sky' } $ptok
$uname2 = "other$([guid]::NewGuid().ToString('N').Substring(0,6))"
JSend 'PATCH' "/children/$($kid2.child.id)/credentials" @{ username = $uname2; password = 'arcade123'; loginEnabled = $true } $ptok | Out-Null
$cl2 = JSend 'POST' '/auth/child-login' @{ username = $uname2; password = 'arcade123' } $null
$ctok2 = $cl2.accessToken
$notAssigned = JSendStatus 'POST' "/play/quizzes/$qid/start" @{} $ctok2
Check 'unassigned kid blocked' ($notAssigned.status -eq 403) "status $($notAssigned.status)"

# parent token must not reach the engine
$parentStart = JSendStatus 'POST' "/play/quizzes/$qid/start" @{} $ptok
Check 'parent blocked from engine' ($parentStart.status -eq 401 -or $parentStart.status -eq 403) "status $($parentStart.status)"

# 8. timed quiz: 1s limit + 5s grace → answer expired, finish timed out
$q3 = JSend 'POST' '/quizzes' @{ title = 'Timed Smoke'; source = 'template'; themeKey = 'maths' } $ptok
$qid3 = $q3.quiz.id
JSend 'PATCH' "/quizzes/$qid3" @{ status = 'published'; timeLimitSec = 1; allowRetake = $true } $ptok | Out-Null
JSend 'POST' "/quizzes/$qid3/assign" @{ childIds = @($cid) } $ptok | Out-Null
$start3 = JSend 'POST' "/play/quizzes/$qid3/start" @{} $ctok
Start-Sleep -Seconds 7
$expired = JSend 'POST' "/play/attempts/$($start3.attemptId)/answer" @{ questionId = $start3.questions[0].id; choiceIndex = 0; ms = 9000 } $ctok
Check 'answer after deadline reports expired' ($expired.expired -eq $true) ($expired | ConvertTo-Json -Compress)
$fin3 = JSend 'POST' "/play/attempts/$($start3.attemptId)/finish" @{ timedOut = $true } $ctok
Check 'finish marks timed out' ($fin3.result.timedOut -eq $true)
Check 'timed-out still scores unanswered as wrong' ($fin3.result.correct -eq 0) "correct $($fin3.result.correct)"

# 9. draft quiz not playable
$q4 = JSend 'POST' '/quizzes' @{ title = 'Draft Game'; source = 'blank' } $ptok
JSend 'POST' "/quizzes/$($q4.quiz.id)/assign" @{ childIds = @($cid) } $ptok | Out-Null
$draft = JSendStatus 'POST' "/play/quizzes/$($q4.quiz.id)/start" @{} $ctok
Check 'draft quiz not playable' ($draft.status -eq 403) "status $($draft.status)"

# 10. parent marks drill-in has questionStats
$marks = JGet "/quizzes/$qid/attempts" $ptok
Check 'marks include questionStats' ($null -ne $marks.questionStats -and $marks.questionStats.Count -eq 25) "count $($marks.questionStats.Count)"
$oneMissed = $marks.questionStats | Where-Object { $_.percent -lt 100 } | Select-Object -First 1
Check 'questionStats shows partial accuracy' ($null -ne $oneMissed) ($marks.questionStats | ConvertTo-Json -Compress)

Write-Host ""
if ($fail -eq 0) { Write-Host 'ALL PHASE 2d SMOKE CHECKS PASSED' -ForegroundColor Green; exit 0 }
Write-Host "$fail CHECK(S) FAILED" -ForegroundColor Red; exit 1
