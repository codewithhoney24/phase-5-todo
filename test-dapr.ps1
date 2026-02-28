# =============================================================================
# Dapr Phase 5 - Complete Test Script
# Finance Todo AI Chatbot
# =============================================================================

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Dapr Phase 5 - Test Suite" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Dapr base URL
$DAPR_PORT = 3500
$DAPR_BASE = "http://localhost:$DAPR_PORT"

# =============================================================================
# Test 1: Dapr Health Check
# =============================================================================
Write-Host "[Test 1] Dapr Health Check..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$DAPR_BASE/v1.0/healthz" -Method GET -UseBasicParsing
    Write-Host "✅ Dapr Health: $($response.StatusCode) - OK" -ForegroundColor Green
} catch {
    Write-Host "❌ Dapr Health: FAILED - $($_.Exception.Message)" -ForegroundColor Red
}

# =============================================================================
# Test 2: Dapr Metadata
# =============================================================================
Write-Host "`n[Test 2] Dapr Metadata..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$DAPR_BASE/v1.0/metadata" -Method GET -UseBasicParsing
    $metadata = $response.Content | ConvertFrom-Json
    Write-Host "✅ Dapr ID: $($metadata.id)" -ForegroundColor Green
    Write-Host "✅ Runtime Version: $($metadata.runtimeVersion)" -ForegroundColor Green
    Write-Host "✅ Actors Registered: $($metadata.actors.type -join ', ')" -ForegroundColor Green
    Write-Host "✅ Actor Runtime Status: $($metadata.actorRuntime.runtimeStatus)" -ForegroundColor Green
} catch {
    Write-Host "❌ Dapr Metadata: FAILED - $($_.Exception.Message)" -ForegroundColor Red
}

# =============================================================================
# Test 3: PubSub Publish
# =============================================================================
Write-Host "`n[Test 3] PubSub Publish..." -ForegroundColor Yellow
try {
    $body = @{
        msg = "hello from Dapr!"
        timestamp = (Get-Date).ToString("o")
    } | ConvertTo-Json

    $response = Invoke-WebRequest `
        -Uri "$DAPR_BASE/v1.0/publish/pubsub/test-topic" `
        -Method POST `
        -Body $body `
        -ContentType "application/json" `
        -UseBasicParsing

    Write-Host "✅ PubSub Publish: SUCCESS" -ForegroundColor Green
} catch {
    Write-Host "❌ PubSub Publish: FAILED - $($_.Exception.Message)" -ForegroundColor Red
}

# =============================================================================
# Test 4: ReminderActor - Set Reminder
# =============================================================================
Write-Host "`n[Test 4] ReminderActor - Set Reminder..." -ForegroundColor Yellow
try {
    $body = @{
        task_id = "test-1"
        message = "Test reminder message"
        due_time = (Get-Date).AddHours(1).ToString("o")
        reminder_time = (Get-Date).AddMinutes(30).ToString("o")
    } | ConvertTo-Json

    $response = Invoke-WebRequest `
        -Uri "$DAPR_BASE/v1.0/actors/ReminderActor/test-1/method/set_reminder" `
        -Method POST `
        -Body $body `
        -ContentType "application/json" `
        -UseBasicParsing

    $result = $response.Content | ConvertFrom-Json
    if ($result.success) {
        Write-Host "✅ Reminder Set: SUCCESS - Task ID: $($result.task_id)" -ForegroundColor Green
    } else {
        Write-Host "❌ Reminder Set: FAILED - $($result.error)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Reminder Set: FAILED - $($_.Exception.Message)" -ForegroundColor Red
}

# =============================================================================
# Test 5: ReminderActor - Get Reminder
# =============================================================================
Write-Host "`n[Test 5] ReminderActor - Get Reminder..." -ForegroundColor Yellow
try {
    $body = @{
        task_id = "test-1"
    } | ConvertTo-Json

    $response = Invoke-WebRequest `
        -Uri "$DAPR_BASE/v1.0/actors/ReminderActor/test-1/method/get_reminder" `
        -Method POST `
        -Body $body `
        -ContentType "application/json" `
        -UseBasicParsing

    $result = $response.Content | ConvertFrom-Json
    if ($result.success) {
        Write-Host "✅ Reminder Get: SUCCESS - Message: $($result.reminder.message)" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Reminder Get: Not Found (expected if not set)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Reminder Get: FAILED - $($_.Exception.Message)" -ForegroundColor Red
}

# =============================================================================
# Test 6: Backend Health via Dapr Invoke
# =============================================================================
Write-Host "`n[Test 6] Backend Health via Dapr Invoke..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest `
        -Uri "$DAPR_BASE/v1.0/invoke/backend/method/health" `
        -Method GET `
        -UseBasicParsing

    $result = $response.Content | ConvertFrom-Json
    Write-Host "✅ Backend Health: $($result.status)" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Backend Invoke: May need backend running with Dapr" -ForegroundColor Yellow
}

# =============================================================================
# Summary
# =============================================================================
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Test Complete!" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Access URLs:" -ForegroundColor Cyan
Write-Host "  Frontend:       http://localhost:3000" -ForegroundColor White
Write-Host "  Backend:        http://localhost:8001" -ForegroundColor White
Write-Host "  Backend Docs:   http://localhost:8001/docs" -ForegroundColor White
Write-Host "  Dapr Health:    http://localhost:3500/v1.0/healthz" -ForegroundColor White
Write-Host "  Dapr Metadata:  http://localhost:3500/v1.0/metadata" -ForegroundColor White
Write-Host "  Zipkin UI:      http://localhost:9411`n" -ForegroundColor White

Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
