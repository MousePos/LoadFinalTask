param(
    [int]$Hours = 2
)

$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ExecutionState {
    [DllImport("kernel32.dll")]
    public static extern uint SetThreadExecutionState(uint esFlags);
    public const uint ES_CONTINUOUS = 0x80000000;
    public const uint ES_SYSTEM_REQUIRED = 0x00000001;
}
'@

$flags = [ExecutionState]::ES_CONTINUOUS -bor [ExecutionState]::ES_SYSTEM_REQUIRED
[void][ExecutionState]::SetThreadExecutionState($flags)
try {
    $end = (Get-Date).AddHours($Hours)
    while ((Get-Date) -lt $end) {
        Start-Sleep -Seconds 60
    }
}
finally {
    [void][ExecutionState]::SetThreadExecutionState([ExecutionState]::ES_CONTINUOUS)
}
