param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$RunDirectory
)

$ErrorActionPreference = 'Stop'
$BackendDirectory = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$RunDirectory = [System.IO.Path]::GetFullPath($RunDirectory)

function Convert-ToWslPath([string]$Path) {
    $WslInput = $Path.Replace('\', '/')
    $converted = & wsl.exe wslpath -a $WslInput
    if ($LASTEXITCODE -ne 0 -or -not $converted) {
        throw "Could not convert path for WSL: $Path"
    }
    return ($converted | Select-Object -First 1).Trim()
}

$WslBackend = Convert-ToWslPath $BackendDirectory
$WslRunDirectory = Convert-ToWslPath $RunDirectory
$WslBenchmark = "$WslBackend/commands/benchmark_ubn.sh"

& wsl.exe bash $WslBenchmark $WslRunDirectory
if ($LASTEXITCODE -ne 0) {
    throw "Linux perf benchmark failed in WSL with exit code $LASTEXITCODE."
}
