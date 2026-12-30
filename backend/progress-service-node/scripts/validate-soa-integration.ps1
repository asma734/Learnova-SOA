param(
  [string]$ProgressBaseUrl = 'http://localhost:8085/api/progress',
  [string]$SoapUrl = 'http://localhost:8086/certificates',
  [string]$StudentId = ('integration-student-' + [DateTime]::UtcNow.ToString('yyyyMMddHHmmss')),
  [string]$CourseId = 'integration-course-1',
  [int]$TotalLessons = 5,
  [switch]$SkipSoap
)

$ErrorActionPreference = 'Stop'

function Invoke-JsonRequest([string]$Method, [string]$Url, $Body) {
  $params = @{ Method = $Method; Uri = $Url; ContentType = 'application/json'; UseBasicParsing = $true }
  if ($null -ne $Body) { $params.Body = ($Body | ConvertTo-Json -Compress) }
  try {
    $response = Invoke-WebRequest @params
    return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = ($response.Content | ConvertFrom-Json) }
  } catch {
    $response = $_.Exception.Response
    if ($null -eq $response) { throw $_.Exception.Message }
    $reader = [IO.StreamReader]::new($response.GetResponseStream())
    try { $content = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $parsed = $null
    try { $parsed = $content | ConvertFrom-Json } catch { }
    return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = $parsed; Raw = $content }
  }
}

function Wait-ProgressService([string]$Url) {
  $healthUrl = $Url -replace '/api/progress/?$', '/health'
  for ($attempt = 1; $attempt -le 15; $attempt++) {
    try {
      $health = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing
      if ([int]$health.StatusCode -eq 200) { return }
    } catch { }
    Start-Sleep -Milliseconds 500
  }
  throw "Progress Service is not available at $healthUrl"
}

function Invoke-SoapGenerate {
  param([string]$Url, [string]$Student, [string]$Course)
  $xml = @"
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:cert="http://cert.formation.tn/">
  <soap:Header />
  <soap:Body>
    <cert:generateCertificate>
      <studentId>$Student</studentId>
      <courseId>$Course</courseId>
    </cert:generateCertificate>
  </soap:Body>
</soap:Envelope>
"@
  try {
    $response = Invoke-WebRequest -Method Post -Uri $Url -ContentType 'text/xml; charset=utf-8' -Headers @{ SOAPAction = '' } -Body $xml
    return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = $response.Content }
  } catch {
    $response = $_.Exception.Response
    $reader = [IO.StreamReader]::new($response.GetResponseStream())
    try { $content = $reader.ReadToEnd() } finally { $reader.Dispose() }
    return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = $content }
  }
}

Write-Output "TEST_STUDENT=$StudentId"
Write-Output "TEST_COURSE=$CourseId"
Wait-ProgressService $ProgressBaseUrl

$created = Invoke-JsonRequest 'POST' $ProgressBaseUrl @{ studentId = $StudentId; courseId = $CourseId; totalLessons = $TotalLessons }
if ($created.Status -ne 201) { throw "Progression creation failed: HTTP $($created.Status)" }
Write-Output "CREATE_STATUS=$($created.Status)"

for ($lesson = 1; $lesson -le $TotalLessons; $lesson++) {
  $completed = Invoke-JsonRequest 'PUT' "$ProgressBaseUrl/$StudentId/$CourseId/lessons/$lesson" $null
  if ($completed.Status -ne 200 -or $completed.Body.completedLessons.Count -ne $lesson) { throw "Lesson $lesson failed" }
  Write-Output "LESSON_${lesson}_STATUS=$($completed.Status); PERCENTAGE=$($completed.Body.percentage)"
}

$lowScore = Invoke-JsonRequest 'PUT' "$ProgressBaseUrl/$StudentId/$CourseId/quiz" @{ score = 60 }
if ($lowScore.Status -ne 200 -or $lowScore.Body.quizPassed) { throw 'Low quiz score was unexpectedly accepted' }
Write-Output "LOW_SCORE_STATUS=$($lowScore.Status); QUIZ_PASSED=$($lowScore.Body.quizPassed)"

if (-not $SkipSoap) {
  $refused = Invoke-SoapGenerate $SoapUrl $StudentId $CourseId
  if ($refused.Status -eq 200 -or $refused.Body -notmatch 'CertificateFault|NOT_COMPLETED') { throw 'Certificate was not refused after the low score' }
  Write-Output "CERTIFICATE_REFUSED_STATUS=$($refused.Status)"
}

$highScore = Invoke-JsonRequest 'PUT' "$ProgressBaseUrl/$StudentId/$CourseId/quiz" @{ score = 70 }
if ($highScore.Status -ne 200 -or -not $highScore.Body.quizPassed) { throw 'Passing quiz score was not accepted' }
Write-Output "HIGH_SCORE_STATUS=$($highScore.Status); QUIZ_PASSED=$($highScore.Body.quizPassed)"

$persisted = Invoke-JsonRequest 'GET' "$ProgressBaseUrl/$StudentId/$CourseId" $null
if ($persisted.Status -ne 200 -or -not $persisted.Body.completed -or $persisted.Body.quizScore -ne 70) { throw 'Persisted progression is invalid' }
Write-Output "PERSISTED_STATUS=$($persisted.Status); COMPLETED=$($persisted.Body.completed); SCORE=$($persisted.Body.quizScore)"

if (-not $SkipSoap) {
  $issued = Invoke-SoapGenerate $SoapUrl $StudentId $CourseId
  if ($issued.Status -ne 200 -or $issued.Body -notmatch 'generateCertificateResponse') { throw 'Certificate was not issued after both conditions were satisfied' }
  Write-Output "CERTIFICATE_ISSUED_STATUS=$($issued.Status)"
}

Write-Output 'INTEGRATION_RESULT=PASS'
