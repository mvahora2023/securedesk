[CmdletBinding()]
param([switch]$LocalReadOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
function Get-DemoService { 'Running' }
function Get-DemoDisk { 45 }
function Get-DemoConnectivity { 'Online' }
function Get-DemoEvents { 3 }
function Get-SafeService {
    try { (Get-Service -Name Spooler -ErrorAction Stop).Status.ToString() }
    catch { 'Unknown' }
}
function Get-SafeDisk {
    try { [math]::Round((Get-PSDrive -Name ($env:SystemDrive.TrimEnd(':')) -ErrorAction Stop).Free / 1GB, 1) }
    catch { 'Unknown' }
}
function Get-SafeConnectivity {
    # Inspect adapter state only. No outbound probe or IP/MAC output.
    try { if (@(Get-NetAdapter -ErrorAction Stop | Where-Object Status -eq 'Up').Count) { 'Adapter up' } else { 'No active adapter' } }
    catch { 'Unknown' }
}
function Get-SafeEvents {
    # Count only; no messages, event properties, identifiers or names are emitted.
    try {
        $events = @(Get-WinEvent -FilterHashtable @{LogName='System'; Level=2; StartTime=(Get-Date).AddHours(-24)} -MaxEvents 100 -ErrorAction Stop)
        $events.Count
    } catch {
        if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') { 0 } else { 'Unknown' }
    }
}
if ($LocalReadOnly) {
    if ($env:OS -ne 'Windows_NT') { throw 'Local diagnostics require Windows.' }
    [pscustomobject]@{ Mode='LOCAL ONLY - do not publish'; Spooler=(Get-SafeService); FreeGB=(Get-SafeDisk); Connectivity=(Get-SafeConnectivity); SystemErrorsLast24hCapped100=(Get-SafeEvents) }
} else {
    [pscustomobject]@{ Mode='Fictional'; Spooler=(Get-DemoService); FreeGB=(Get-DemoDisk); Connectivity=(Get-DemoConnectivity); SystemErrorsLast24hCapped100=(Get-DemoEvents) }
}
