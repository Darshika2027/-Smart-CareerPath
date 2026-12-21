
# =========================================================
# SMART CAREERPATH - SCP-25 ALL TESTS
# Authentication and Student Data Security
# =========================================================
# This script does not create students or modify
# the team's production database.
#
# Real student login and RLS tests require
# a separate DEV Supabase project and two test accounts.
# =========================================================

$ErrorActionPreference = "Stop"

$repo = Join-Path $env:USERPROFILE "Desktop\SmartCareerPath\SCP-Team-Repo"
$ui = Join-Path $repo "security-ui-preview"
$backend = Join-Path $repo "scp25-backend"

$results = @()

function Record {
    param(
        [string]$Name,
        [string]$Status,
        [string]$Details
    )

    $script:results += [pscustomobject]@{
        Test    = $Name
        Result  = $Status
        Details = $Details
    }

    $color = switch ($Status) {
        "PASS" { "Green" }
        "FAIL" { "Red" }
        default { "Yellow" }
    }

    Write-Host "[$Status] $Name - $Details" -ForegroundColor $color
}

function Read-Env {
    param([string]$Path)

    $values = @{}

    if (!(Test-Path -LiteralPath $Path)) {
        return $values
    }

    foreach ($line in Get-Content -LiteralPath $Path) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
            $values[$matches[1]] = $matches[2].Trim().Trim('"').Trim("'")
        }
    }

    return $values
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host " SMART CAREERPATH - SCP-25 ALL TESTS" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Project: Authentication and Student Data Security"
Write-Host "Production database changes: DISABLED"
Write-Host ""

# =========================================================
# TEST 1 - Check project folders
# =========================================================

if (!(Test-Path $ui) -or !(Test-Path $backend)) {
    Write-Host "ERROR: Project folders not found." -ForegroundColor Red
    Write-Host "Expected repository: $repo"
    exit 1
}

Record "Project folders" "PASS" "Frontend and backend folders found."

# =========================================================
# TEST 2 - Check Supabase source files
# =========================================================

$client = Join-Path $ui "src\lib\supabaseClient.js"
$auth = Join-Path $ui "src\lib\studentAuth.js"

if ((Test-Path $client) -and (Test-Path $auth)) {
    Record "Backend source files" "PASS" "Supabase client and authentication helper exist."
}
else {
    Record "Backend source files" "FAIL" "Missing Supabase client or authentication helper."
}

# =========================================================
# TEST 3 - Check Supabase environment configuration
# =========================================================

$envFile = Join-Path $ui ".env.local"
$config = Read-Env $envFile

$url = [string]$config["VITE_SUPABASE_URL"]
$key = [string]$config["VITE_SUPABASE_PUBLISHABLE_KEY"]

$expectedUrl = "https://awpxtschajnihpotpmxw.supabase.co"

$configValid = (
    $url.TrimEnd("/") -eq $expectedUrl -and
    $key -match '^sb_publishable_[A-Za-z0-9_-]{20,}$'
)

if ($configValid) {
    Record "Supabase configuration" "PASS" "URL and publishable key format are correct."
}
else {
    Record "Supabase configuration" "FAIL" "Check .env.local URL and publishable key."
}

# =========================================================
# TEST 4 - Check live Supabase API connection
# =========================================================

if ($configValid) {

    Write-Host ""
    Write-Host "Testing Supabase API..." -ForegroundColor Cyan

    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

        $response = Invoke-WebRequest `
            -Uri "$expectedUrl/auth/v1/health" `
            -Headers @{ apikey = $key } `
            -Method Get `
            -UseBasicParsing `
            -TimeoutSec 30 `
            -ErrorAction Stop

        if ([int]$response.StatusCode -eq 200) {
            Record "Supabase API" "PASS" "HTTP 200 - API is reachable."
        }
        else {
            Record "Supabase API" "FAIL" "Unexpected HTTP status: $($response.StatusCode)"
        }
    }
    catch {
        $status = "No HTTP response"

        if ($_.Exception.Response) {
            $status = [string][int]$_.Exception.Response.StatusCode
        }

        Record "Supabase API" "FAIL" "HTTP $status - $($_.Exception.Message)"
    }
}
else {
    Record "Supabase API" "SKIP" "Configuration must pass first."
}

# =========================================================
# TEST 5 - React production build
# =========================================================

Push-Location $ui

try {
    Write-Host ""
    Write-Host "Running React production build..." -ForegroundColor Cyan

    & npm.cmd run build

    if ($LASTEXITCODE -eq 0) {
        Record "React production build" "PASS" "Frontend build completed."
    }
    else {
        Record "React production build" "FAIL" "Build returned exit code $LASTEXITCODE."
    }
}
catch {
    Record "React production build" "FAIL" $_.Exception.Message
}
finally {
    Pop-Location
}

# =========================================================
# TEST 6 - Automated Playwright UI tests
# =========================================================

$testFile = Join-Path $ui "tests\security-ui.spec.js"

if (Test-Path $testFile) {

    Push-Location $ui

    try {
        Write-Host ""
        Write-Host "Running automated Playwright tests..." -ForegroundColor Cyan

        & npx.cmd --no-install playwright test

        if ($LASTEXITCODE -eq 0) {
            Record "Playwright UI tests" "PASS" "All discovered UI tests passed."
        }
        else {
            Record "Playwright UI tests" "FAIL" "Tests returned exit code $LASTEXITCODE."
        }
    }
    catch {
        Record "Playwright UI tests" "FAIL" $_.Exception.Message
    }
    finally {
        Pop-Location
    }
}
else {
    Record "Playwright UI tests" "SKIP" "Playwright test file not found."
}

# =========================================================
# TEST 7 - Git security check
# =========================================================

Push-Location $repo

try {
    Write-Host ""
    Write-Host "Checking Git security..." -ForegroundColor Cyan

    $tracked = & git ls-files -- `
        security-ui-preview/.env.local `
        scp25-backend/.env.test.local

    if ($LASTEXITCODE -ne 0) {
        Record "Git environment-file safety" "SKIP" "Git check could not run."
    }
    elseif ($tracked) {
        Record "Git environment-file safety" "FAIL" "A local environment file is tracked by Git."
    }
    else {
        Record "Git environment-file safety" "PASS" "Local environment files are not tracked."
    }
}
catch {
    Record "Git environment-file safety" "SKIP" $_.Exception.Message
}
finally {
    Pop-Location
}

# =========================================================
# TEST 8 - Existing read-only database audit
# =========================================================

$audit = Join-Path $backend "audit-database.ps1"

if (Test-Path $audit) {

    try {
        Write-Host ""
        Write-Host "Running database inspection..." -ForegroundColor Cyan

        & powershell.exe `
            -NoProfile `
            -ExecutionPolicy Bypass `
            -File $audit

        if ($LASTEXITCODE -eq 0) {
            Record "Database audit" "PASS" "Existing read-only audit completed."
        }
        else {
            Record "Database audit" "FAIL" "Audit returned exit code $LASTEXITCODE."
        }
    }
    catch {
        Record "Database audit" "FAIL" $_.Exception.Message
    }
}
else {
    Record "Database audit" "SKIP" "audit-database.ps1 not found."
}

# =========================================================
# TEST 9 - Real student login and RLS
# =========================================================
# These tests must use a separate DEV project.
# They will not run on the team's production project.
# =========================================================

$testEnvFile = Join-Path $backend ".env.test.local"
$rlsScript = Join-Path $backend "scripts\test-rls.mjs"

$testEnv = Read-Env $testEnvFile

$required = @(
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "TEST_A_EMAIL",
    "TEST_A_PASSWORD",
    "TEST_B_EMAIL",
    "TEST_B_PASSWORD"
)

$missing = @(
    $required | Where-Object {
        !$testEnv.ContainsKey($_) -or
        [string]::IsNullOrWhiteSpace([string]$testEnv[$_]) -or
        [string]$testEnv[$_] -match 'YOUR_|PLACEHOLDER|CHANGE_ME'
    }
)

$devUrl = [string]$testEnv["SUPABASE_URL"]

if (!(Test-Path $rlsScript)) {
    Record "Student login and RLS" "SKIP" "RLS test script not found."
}
elseif ($missing.Count -gt 0) {
    Record "Student login and RLS" "SKIP" "Separate DEV project and two test accounts must be configured."
}
elseif ($devUrl.TrimEnd("/") -eq $expectedUrl) {
    Record "Student login and RLS" "SKIP" "Production database is blocked for safety."
}
elseif (
    $devUrl -notmatch '^https://[a-z0-9-]+\.supabase\.co/?$' -or
    [string]$testEnv["SUPABASE_PUBLISHABLE_KEY"] -notmatch '^sb_publishable_'
) {
    Record "Student login and RLS" "FAIL" "Invalid DEV Supabase URL or key format."
}
elseif ($testEnv["TEST_A_EMAIL"] -eq $testEnv["TEST_B_EMAIL"]) {
    Record "Student login and RLS" "FAIL" "Student A and B must be different accounts."
}
else {

    $previous = @{}

    foreach ($name in $required) {
        $previous[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
    }

    Push-Location $backend

    try {
        foreach ($name in $required) {
            [Environment]::SetEnvironmentVariable(
                $name,
                [string]$testEnv[$name],
                "Process"
            )
        }

        Write-Host ""
        Write-Host "Running real authentication and RLS tests..." -ForegroundColor Cyan

        & node .\scripts\test-rls.mjs

        if ($LASTEXITCODE -eq 0) {
            Record "Student login and RLS" "PASS" "Existing DEV security test passed."
        }
        else {
            Record "Student login and RLS" "FAIL" "Security test returned exit code $LASTEXITCODE."
        }
    }
    catch {
        Record "Student login and RLS" "FAIL" $_.Exception.Message
    }
    finally {
        foreach ($name in $required) {
            [Environment]::SetEnvironmentVariable(
                $name,
                $previous[$name],
                "Process"
            )
        }

        Pop-Location
    }
}

# =========================================================
# TEST 10 - Remaining security test coverage
# =========================================================

Record "Registration and logout testing" "SKIP" "Dedicated DEV behavior tests are still needed."

Record "Forbidden role-change testing" "SKIP" "Admin-role protection needs a dedicated DEV behavior test."

Record "Live React login integration" "SKIP" "Existing UI tests verify the demo dashboard, not real login."

# =========================================================
# FINAL TEST REPORT
# =========================================================

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host " FINAL SCP-25 TEST RESULTS" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

$results | Format-Table -Property Test, Result -AutoSize

$passed = @($results | Where-Object { $_.Result -eq "PASS" }).Count
$failed = @($results | Where-Object { $_.Result -eq "FAIL" }).Count
$skipped = @($results | Where-Object { $_.Result -eq "SKIP" }).Count

Write-Host ""
Write-Host "PASS: $passed" -ForegroundColor Green
Write-Host "FAIL: $failed" -ForegroundColor Red
Write-Host "SKIPPED: $skipped" -ForegroundColor Yellow
Write-Host ""

if ($failed -gt 0) {
    Write-Host "RESULT: Some tests FAILED." -ForegroundColor Red
    Write-Host "SCP-25 is NOT ready to mark Done in Jira."
    exit 1
}

if ($skipped -gt 0) {
    Write-Host "RESULT: Completed checks passed, but some tests were SKIPPED." -ForegroundColor Yellow
    Write-Host "SCP-25 is NOT fully verified yet."
    exit 2
}

Write-Host "RESULT: All available runner checks PASSED." -ForegroundColor Green
Write-Host "Review test coverage before marking SCP-25 Done."
exit 0
