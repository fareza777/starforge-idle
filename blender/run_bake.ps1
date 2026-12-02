param([switch]$ShipsOnly)
$blenderCandidates = @(
    "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 5.1\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 5.0\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 4.5\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 4.4\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 4.3\blender.exe",
    "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe"
)
$blender = $blenderCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $blender) {
    $found = Get-ChildItem "C:\Program Files\Blender Foundation" -Recurse -Filter "blender.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) { $blender = $found.FullName }
}
if (-not $blender) {
    Write-Error "Blender executable not found!"
    exit 1
}
Write-Host "Using Blender: $blender"
# -ShipsOnly: hulls + modules only (texture-baked GLBs and their sprites)
$script = if ($ShipsOnly) { "$PSScriptRoot\scripts\export_ships_glb.py" } else { "$PSScriptRoot\scripts\bake_all.py" }
& $blender --background --python $script
exit $LASTEXITCODE
