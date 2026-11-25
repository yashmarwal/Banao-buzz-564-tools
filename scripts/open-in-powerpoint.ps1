# Opens .pptx files in the real Microsoft PowerPoint (Windows, PowerPoint installed) and reports whether each opens cleanly.
# python-pptx and LibreOffice are more forgiving than PowerPoint, so this is the check that matters for PDF to PowerPoint.
# Usage: powershell -File scripts/open-in-powerpoint.ps1 -Files a.pptx,b.pptx   (never quits PowerPoint; only closes what it opened)
param([string[]]$Files)
$ErrorActionPreference = 'Stop'
# Uses (or starts) PowerPoint, opens each file read-only without a window, reports, and closes only that file.
# It never quits the application, so anything the user already has open is left alone.
$app = New-Object -ComObject PowerPoint.Application
foreach ($f in $Files) {
  $name = Split-Path $f -Leaf
  try {
    $p = $app.Presentations.Open($f, -1, 0, 0)
    $info = @()
    foreach ($s in $p.Slides) {
      $kinds = @(); foreach ($sh in $s.Shapes) { $kinds += $sh.Type }
      $info += ("slide{0}:[{1}]" -f $s.SlideIndex, ($kinds -join ','))
    }
    "OPENED  $name  slides=$($p.Slides.Count)  size=$($p.PageSetup.SlideWidth)x$($p.PageSetup.SlideHeight)  $($info -join ' ')"
    $p.Close()
  } catch {
    "FAILED  $name  : $($_.Exception.Message)"
  }
}
