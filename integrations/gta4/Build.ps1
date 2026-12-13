param([string]$GameDirectory=(Join-Path ${env:ProgramFiles(x86)} 'Steam\steamapps\common\Grand Theft Auto IV\GTAIV'))
$ErrorActionPreference='Stop'
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
$reference=Join-Path $GameDirectory 'ScriptHookDotNet.asi'
if(-not(Test-Path -LiteralPath $reference)){throw 'Le ScriptHookDotNet existant est requis pour compiler.'}
New-Item -ItemType Directory -Path (Join-Path $PSScriptRoot 'build') -Force | Out-Null
& $compiler /nologo /target:library /platform:x86 "/reference:$reference" /reference:System.Web.Extensions.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/out:$(Join-Path $PSScriptRoot 'build\GtaLiveChaos.net.dll')" (Join-Path $PSScriptRoot 'src\GtaLiveChaos.cs')
if($LASTEXITCODE -ne 0){throw 'Compilation echouee.'}
