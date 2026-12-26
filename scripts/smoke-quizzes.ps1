# Phase 2b API smoke — quizzes/themes/assign/attempts against the local dev API.
# Usage: pwsh -File scripts\smoke-quizzes.ps1
$ErrorActionPreference = 'Stop'
$Base = 'http://localhost:5173/api'
$fail = 0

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

# 1. fresh parent account each run (deterministic counts regardless of old data)
$email = "smoke2b-$([guid]::NewGuid().ToString('N').Substring(0,8))@test.dev"
$login = JSend 'POST' '/auth/register' @{ email = $email; password = 'Password1!'; name = 'Smoke Parent'; role = 'parent' } $null
$tok = $null; if ($login) { $tok = $login.accessToken }
Check 'register+login parent' ([bool]$tok)

# 2. themes seeded
$th = JGet '/themes' $tok
Check 'themes: 8' ($th.themes.Count -eq 8) "got $($th.themes.Count)"
Check 'themes: 25 questions each' (($th.themes | ForEach-Object { $_.questions.Count } | Where-Object { $_ -ne 25 }).Count -eq 0)
$storyTheme = $th.themes | Where-Object { $_.key -eq 'story' } | Select-Object -First 1
Check 'story theme flagged unplayable' ($storyTheme.playable -eq $false)

# 3. create blank quiz
$q = JSend 'POST' '/quizzes' @{ title = 'Smoke Blank'; description = 'd'; source = 'blank' } $tok
Check 'create blank quiz' ([bool]$q.quiz.id)
$qid = $q.quiz.id

# 4. create from template
$t = JSend 'POST' '/quizzes' @{ title = 'Smoke Maths'; source = 'template'; themeKey = 'maths' } $tok
Check 'create template quiz (25 qs)' ($t.questionCount -eq 25) "got $($t.questionCount)"
$tid = $t.quiz.id

# 5. editor: add + replace questions
JSend 'POST' "/quizzes/$qid/questions" @{ question = 'What is 1+1?'; choices = @('1','2','3'); answerIndex = 1 } $tok | Out-Null
$save = JSend 'PUT' "/quizzes/$qid/questions" @{ questions = @(
  @{ question = 'What is 2+2?'; choices = @('3','4','5'); answerIndex = 1 },
  @{ question = 'What is 3+3?'; choices = @('6','7','8'); answerIndex = 0 }
) } $tok
Check 'replace questions (2)' ($save.count -eq 2) "got $($save.count)"

# 6. settings patch
$p = JSend 'PATCH' "/quizzes/$qid" @{ status = 'published'; passPercent = 70 } $tok
Check 'patch settings' ($p.quiz.status -eq 'published' -and $p.quiz.passPercent -eq 70)

# 7. CSV import (dry run then commit)
$csv = @'
question,option_a,option_b,option_c,option_d,answer,points
What is 5+5?,7,10,11,12,B,10
Which is odd: 2 4 6 9?,2,4,9,6,C,10
'@
$dry = JSend 'POST' "/quizzes/$qid/import" @{ csv = $csv; dryRun = $true } $tok
Check 'csv dry-run: 2 rows' ($dry.importable -eq 2) "got $($dry.importable)"
$imp = JSend 'POST' "/quizzes/$qid/import" @{ csv = $csv } $tok
Check 'csv import: 2 rows' ($imp.imported -eq 2) "got $($imp.imported)"

# 8. get quiz editor payload
$ed = JGet "/quizzes/$qid" $tok
Check 'editor: 4 questions' ($ed.questions.Count -eq 4) "got $($ed.questions.Count)"
Check 'editor: choices parsed' ($ed.questions[0].choices.Count -ge 3)

# 9. assign to a child
$kids = JGet '/children' $tok
$cid = $null
if ($kids.children.Count -eq 0) {
  $nc = JSend 'POST' '/children' @{ name = 'Smoke Kid'; avatar = '🦊'; color = 'brand' } $tok
  $cid = $nc.child.id
} else { $cid = $kids.children[0].id }
$a = JSend 'POST' "/quizzes/$qid/assign" @{ childIds = @($cid) } $tok
Check 'assign child' ($a.assigned -contains $cid)

# 10. attempts report (empty)
$at = JGet "/quizzes/$qid/attempts" $tok
Check 'attempts: notStarted has 1' ($at.notStarted.Count -eq 1) "got $($at.notStarted.Count)"

# 11. list library
$lib = JGet '/quizzes' $tok
Check 'library: 2 quizzes' ($lib.quizzes.Count -eq 2) "got $($lib.quizzes.Count)"
Check 'library: question counts' (($lib.quizzes | Where-Object { $_.id -eq $tid }).question_count -eq 25)

# 12. delete one quiz
$del = JSend 'DELETE' "/quizzes/$tid" $null $tok
Check 'delete quiz' ($del.ok -eq $true)
$lib2 = JGet '/quizzes' $tok
Check 'library after delete: 1' ($lib2.quizzes.Count -eq 1) "got $($lib2.quizzes.Count)"

# 13. template bank is read-only for parents — the seeded questions are shared
#     infrastructure; a parent must never be able to modify or delete them.
function JStatus($method, $path, $body, $tok) {
  try {
    $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
    $r = Invoke-WebRequest -Uri "$Base$path" -Method $method -Headers $h -ContentType 'application/json' `
      -Body $(if ($null -ne $body) { $body | ConvertTo-Json -Depth 8 } else { $null }) -UseBasicParsing
    return [int]$r.StatusCode
  } catch {
    $resp = $_.Exception.Response
    return $(if ($resp) { [int]$resp.StatusCode } else { 0 })
  }
}
Check 'POST /themes rejected' ((JStatus 'POST' '/themes' @{ key = 'evil' } $tok) -eq 405) "got $(JStatus 'POST' '/themes' @{ key = 'evil' } $tok)"
Check 'PUT /themes rejected' ((JStatus 'PUT' '/themes' $null $tok) -eq 405) "got $(JStatus 'PUT' '/themes' $null $tok)"
Check 'DELETE /themes rejected' ((JStatus 'DELETE' '/themes' $null $tok) -eq 405) "got $(JStatus 'DELETE' '/themes' $null $tok)"

# ...and after every create/edit/delete the parent just performed, the bank is
# still complete: editing/deleting a QUIZ only ever touches quiz_questions.
$th2 = JGet '/themes' $tok
Check 'bank intact: 8 themes after parent edits' ($th2.themes.Count -eq 8) "got $($th2.themes.Count)"
Check 'bank intact: 25 questions each after parent edits' (($th2.themes | ForEach-Object { $_.questions.Count } | Where-Object { $_ -ne 25 }).Count -eq 0)
Check 'bank intact: maths questions unchanged' (($th2.themes | Where-Object { $_.key -eq 'maths' }).questions.Count -eq 25)

Write-Host ""
if ($fail -eq 0) { Write-Host 'ALL SMOKE CHECKS PASSED' -ForegroundColor Green; exit 0 }
Write-Host "$fail CHECK(S) FAILED" -ForegroundColor Red; exit 1
