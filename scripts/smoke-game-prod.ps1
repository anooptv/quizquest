# Quick prod E2E for the Phase 2d engine: register -> child -> quiz ->
# start -> answer -> finish. No emoji literals (PowerShell 5.1 ANSI issue).
$ErrorActionPreference = 'Stop'
$Base = 'https://quizquest-ten.vercel.app/api'
$fail = 0
$uname = "prodgame$([guid]::NewGuid().ToString('N').Substring(0,6))"

function Check($name, $cond, $detail = '') {
  if ($cond) { Write-Host "  PASS  $name" -ForegroundColor Green }
  else { Write-Host "  FAIL  $name $detail" -ForegroundColor Red; $script:fail++ }
}
function JSend($method, $path, $body, $tok) {
  $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
  $r = if ($method -eq 'GET') {
    Invoke-WebRequest -Uri "$Base$path" -Method GET -Headers $h -UseBasicParsing -TimeoutSec 60
  } else {
    Invoke-WebRequest -Uri "$Base$path" -Method $method -Headers $h -ContentType 'application/json' `
      -Body ($body | ConvertTo-Json -Depth 8) -UseBasicParsing -TimeoutSec 60
  }
  $r.Content | ConvertFrom-Json
}

$email = "prodd2d-$([guid]::NewGuid().ToString('N').Substring(0,8))@test.dev"
$login = JSend 'POST' '/auth/register' @{ email = $email; password = 'Password1!'; name = 'Prod Game Parent' } $null
$ptok = $login.accessToken
Check 'prod register' ([bool]$ptok)

$kid = JSend 'POST' '/children' @{ name = 'Prod Player'; avatar = 'Fox'; color = 'mint' } $ptok
JSend 'PATCH' "/children/$($kid.child.id)/credentials" @{ username = $uname; password = 'arcade123'; loginEnabled = $true } $ptok | Out-Null
$cl = JSend 'POST' '/auth/child-login' @{ username = $uname; password = 'arcade123' } $null
$ctok = $cl.accessToken
Check 'prod child login' ([bool]$ctok)

$q = JSend 'POST' '/quizzes' @{ title = 'Prod Game Smoke'; source = 'template'; themeKey = 'maths' } $ptok
$qid = $q.quiz.id
JSend 'PATCH' "/quizzes/$qid" @{ status = 'published' } $ptok | Out-Null
JSend 'POST' "/quizzes/$qid/assign" @{ childIds = @($kid.child.id) } $ptok | Out-Null

$editor = JSend 'GET' "/quizzes/$qid" $null $ptok
$origById = @{}
foreach ($oq in $editor.questions) { $origById[[int]$oq.id] = $oq }

$start = JSend 'POST' "/play/quizzes/$qid/start" @{} $ctok
Check 'prod start' ([bool]$start.attemptId) ($start | ConvertTo-Json -Compress)
$leak = $false
foreach ($pq in $start.questions) {
  if ($pq.PSObject.Properties.Name -contains 'answerIndex') { $leak = $true }
}
Check 'prod no answer leak' (-not $leak)

$allCorrect = $true
foreach ($pq in $start.questions) {
  $orig = $origById[[int]$pq.id]
  $answerText = $orig.choices[$orig.answerIndex]
  $playIdx = [array]::IndexOf([string[]]$pq.choices, [string]$answerText)
  if ($playIdx -lt 0) { $allCorrect = $false; continue }
  $a = JSend 'POST' "/play/attempts/$($start.attemptId)/answer" @{ questionId = $pq.id; choiceIndex = $playIdx; ms = 650 } $ctok
  if (-not $a.correct) { $allCorrect = $false }
}
Check 'prod answers correct' $allCorrect

$fin = JSend 'POST' "/play/attempts/$($start.attemptId)/finish" @{} $ctok
Check 'prod finish 100%' ($fin.result.scorePercent -eq 100) ($fin.result | ConvertTo-Json -Compress)
Check 'prod XP awarded' ($fin.result.xpEarned -gt 0 -and $fin.child.xp -gt 0)
Check 'prod badges' (($fin.badges -contains 'first_quiz') -and ($fin.badges -contains 'perfect_score')) ($fin.badges -join ',')

$att = JSend 'GET' "/play/attempts/$($start.attemptId)" $null $ctok
Check 'prod GET attempt' ($att.attempt.scorePercent -eq 100 -and $att.stars -eq 3)

Write-Host ""
if ($fail -eq 0) { Write-Host 'PROD E2E PASSED' -ForegroundColor Green; exit 0 }
Write-Host "$fail CHECK(S) FAILED" -ForegroundColor Red; exit 1
