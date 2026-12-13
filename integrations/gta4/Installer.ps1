param([string]$GameDirectory=(Join-Path ${env:ProgramFiles(x86)} 'Steam\steamapps\common\Grand Theft Auto IV\GTAIV'))
$ErrorActionPreference='Stop'
if(Get-Process GTAIV -ErrorAction SilentlyContinue){throw 'Ferme GTA IV avant installation.'}
if(-not(Test-Path -LiteralPath (Join-Path $GameDirectory 'ScriptHookDotNet.asi'))){throw 'ScriptHookDotNet existant introuvable. Aucun chargeur ne sera remplacé.'}
$scripts=Join-Path $GameDirectory 'scripts'
$navigation=Get-ChildItem -LiteralPath $scripts -Filter 'DiscreetRouteIV*' -File | Get-FileHash
$native=Join-Path $GameDirectory 'DiscreetRouteIV.Native.dll'
if(Test-Path -LiteralPath $native){$navigation+=Get-FileHash -LiteralPath $native}
$target=Join-Path $scripts 'GtaLiveChaos.net.dll'
if(Test-Path -LiteralPath $target){$backup=Join-Path $PSScriptRoot ('backups\'+(Get-Date -Format 'yyyyMMdd-HHmmss'));New-Item -ItemType Directory -Path $backup -Force | Out-Null;Copy-Item -LiteralPath $target -Destination $backup}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'build\GtaLiveChaos.net.dll') -Destination $target
$footTarget=Join-Path $GameDirectory 'GtaLiveFootRoute.Native.dll'
if(Test-Path -LiteralPath $footTarget){$backup=Join-Path $PSScriptRoot ('backups\'+(Get-Date -Format 'yyyyMMdd-HHmmss'));New-Item -ItemType Directory -Path $backup -Force | Out-Null;Copy-Item -LiteralPath $footTarget -Destination $backup}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'build\GtaLiveFootRoute.Native.dll') -Destination $footTarget
foreach($file in $navigation){if((Get-FileHash -LiteralPath $file.Path).Hash -ne $file.Hash){throw ('Empreinte GPS modifiée : '+$file.Path)}}
Write-Host 'Mod GTA Live installé. Navigation inchangée. Téléphone ouvert + L; secours F10.'
