[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'fixtures'
function Write-Fixture([string]$Name, [string]$Content) {
    [IO.Directory]::CreateDirectory($out) | Out-Null
    $normalized = $Content.TrimEnd([char[]]"`r`n").Replace("`r`n", "`n") + "`n"
    [IO.File]::WriteAllText((Join-Path $out $Name), $normalized, [Text.UTF8Encoding]::new($false))
}
Write-Fixture 'tickets.tsv' @'
id	client	device	subject	impact	urgency	category	status
SD-101	Aster Works	WS-01	Shared drive unavailable	3	3	Connectivity	Open
SD-102	Aster Works	WS-02	Print spooler stopped	1	2	Service	Open
SD-103	Boreal Studio	WS-03	Low disk blocks update	2	2	Storage	Investigating
SD-104	Boreal Studio	WS-04	Suspicious sign-in reported	1	3	Security	Open
SD-105	Cedar Lab	WS-05	Request document viewer	1	1	Deployment	Open
SD-106	Cedar Lab	WS-06	Viewer deployment failed	1	2	Deployment	Investigating
SD-107	Aster Works	WS-02	Application question	1	1	Help	Resolved
'@
Write-Fixture 'devices.tsv' @'
id	client	online	freeGB	service	errors
WS-01	Aster Works	No	45	Running	3
WS-02	Aster Works	Yes	72	Stopped	2
WS-03	Boreal Studio	Yes	8	Running	1
WS-04	Boreal Studio	Yes	89	Running	0
WS-05	Cedar Lab	Yes	120	Running	0
WS-06	Cedar Lab	Yes	12	Running	4
'@

function Invoke-DemoDeployment {
    param([string]$Id,[string]$Device,[int]$FreeGB,[switch]$Preview)
    $mode = 'Simulate'
    if ($Preview) { $mode='Preview'; $status='Preview'; $detail='Would check prerequisites; no install' }
    elseif ($FreeGB -lt 20) { $status='Failure'; $detail='Synthetic disk prerequisite failed; no install' }
    else { $status='Success'; $detail='Synthetic prerequisite checks passed; no install' }
    @($Id,$Device,'Demo Viewer',$mode,$status,$detail) -join "`t"
}
$rows = @("id`tdevice`tapplication`tmode`tstatus`tdetail"
    (Invoke-DemoDeployment -Id DEP-01 -Device WS-05 -FreeGB 120 -Preview)
    (Invoke-DemoDeployment -Id DEP-02 -Device WS-05 -FreeGB 120)
    (Invoke-DemoDeployment -Id DEP-03 -Device WS-06 -FreeGB 12))
Write-Fixture 'deployments.tsv' ($rows -join "`n")
Write-Host 'Generated deterministic fictional TSV fixtures.'
