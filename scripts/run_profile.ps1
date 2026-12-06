param(
    [int]$Users = 10,
    [int]$Duration = 300,
    [int]$Ramp = 30,
    [int]$ThinkMin = 0,
    [int]$ThinkRange = 0,
    [int]$TpmPerUser = 12,
    [int]$Uc01Users = 0,
    [int]$Uc02Users = 0,
    [int]$Uc03Users = 0,
    [int]$Uc01Tpm = 0,
    [int]$Uc02Tpm = 0,
    [int]$Uc03Tpm = 0,
    [string]$RunId = (Get-Date -Format 'yyyyMMdd-HHmmss'),
    [string]$InfluxUrl = 'http://localhost:8086/write?db=jmeter',
    [switch]$MonitorGenerator
)

$ErrorActionPreference = 'Stop'
if ($Users -lt 3) { throw 'Users must be at least 3 to represent the 50/35/15 profile' }

$Root = Split-Path -Parent $PSScriptRoot
$Runner = Join-Path $PSScriptRoot 'run_scenario.ps1'
$customCounts = ($Uc01Users -gt 0) -or ($Uc02Users -gt 0) -or ($Uc03Users -gt 0)
if ($customCounts) {
    if ($Uc01Users -lt 1 -or $Uc02Users -lt 1 -or $Uc03Users -lt 1) {
        throw 'Set positive Uc01Users, Uc02Users and Uc03Users together'
    }
    $Count01 = $Uc01Users
    $Count02 = $Uc02Users
    $Count03 = $Uc03Users
    $Users = $Count01 + $Count02 + $Count03
} else {
    $Count01 = [int][math]::Round($Users * 0.50, [MidpointRounding]::AwayFromZero)
    $Count02 = [int][math]::Round($Users * 0.35, [MidpointRounding]::AwayFromZero)
    $Count03 = $Users - $Count01 - $Count02
}
if ($Count03 -lt 1) { throw 'Calculated UC03 user count is zero' }

$Tpm01 = if ($Uc01Tpm -gt 0) { $Uc01Tpm } else { $TpmPerUser }
$Tpm02 = if ($Uc02Tpm -gt 0) { $Uc02Tpm } else { $TpmPerUser }
$Tpm03 = if ($Uc03Tpm -gt 0) { $Uc03Tpm } else { $TpmPerUser }

Write-Host ('Mixed profile {0}: UC01={1}/{2}tpm UC02={3}/{4}tpm UC03={5}/{6}tpm, total VU={7}' -f $RunId, $Count01, $Tpm01, $Count02, $Tpm02, $Count03, $Tpm03, $Users)

$generatorJob = $null
if ($MonitorGenerator) {
    $generatorPath = Join-Path $Root ('results\' + $RunId + '\generator.csv')
    $generatorScript = Join-Path $PSScriptRoot 'record_generator.ps1'
    $generatorJob = Start-Job -ScriptBlock {
        param($Script, $OutputPath, $Duration)
        & $Script -OutputPath $OutputPath -Duration $Duration -IntervalSec 5
    } -ArgumentList $generatorScript, $generatorPath, ($Duration + 90)
    Write-Host ('Generator monitor: {0}' -f $generatorPath)
}

$job1 = Start-Job -ScriptBlock {
    param($Runner, $Users, $Duration, $Ramp, $ThinkMin, $ThinkRange, $TpmPerUser, $RunId, $InfluxUrl)
    & $Runner -Scenario UC01 -Users $Users -Duration $Duration -Ramp $Ramp -ThinkMin $ThinkMin -ThinkRange $ThinkRange -TpmPerUser $TpmPerUser -RunId $RunId -InfluxUrl $InfluxUrl
    if (-not $?) { throw 'UC01 failed' }
} -ArgumentList $Runner, $Count01, $Duration, $Ramp, $ThinkMin, $ThinkRange, $Tpm01, $RunId, $InfluxUrl

$job2 = Start-Job -ScriptBlock {
    param($Runner, $Users, $Duration, $Ramp, $ThinkMin, $ThinkRange, $TpmPerUser, $RunId, $InfluxUrl)
    & $Runner -Scenario UC02 -Users $Users -Duration $Duration -Ramp $Ramp -ThinkMin $ThinkMin -ThinkRange $ThinkRange -TpmPerUser $TpmPerUser -RunId $RunId -InfluxUrl $InfluxUrl
    if (-not $?) { throw 'UC02 failed' }
} -ArgumentList $Runner, $Count02, $Duration, $Ramp, $ThinkMin, $ThinkRange, $Tpm02, $RunId, $InfluxUrl

$job3 = Start-Job -ScriptBlock {
    param($Runner, $Users, $Duration, $Ramp, $ThinkMin, $ThinkRange, $TpmPerUser, $RunId, $InfluxUrl)
    & $Runner -Scenario UC03 -Users $Users -Duration $Duration -Ramp $Ramp -ThinkMin $ThinkMin -ThinkRange $ThinkRange -TpmPerUser $TpmPerUser -RunId $RunId -InfluxUrl $InfluxUrl
    if (-not $?) { throw 'UC03 failed' }
} -ArgumentList $Runner, $Count03, $Duration, $Ramp, $ThinkMin, $ThinkRange, $Tpm03, $RunId, $InfluxUrl

$jobs = @($job1, $job2, $job3)

$failed = $false
foreach ($job in $jobs) {
    Wait-Job $job | Out-Null
    Receive-Job $job
    if ($job.State -ne 'Completed') { $failed = $true }
    Remove-Job $job
}
if ($generatorJob) {
    Stop-Job $generatorJob -ErrorAction SilentlyContinue
    Receive-Job $generatorJob -ErrorAction SilentlyContinue
    Remove-Job $generatorJob -Force -ErrorAction SilentlyContinue
}
if ($failed) { throw 'One or more profile scenarios failed' }
Write-Host "Profile results: $(Join-Path $Root ('results\' + $RunId))"
