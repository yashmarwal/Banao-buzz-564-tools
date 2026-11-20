Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zipPath = Join-Path $PSScriptRoot "..\banao-buzz-564-full-codebase.zip"
$rootDir = (Get-Item (Join-Path $PSScriptRoot "..")).FullName

if (Test-Path $zipPath) {
    Remove-Item -Force $zipPath
}

Write-Host "Creating zip archive: $zipPath"
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)

function Add-FolderToZip {
    param (
        [string]$currentDir
    )

    $items = Get-ChildItem -Path $currentDir -Force
    foreach ($item in $items) {
        $name = $item.Name
        if ($item.PSIsContainer) {
            # Skip heavy/temporary directories
            if ($name -eq "node_modules" -or $name -eq ".git" -or $name -eq ".next" -or $name -eq ".turbo" -or $name -eq "dist") {
                continue
            }
            Add-FolderToZip -currentDir $item.FullName
        } else {
            if ($name -eq "banao-buzz-564-full-codebase.zip" -or $name.EndsWith(".log")) {
                continue
            }
            $full = $item.FullName
            $rel = $full.Substring($rootDir.Length + 1).Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
    }
}

Add-FolderToZip -currentDir $rootDir

$zip.Dispose()
$zipSize = (Get-Item $zipPath).Length / 1MB
Write-Host "Successfully packaged banao-buzz-564-full-codebase.zip ($([Math]::Round($zipSize, 2)) MB)"
