Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$node = Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1
& $node.Source (Join-Path $PSScriptRoot "validate-skill.mjs")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
