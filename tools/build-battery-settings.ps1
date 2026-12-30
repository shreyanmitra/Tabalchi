param([Parameter(Mandatory=$true)][string]$PresetDirectory)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$sets = [ordered]@{}
foreach ($side in 'hi', 'lo') {
    [xml]$kit = Get-Content -Raw -LiteralPath (Join-Path $PresetDirectory "tabla comp mus $side.kit")
    $sets[$side] = @($kit.BatteryPatch.SampleSlot | Where-Object Sample | ForEach-Object {
        [ordered]@{
            note = [int]$_.rootKey
            file = [string]$_.Sample.file
            pan = [double]$_.pan
            group = [int]$_.muteGroup
            status = [int]$_.status
            attack = [int]$_.vattack
            hold = [int]$_.vhold
            decay = [int]$_.vdecay
            sustain = [int]$_.vsustain
            release = [int]$_.vrelease
        }
    })
}
$json = ConvertTo-Json -InputObject $sets -Depth 5
Set-Content -LiteralPath (Join-Path $root 'web/js/battery-settings.js') -Encoding utf8 "// Generated from Pete Lockett's local presets by tools/build-battery-settings.ps1.`nconst BATTERY_PRESETS = $json;"
