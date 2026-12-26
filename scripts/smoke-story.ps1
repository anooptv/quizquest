# Story Studio smoke — kid writes stories, XP/badges flow, parent reads them.
# Usage: powershell -File scripts\smoke-story.ps1   (dev server must be running)
$ErrorActionPreference = 'Stop'
$Base = 'http://localhost:5173/api'
$fail = 0
$uname = "storykid$([guid]::NewGuid().ToString('N').Substring(0,6))"

function Check($name, $cond, $detail = '') {
  if ($cond) { Write-Host "  PASS  $name" -ForegroundColor Green }
  else { Write-Host "  FAIL  $name $detail" -ForegroundColor Red; $script:fail++ }
}
function JGet($path, $tok) {
  $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
  (Invoke-WebRequest -Uri "$Base$path" -Headers $h -UseBasicParsing -TimeoutSec 60).Content | ConvertFrom-Json
}
function JSend($method, $path, $body, $tok) {
  $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
  $r = Invoke-WebRequest -Uri "$Base$path" -Method $method -Headers $h -ContentType 'application/json' `
    -Body ($body | ConvertTo-Json -Depth 8) -UseBasicParsing -TimeoutSec 60
  $r.Content | ConvertFrom-Json
}
function JSendStatus($method, $path, $body, $tok) {
  try {
    $h = @{}; if ($tok) { $h["Authorization"] = "Bearer $tok" }
    $r = Invoke-WebRequest -Uri "$Base$path" -Method $method -Headers $h -ContentType 'application/json' `
      -Body ($(if ($null -ne $body) { $body | ConvertTo-Json -Depth 8 } else { $null })) -UseBasicParsing -TimeoutSec 60
    return @{ status = [int]$r.StatusCode; data = ($r.Content | ConvertFrom-Json) }
  } catch {
    $resp = $_.Exception.Response
    $status = if ($resp) { [int]$resp.StatusCode } else { 0 }
    $data = $null
    try { $stream = $resp.GetResponseStream(); $reader = New-Object System.IO.StreamReader($stream); $data = ($reader.ReadToEnd() | ConvertFrom-Json) } catch {}
    return @{ status = $status; data = $data }
  }
}

# 1. parent + kid
$email = "smokestory-$([guid]::NewGuid().ToString('N').Substring(0,8))@test.dev"
$login = JSend 'POST' '/auth/register' @{ email = $email; password = 'Password1!'; name = 'Story Parent' } $null
$ptok = $login.accessToken
Check 'register parent' ([bool]$ptok)

$kid = JSend 'POST' '/children' @{ name = 'Young Author'; avatar = 'Fox'; color = 'rose' } $ptok
JSend 'PATCH' "/children/$($kid.child.id)/credentials" @{ username = $uname; password = 'arcade123'; loginEnabled = $true } $ptok | Out-Null
$cl = JSend 'POST' '/auth/child-login' @{ username = $uname; password = 'arcade123' } $null
$ctok = $cl.accessToken
Check 'kid login' ([bool]$ctok)

# 2. GET prompt feed
$feed = JGet '/play/story' $ctok
Check 'prompt returned' ([bool]$feed.prompt) ($feed | ConvertTo-Json -Compress)
Check 'bank has 25+ prompts' ($feed.totalPrompts -ge 25) "got $($feed.totalPrompts)"
Check 'no stories yet' ($feed.recent.Count -eq 0) "got $($feed.recent.Count)"
Check 'stats start at zero' ($feed.stats.stories -eq 0 -and $feed.stats.words -eq 0)

# 3. shuffle: skip the current prompt, must get a different one
$enc = [uri]::EscapeDataString($feed.prompt)
$feed2 = JGet "/play/story?skip=$enc" $ctok
Check 'shuffle returns another prompt' ($feed2.prompt -ne $feed.prompt) "same prompt returned"

# 4. validation
$short = JSendStatus 'POST' '/play/story' @{ prompt = $feed.prompt; body = 'Too short.'; timeSpentSec = 5 } $ctok
Check 'short story rejected' ($short.status -eq 400) "status $($short.status)"
$badPrompt = JSendStatus 'POST' '/play/story' @{ prompt = 'Write about absolutely nothing ever.'; body = 'A perfectly reasonable story body that would pass the length check if the prompt were real.'; timeSpentSec = 5 } $ctok
Check 'unknown prompt rejected' ($badPrompt.status -eq 400) "status $($badPrompt.status)"

# 5. valid story (well over 15 words)
$body1 = 'The tiny dragon woke up under the old oak tree and yawned a small puff of smoke. It looked around for its mother but she was gone, so it decided to explore the village beyond the hill. Along the way it met a girl called Mia who was not scared at all and offered the dragon a shiny red apple. They became best friends and promised to protect each other for ever and ever.'
$ok = JSend 'POST' '/play/story' @{ prompt = $feed.prompt; body = $body1; timeSpentSec = 145 } $ctok
Check 'story accepted' ([bool]$ok.submission.id) ($ok | ConvertTo-Json -Compress)
Check 'word count stored' ($ok.submission.wordCount -ge 15) "words $($ok.submission.wordCount)"
Check 'XP awarded' ($ok.xpEarned -gt 0 -and $ok.child.xp -ge $ok.xpEarned) "xp $($ok.xpEarned)"
Check 'coins awarded' ($ok.coinsEarned -gt 0) "coins $($ok.coinsEarned)"
Check 'badge story_starter' ($ok.newBadges -contains 'story_starter') ($ok.newBadges -join ',')
Check 'streak starts at 1' ($ok.child.streak -eq 1) "streak $($ok.child.streak)"

# 6. second story: no duplicate badge, same-day streak unchanged
$body2 = 'Nobody believed me when I said the moon was made of cheese, so I built a rocket from cardboard and string. My cat helped me pack sandwiches for the journey and my little brother waved goodbye from the garden gate. When we landed a friendly mouse greeted us and invited us to a cheesy banquet under the stars before we flew back home for tea.'
$ok2 = JSend 'POST' '/play/story' @{ prompt = $feed2.prompt; body = $body2; timeSpentSec = 90 } $ctok
Check 'second story accepted' ([bool]$ok2.submission.id)
Check 'badge not duplicated' (-not ($ok2.newBadges -contains 'story_starter')) ($ok2.newBadges -join ',')
Check 'same-day streak unchanged' ($ok2.child.streak -eq $ok.child.streak) "streak $($ok2.child.streak)"

# 7. feed grows
$feed3 = JGet '/play/story' $ctok
Check 'recent shows 2 stories' ($feed3.recent.Count -eq 2) "got $($feed3.recent.Count)"
Check 'stats count 2 stories' ($feed3.stats.stories -eq 2) "got $($feed3.stats.stories)"
Check 'stats sum words' ($feed3.stats.words -ge 40) "words $($feed3.stats.words)"

# 8. parent reads stories
$stories = JGet '/stories' $ptok
Check 'parent sees 2 stories' ($stories.stories.Count -eq 2) "got $($stories.stories.Count)"
$first = $stories.stories | Where-Object { $_.prompt -eq $feed.prompt } | Select-Object -First 1
Check 'parent sees full body' ($first.body -like '*tiny dragon*') ($first | ConvertTo-Json -Compress)
Check 'parent sees author' ($first.childName -eq 'Young Author') "got $($first.childName)"
Check 'parent sees word count' ($first.wordCount -ge 15)

# 9. guards
$parentPlay = JSendStatus 'GET' '/play/story' $null $ptok
Check 'parent blocked from play/story' ($parentPlay.status -eq 401 -or $parentPlay.status -eq 403) "status $($parentPlay.status)"
$kidStories = JSendStatus 'GET' '/stories' $null $ctok
Check 'kid blocked from /stories' ($kidStories.status -eq 401 -or $kidStories.status -eq 403) "status $($kidStories.status)"

# 10. another parent sees nothing
$email2 = "smokestory2-$([guid]::NewGuid().ToString('N').Substring(0,8))@test.dev"
$login2 = JSend 'POST' '/auth/register' @{ email = $email2; password = 'Password1!'; name = 'Other Parent' } $null
$stories2 = JGet '/stories' $login2.accessToken
Check 'other parent sees no stories' ($stories2.stories.Count -eq 0) "got $($stories2.stories.Count)"

Write-Host ""
if ($fail -eq 0) { Write-Host 'ALL STORY SMOKE CHECKS PASSED' -ForegroundColor Green; exit 0 }
Write-Host "$fail CHECK(S) FAILED" -ForegroundColor Red; exit 1
