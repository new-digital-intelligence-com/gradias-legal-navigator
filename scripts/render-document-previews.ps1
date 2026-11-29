param([string]$RepoRoot = (Split-Path $PSScriptRoot -Parent))
$ErrorActionPreference = 'Stop'
$previewRoot = Join-Path $RepoRoot 'public/previews'
$tempRoot = Join-Path $RepoRoot '.preview-work'
New-Item -ItemType Directory -Force -Path $previewRoot,$tempRoot | Out-Null
$content = Get-Content -LiteralPath (Join-Path $RepoRoot 'data/content.json') -Raw | ConvertFrom-Json
$archive = Get-Content -LiteralPath (Join-Path $RepoRoot 'data/competitors.json') -Raw | ConvertFrom-Json
$entries = @{}
function Add-Preview([string]$url) {
 if (-not $url.StartsWith('/')) { return }
 $parts = $url.Split('#')
 $page = 1
 if ($parts.Length -gt 1 -and $parts[1] -match '^page=(\d+)$') { $page = [int]$Matches[1] }
 $suffix = if ($parts.Length -gt 1) { "-p$page" } else { '' }
 $entries[$url] = @{source=$parts[0];page=$page;target=$parts[0]+$suffix+'.jpg'}
}
foreach ($file in $content.documents) { Add-Preview $file.url }
$competitors = if ($archive.competitors) { $archive.competitors } else { $archive }
foreach ($competitor in $competitors) {
 Add-Preview $competitor.bundle.url
 foreach ($file in $competitor.files) { Add-Preview $file.url }
 foreach ($source in $competitor.sources) {
  if ($source.original) { Add-Preview $source.original.url }
  elseif ($source.converted) { Add-Preview $source.converted.url }
  elseif ($source.startPage) { Add-Preview ($competitor.bundle.url+'#page='+$source.startPage) }
 }
}
$word = $null
$powerpoint = $null
$completed = 0
$failed = @()
try {
 foreach ($entry in $entries.Values) {
  $source = Join-Path (Join-Path $RepoRoot 'public') $entry.source.TrimStart('/')
  $target = Join-Path $previewRoot $entry.target.TrimStart('/')
  if (Test-Path -LiteralPath $target) { $completed++; continue }
  New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
  $extension = [IO.Path]::GetExtension($source).ToLowerInvariant()
  $pdf = $source
  try {
   if ($extension -eq '.docx') {
    $pdf = Join-Path $tempRoot ([IO.Path]::GetFileName($source)+'.pdf')
    if (-not (Test-Path -LiteralPath $pdf)) {
     if (-not $word) { $word=New-Object -ComObject Word.Application; $word.Visible=$false; $word.DisplayAlerts=0; $word.AutomationSecurity=3 }
     $doc=$word.Documents.Open($source,$false,$true,$false)
     try { $doc.ExportAsFixedFormat($pdf,17) } finally { $doc.Close(0) }
    }
   } elseif ($extension -eq '.pptx') {
    $pdf = Join-Path $tempRoot ([IO.Path]::GetFileName($source)+'.pdf')
    if (-not (Test-Path -LiteralPath $pdf)) {
     if (-not $powerpoint) { $powerpoint=New-Object -ComObject PowerPoint.Application; $powerpoint.AutomationSecurity=3 }
     $deck=$powerpoint.Presentations.Open($source,$true,$false,$false)
     try { $deck.SaveAs($pdf,32) } finally { $deck.Close() }
    }
   } elseif ($extension -ne '.pdf') { $failed += $entry.source; continue }
   & pdftoppm -f $entry.page -l $entry.page -singlefile -scale-to 600 -jpeg -jpegopt quality=76 $pdf $target.Substring(0,$target.Length-4) 2>$null
   if (-not (Test-Path -LiteralPath $target)) { throw 'Preview renderer returned no image' }
   $completed++
   if ($completed % 20 -eq 0) { Write-Output "Rendered $completed document previews" }
  } catch { $failed += $entry.source; Write-Output "Preview pending: $($entry.source) ($($_.Exception.Message))" }
 }
} finally {
 if ($word) { $word.Quit() }
 if ($powerpoint) { $powerpoint.Quit() }
}
$failed | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $tempRoot 'pending.json')
Write-Output "Completed $completed previews; pending $($failed.Count)"
