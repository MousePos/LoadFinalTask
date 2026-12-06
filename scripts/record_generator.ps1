param(
    [Parameter(Mandatory = $true)]
    [string]$OutputPath,
    [int]$Duration = 600,
    [int]$IntervalSec = 5
)

$ErrorActionPreference = 'Stop'
$directory = Split-Path -Parent $OutputPath
if ($directory) { New-Item -ItemType Directory -Force -Path $directory | Out-Null }

$logicalProcessors = [int](Get-CimInstance Win32_ComputerSystem).NumberOfLogicalProcessors
$writer = [System.IO.StreamWriter]::new($OutputPath, $false, [System.Text.Encoding]::UTF8)
$writer.WriteLine('timestamp,total_cpu_pct,java_cpu_pct,java_mem_mb,java_processes')
$end = (Get-Date).AddSeconds($Duration)
$previous = Get-Date
$previousJavaCpu = [double](($java = @(Get-Process java -ErrorAction SilentlyContinue) | Measure-Object CPU -Sum).Sum)
try {
    while ((Get-Date) -lt $end) {
        $now = Get-Date
        $total = [double]((Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average)
        $java = @(Get-Process java -ErrorAction SilentlyContinue)
        $javaCpuTotal = [double](($java | Measure-Object CPU -Sum).Sum)
        $elapsed = [math]::Max(($now - $previous).TotalSeconds, 0.001)
        $javaPct = (($javaCpuTotal - $previousJavaCpu) / $elapsed / $logicalProcessors) * 100.0
        if ($javaPct -lt 0) { $javaPct = 0 }
        if ($javaPct -gt 100) { $javaPct = 100 }
        $javaMem = [math]::Round((($java | Measure-Object WorkingSet64 -Sum).Sum / 1MB), 2)
        $timestamp = $now.ToUniversalTime().ToString('o')
        $line = [string]::Format(
            [System.Globalization.CultureInfo]::InvariantCulture,
            '{0},{1:F2},{2:F2},{3:F2},{4}',
            $timestamp, $total, $javaPct, $javaMem, $java.Count
        )
        $writer.WriteLine($line)
        $writer.Flush()
        $previous = $now
        $previousJavaCpu = $javaCpuTotal
        Start-Sleep -Seconds $IntervalSec
    }
}
finally {
    $writer.Close()
}
