param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('UC01', 'UC02', 'UC03')]
    [string]$Scenario,

    [int]$Users = 1,
    [int]$Duration = 60,
    [int]$Ramp = 1,
    [int]$ThinkMin = 0,
    [int]$ThinkRange = 0,
    [int]$TpmPerUser = 12,
    [string]$RunId = (Get-Date -Format 'yyyyMMdd-HHmmss'),
    [string]$InfluxUrl = 'http://localhost:8086/write?db=jmeter',
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Jmeter = if ($env:JMETER_BIN) { $env:JMETER_BIN } else { 'C:\apache-jmeter-5.6.3\bin\jmeter.bat' }
if (-not (Test-Path $Jmeter)) { throw "JMeter not found: $Jmeter" }

$ScenarioFiles = @{
    UC01 = 'UC01_view_catalog.jmx'
    UC02 = 'UC02_view_product.jmx'
    UC03 = 'UC03_add_to_cart.jmx'
}
$ScenarioFile = Join-Path $Root ('jmeter\' + $ScenarioFiles[$Scenario])
$RunRoot = Join-Path $Root ('results\' + $RunId)
$OutDir = Join-Path $RunRoot $Scenario
if (Test-Path $OutDir) {
    if ($Force) { Remove-Item -Recurse -Force $OutDir } else { throw "Result directory already exists: $OutDir" }
}
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$DataDir = (Join-Path $Root 'jmeter\data').Replace('\', '/')
$Jtl = Join-Path $OutDir ($Scenario + '.jtl')
$Log = Join-Path $OutDir ($Scenario + '.log')
$Html = Join-Path $OutDir 'html'
$ReportTemp = Join-Path $OutDir 'report-temp'
New-Item -ItemType Directory -Force -Path $ReportTemp | Out-Null

if (-not $env:JVM_ARGS) { $env:JVM_ARGS = '-Xms256m -Xmx768m' }

$Arguments = @(
    '-n',
    '-t', $ScenarioFile,
    '-l', $Jtl,
    '-j', $Log,
    '-e', '-o', $Html,
    "-Jusers=$Users",
    "-Jramp=$Ramp",
    "-Jduration=$Duration",
    "-JthinkMin=$ThinkMin",
    "-JthinkRange=$ThinkRange",
    "-JtpmPerUser=$TpmPerUser",
    "-JdataDir=$DataDir",
    "-JrunId=$RunId",
    "-JinfluxUrl=$InfluxUrl",
    "-Jjmeter.reportgenerator.temp_dir=$ReportTemp"
)

Write-Host ('Starting {0}: users={1} duration={2}s runId={3}' -f $Scenario, $Users, $Duration, $RunId)
& $Jmeter @Arguments
if ($LASTEXITCODE -ne 0) { throw "$Scenario failed with exit code $LASTEXITCODE" }
Write-Host "Result: $OutDir"
