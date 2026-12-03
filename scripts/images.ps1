# Builds the website images in static/img from the originals in asset/photos/.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$photos = Join-Path $root "asset/photos"
$out = Join-Path $root "static/img"
New-Item -ItemType Directory -Force $out | Out-Null

function Find-Source($pattern) {
  $found = @(Get-ChildItem $photos -Filter $pattern)
  if ($found.Count -ne 1) { throw "expected one file for $pattern, found $($found.Count)" }
  $found[0].FullName
}

# Redraws an image at a new size. The copy carries no camera or GPS metadata.
function Resize-Image($image, [int]$width) {
  $height = [int]($image.Height * $width / $image.Width)
  $bitmap = New-Object System.Drawing.Bitmap $width, $height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.InterpolationMode = "HighQualityBicubic"
  $graphics.DrawImage($image, 0, 0, $width, $height)
  $graphics.Dispose()
  $bitmap
}

$copies = @"
portrait.jpg *_profil_*.jpg
exp-ml-class.png *_slide04_01.png
exp-be-timeline.png *_slide05_03.png
exp-be-team-1.png *_slide05_04.png
exp-be-team-2.png *_slide05_05.png
org-finance-1.png *_slide07_01.png
org-hrd-1.png *_slide08_02.png
org-hrd-2.png *_slide08_03.png
org-hrd-3.png *_slide08_04.png
org-secretary-1.png *_slide09_05.png
org-secretary-2.png *_slide09_06.png
org-pr-1.png *_slide10_07.png
org-pr-2.png *_slide10_08.png
org-pr-3.png *_slide10_09.png
org-pr-4.png *_slide10_10.png
mask-1.png *_slide19_01.png
mask-2.png *_slide19_02.png
mask-3.png *_slide19_03.png
mask-4.png *_slide19_04.png
mask-5.png *_slide19_05.png
forecast-1.png *_slide15_01.png
ngram-1.png *_slide16_01.png
ngram-2.png *_slide16_02.png
sentiment-1.png *_slide18_02.png
sentiment-2.png *_slide18_01.png
shoes-1.png *_slide23_01.png
simenak-1.png *_slide20_02.png
simenak-2.png *_slide20_01.png
skincare-1.png *_slide22_01.png
garden-1.png *_slide21_02.png
garden-2.png *_slide21_01.png
"@
foreach ($line in $copies -split "`r?`n") {
  $name, $pattern = $line.Trim() -split " "
  Copy-Item (Find-Source $pattern) (Join-Path $out $name) -Force
}

foreach ($n in 1..21) {
  $id = "{0:d2}" -f $n
  Copy-Item (Find-Source "05_sertifikat_*_$id.png") (Join-Path $out "cert-$id.png") -Force
}

# Grade sheets hold other students' names, IDs and scores: pixelate beyond reading.
foreach ($pair in @(@("exp-ml-grades.png", "*_slide04_02.png"), @("exp-prog-grades.png", "*_slide06_06.png"))) {
  $image = [System.Drawing.Image]::FromFile((Find-Source $pair[1]))
  $small = Resize-Image $image 90
  $big = New-Object System.Drawing.Bitmap $image.Width, $image.Height
  $graphics = [System.Drawing.Graphics]::FromImage($big)
  $graphics.InterpolationMode = "NearestNeighbor"
  $graphics.PixelOffsetMode = "Half"
  $graphics.DrawImage($small, 0, 0, $image.Width, $image.Height)
  $big.Save((Join-Path $out $pair[0]), [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose(); $big.Dispose(); $small.Dispose(); $image.Dispose()
}

# PT Merak Chemicals photos: shrink the camera originals to web size.
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$quality = New-Object System.Drawing.Imaging.EncoderParameters 1
$quality.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 82L
$merak = "58a9d178", "0a482ca5", "49d04d48", "354a35ed", "c759fe71", "96567150"
for ($i = 0; $i -lt $merak.Count; $i++) {
  $image = [System.Drawing.Image]::FromFile((Find-Source "$($merak[$i])*.jpg"))
  $width = if ($image.Width -ge $image.Height) { 1400 } else { 1050 }
  $small = Resize-Image $image $width
  $small.Save((Join-Path $out "merak-$($i + 1).jpg"), $jpeg, $quality)
  $small.Dispose(); $image.Dispose()
}
# Award scans: shrink to web size.
foreach ($pair in @(@("award-storytelling.jpg", "StoryTelling.jpg"), @("award-quiz.jpg", "Cerdas Cermat.jpg"))) {
  $image = [System.Drawing.Image]::FromFile((Find-Source $pair[1]))
  $small = Resize-Image $image 1400
  $small.Save((Join-Path $out $pair[0]), $jpeg, $quality)
  $small.Dispose(); $image.Dispose()
}
# Lab assistant certificate (exported from PDF).
$image = [System.Drawing.Image]::FromFile((Find-Source "*Laboratory Assistant.png"))
$small = Resize-Image $image 1400
$small.Save((Join-Path $out "cert-ml-lab.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$small.Dispose(); $image.Dispose()

# Slide exports carry a see-through drop shadow, which shows as a pale stripe: trim it off.
function Test-Solid($bitmap, $x, $y, $dx, $dy, $length) {
  $solid = 0
  foreach ($i in 0..19) {
    $at = [int](($length - 1) * (0.05 + 0.9 * $i / 19))
    if ($bitmap.GetPixel($x + $dx * $at, $y + $dy * $at).A -ge 250) { $solid++ }
  }
  $solid -ge 14
}
foreach ($file in Get-ChildItem $out -Filter *.png | Where-Object { $_.Name -match "^(org|cert)-" }) {
  $loaded = [System.Drawing.Image]::FromFile($file.FullName)
  $bitmap = New-Object System.Drawing.Bitmap $loaded
  $loaded.Dispose()
  $left = 0; $top = 0; $right = $bitmap.Width - 1; $bottom = $bitmap.Height - 1
  while ($left -lt $right -and -not (Test-Solid $bitmap $left 0 0 1 $bitmap.Height)) { $left++ }
  while ($right -gt $left -and -not (Test-Solid $bitmap $right 0 0 1 $bitmap.Height)) { $right-- }
  while ($top -lt $bottom -and -not (Test-Solid $bitmap 0 $top 1 0 $bitmap.Width)) { $top++ }
  while ($bottom -gt $top -and -not (Test-Solid $bitmap 0 $bottom 1 0 $bitmap.Width)) { $bottom-- }
  $width = $right - $left + 1; $height = $bottom - $top + 1
  # a large cut would mean real transparency, not a shadow: leave those alone
  if (($width -lt $bitmap.Width -or $height -lt $bitmap.Height) -and $width -ge 0.85 * $bitmap.Width -and $height -ge 0.85 * $bitmap.Height) {
    $area = New-Object System.Drawing.Rectangle $left, $top, $width, $height
    $cut = $bitmap.Clone($area, $bitmap.PixelFormat)
    $bitmap.Dispose()
    $cut.Save($file.FullName, [System.Drawing.Imaging.ImageFormat]::Png)
    $cut.Dispose()
    Write-Host "trimmed $($file.Name) to ${width}x$height"
  } else { $bitmap.Dispose() }
}
Write-Host "Images written to $out"
