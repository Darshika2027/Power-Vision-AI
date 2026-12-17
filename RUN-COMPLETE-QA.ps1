$ErrorActionPreference = "Continue"

$Root = "C:\Users\gowry\Desktop\PowerAI"
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"
$ReportDir = Join-Path $Root "qa-reports"

$Time = Get-Date -Format "yyyyMMdd-HHmmss"
$Report = Join-Path $ReportDir "COMPLETE-QA-$Time.txt"

New-Item -ItemType Directory -Path $ReportDir -Force | Out-Null
Start-Transcript -Path $Report -Force | Out-Null

$Results = @()

function Result($Name, $Status, $Details) {
    $script:Results += [PSCustomObject]@{
        Test = $Name
        Status = $Status
        Details = $Details
    }

    $Color = switch ($Status) {
        "PASS" { "Green" }
        "FAIL" { "Red" }
        "WARN" { "Yellow" }
        "SKIP" { "DarkYellow" }
        default { "White" }
    }

    Write-Host "[$Status] $Name : $Details" -ForegroundColor $Color
}

function Check-Endpoint($Url, $Headers = @{}) {
    try {
        $Response = Invoke-WebRequest `
            -Uri $Url `
            -Method GET `
            -Headers $Headers `
            -TimeoutSec 10 `
            -UseBasicParsing `
            -ErrorAction Stop

        return [int]$Response.StatusCode
    }
    catch {
        if ($_.Exception.Response) {
            return [int]$_.Exception.Response.StatusCode
        }
        return 0
    }
}

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host " POWER VISION AI - COMPLETE QA EXECUTION" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Project: $Root"
Write-Host "Report : $Report"

# 1. PROJECT STRUCTURE
Write-Host "`n[1/9] PROJECT STRUCTURE" -ForegroundColor Cyan

if ((Test-Path $Backend) -and (Test-Path $Frontend)) {
    Result "Project folders" "PASS" "Backend and frontend found"
}
else {
    Result "Project folders" "FAIL" "Required folders missing"
}

# 2. BACKEND MAVEN TESTS
Write-Host "`n[2/9] BACKEND MAVEN TESTS" -ForegroundColor Cyan

Push-Location $Backend

if (Test-Path ".\mvnw.cmd") {
    & .\mvnw.cmd test
    if ($LASTEXITCODE -eq 0) {
        Result "Maven tests" "PASS" "Maven test lifecycle successful"
    }
    else {
        Result "Maven tests" "FAIL" "Exit code: $LASTEXITCODE"
    }
}
else {
    Result "Maven tests" "FAIL" "mvnw.cmd not found"
}

Pop-Location

# 3. SOURCE INSPECTION
Write-Host "`n[3/9] BACKEND SOURCE INSPECTION" -ForegroundColor Cyan

$Files = @(
    "src\main\java\PowerVisionAI\backend\config\SecurityConfig.java",
    "src\main\java\PowerVisionAI\backend\security\JwtAuthenticationFilter.java",
    "src\main\java\PowerVisionAI\backend\product\controller\ProductController.java",
    "src\main\java\PowerVisionAI\backend\supplier\controller\SupplierController.java",
    "src\main\java\PowerVisionAI\backend\controller\AuthController.java"
)

$Missing = @()
foreach ($File in $Files) {
    if (-not (Test-Path (Join-Path $Backend $File))) {
        $Missing += $File
    }
}

if ($Missing.Count -eq 0) {
    Result "Backend source files" "PASS" "All required files found"
}
else {
    Result "Backend source files" "FAIL" ($Missing -join ", ")
}

# 4. BACKEND API TESTS
Write-Host "`n[4/9] BACKEND API TESTS" -ForegroundColor Cyan

$Port = Test-NetConnection localhost -Port 8080 -WarningAction SilentlyContinue

if ($Port.TcpTestSucceeded) {
    Result "Backend port 8080" "PASS" "Backend is listening"

    $ProductStatus = Check-Endpoint "http://localhost:8080/api/products"
    $SupplierStatus = Check-Endpoint "http://localhost:8080/api/suppliers"

    if ($ProductStatus -eq 200) {
        Result "Products GET" "PASS" "HTTP 200"
    }
    elseif ($ProductStatus -eq 401 -or $ProductStatus -eq 403) {
        Result "Products GET" "WARN" "Server reachable; authentication required (HTTP $ProductStatus)"
    }
    else {
        Result "Products GET" "FAIL" "HTTP $ProductStatus"
    }

    if ($SupplierStatus -eq 200) {
        Result "Suppliers GET" "PASS" "HTTP 200"
    }
    elseif ($SupplierStatus -eq 401 -or $SupplierStatus -eq 403) {
        Result "Suppliers GET" "WARN" "Server reachable; authentication required (HTTP $SupplierStatus)"
    }
    else {
        Result "Suppliers GET" "FAIL" "HTTP $SupplierStatus"
    }

    # Login credentials are read only from environment variables.
    $Username = $env:PVE_QA_USERNAME
    $Password = $env:PVE_QA_PASSWORD

    if ($Username -and $Password) {
        try {
            $LoginBody = @{
                username = $Username
                password = $Password
            } | ConvertTo-Json

            $Login = Invoke-RestMethod `
                -Uri "http://localhost:8080/api/auth/login" `
                -Method POST `
                -ContentType "application/json" `
                -Body $LoginBody `
                -TimeoutSec 15

            $Token = $Login.accessToken

            if ($Token) {
                Result "Login" "PASS" "JWT received"

                $Headers = @{
                    Authorization = "Bearer $Token"
                }

                $MeStatus = Check-Endpoint "http://localhost:8080/api/auth/me" $Headers
                $ProductAuthStatus = Check-Endpoint "http://localhost:8080/api/products" $Headers
                $SupplierAuthStatus = Check-Endpoint "http://localhost:8080/api/suppliers" $Headers

                if ($MeStatus -eq 200) {
                    Result "JWT /auth/me" "PASS" "HTTP 200"
                }
                else {
                    Result "JWT /auth/me" "FAIL" "HTTP $MeStatus"
                }

                if ($ProductAuthStatus -eq 200) {
                    Result "Authenticated products" "PASS" "HTTP 200"
                }
                else {
                    Result "Authenticated products" "FAIL" "HTTP $ProductAuthStatus"
                }

                if ($SupplierAuthStatus -eq 200) {
                    Result "Authenticated suppliers" "PASS" "HTTP 200"
                }
                else {
                    Result "Authenticated suppliers" "FAIL" "HTTP $SupplierAuthStatus"
                }

                # Empty payload validation only; no valid records created.
                foreach ($Endpoint in @("products", "suppliers")) {
                    try {
                        Invoke-WebRequest `
                            -Uri "http://localhost:8080/api/$Endpoint" `
                            -Method POST `
                            -Headers $Headers `
                            -ContentType "application/json" `
                            -Body "{}" `
                            -UseBasicParsing `
                            -TimeoutSec 10 | Out-Null

                        $ValidationStatus = 200
                    }
                    catch {
                        if ($_.Exception.Response) {
                            $ValidationStatus = [int]$_.Exception.Response.StatusCode
                        }
                        else {
                            $ValidationStatus = 0
                        }
                    }

                    if ($ValidationStatus -eq 400) {
                        Result "$Endpoint empty-body validation" "PASS" "HTTP 400"
                    }
                    else {
                        Result "$Endpoint empty-body validation" "WARN" "HTTP $ValidationStatus; expected 400"
                    }
                }
            }
            else {
                Result "Login" "FAIL" "No accessToken in response"
            }
        }
        catch {
            Result "Login" "FAIL" "Login request failed; check credentials and server logs"
        }
    }
    else {
        Result "Login and JWT tests" "SKIP" "QA credentials not configured in environment"
    }
}
else {
    Result "Backend port 8080" "FAIL" "Backend is not running"
    Result "Backend API tests" "SKIP" "Start backend first"
}

# 5. POSTGRESQL
Write-Host "`n[5/9] POSTGRESQL CHECK" -ForegroundColor Cyan

$PgService = Get-Service -Name "postgresql-x64-18" -ErrorAction SilentlyContinue

if ($PgService -and $PgService.Status -eq "Running") {
    Result "PostgreSQL service" "PASS" "PostgreSQL 18 running"
}
elseif ($PgService) {
    Result "PostgreSQL service" "WARN" "Status: $($PgService.Status)"
}
else {
    Result "PostgreSQL service" "WARN" "Service not found"
}

$Psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"

if (Test-Path $Psql) {
    Result "PostgreSQL CLI" "PASS" "psql.exe found"
}
else {
    Result "PostgreSQL CLI" "WARN" "psql.exe not found"
}

# 6. ANGULAR BUILD
Write-Host "`n[6/9] ANGULAR PRODUCTION BUILD" -ForegroundColor Cyan

Push-Location $Frontend

if (Test-Path ".\package.json") {
    if (Test-Path ".\node_modules") {
        npm run build

        if ($LASTEXITCODE -eq 0) {
            Result "Angular build" "PASS" "Production build successful"
        }
        else {
            Result "Angular build" "FAIL" "Build exit code: $LASTEXITCODE"
        }
    }
    else {
        Result "Angular build" "SKIP" "node_modules missing"
    }
}
else {
    Result "Angular build" "FAIL" "package.json not found"
}

Pop-Location

# 7. FRONTEND SERVER
Write-Host "`n[7/9] FRONTEND SERVER CHECK" -ForegroundColor Cyan

$FrontendPort = Test-NetConnection localhost -Port 4200 -WarningAction SilentlyContinue

if ($FrontendPort.TcpTestSucceeded) {
    Result "Frontend port 4200" "PASS" "Frontend is listening"
}
else {
    Result "Frontend port 4200" "WARN" "Frontend is not running"
}

# 8. E2E CONFIGURATION
Write-Host "`n[8/9] E2E TEST CONFIGURATION" -ForegroundColor Cyan

$PackagePath = Join-Path $Frontend "package.json"

if (Test-Path $PackagePath) {
    try {
        $Package = Get-Content $PackagePath -Raw | ConvertFrom-Json

        if ($Package.scripts.'test:e2e') {
            Result "E2E configuration" "PASS" "test:e2e script exists; not executed by this check"
        }
        else {
            Result "E2E configuration" "WARN" "No test:e2e script configured"
        }
    }
    catch {
        Result "E2E configuration" "WARN" "Could not inspect package.json"
    }
}

$AutomationFiles = Get-ChildItem $Root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
        $_.FullName -notmatch '\\node_modules\\|\\\.git\\|\\dist\\' -and
        $_.Name -match 'selenium|test'
    }

if ($AutomationFiles.Count -gt 0) {
    Result "Automation files" "PASS" "$($AutomationFiles.Count) matching files found; execution not confirmed"
}
else {
    Result "Automation files" "WARN" "No matching files found"
}

# 9. GIT STATUS
Write-Host "`n[9/9] GIT SAFETY CHECK" -ForegroundColor Cyan

Push-Location $Root

$GitStatus = git rev-parse --is-inside-work-tree 2>$null

if ($LASTEXITCODE -eq 0) {
    Result "Git repository" "PASS" "Repository detected"
    Write-Host "`n===== GIT STATUS =====" -ForegroundColor Cyan
    git status --short
}
else {
    Result "Git repository" "WARN" "Git repository not detected"
}

Pop-Location

# FINAL SUMMARY
Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host " FINAL QA SUMMARY" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$Results | Format-Table -AutoSize -Wrap

$Pass = @($Results | Where-Object Status -eq "PASS").Count
$Fail = @($Results | Where-Object Status -eq "FAIL").Count
$Warn = @($Results | Where-Object Status -eq "WARN").Count
$Skip = @($Results | Where-Object Status -eq "SKIP").Count

Write-Host "PASS : $Pass" -ForegroundColor Green
Write-Host "FAIL : $Fail" -ForegroundColor Red
Write-Host "WARN : $Warn" -ForegroundColor Yellow
Write-Host "SKIP : $Skip" -ForegroundColor DarkYellow

Write-Host "`nReport: $Report" -ForegroundColor Cyan

Stop-Transcript | Out-Null

Write-Host "`nQA EXECUTION COMPLETED." -ForegroundColor Green
