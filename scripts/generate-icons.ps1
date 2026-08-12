Add-Type -AssemblyName System.Drawing

$projectRoot = Split-Path -Parent $PSScriptRoot
$publicDir = Join-Path $projectRoot 'public'

function New-AppIcon([int]$size, [string]$outputPath) {
  $bitmap = New-Object System.Drawing.Bitmap($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  $background = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Rectangle(0, 0, $size, $size)),
    ([System.Drawing.Color]::FromArgb(7, 24, 39)),
    ([System.Drawing.Color]::FromArgb(17, 66, 75)),
    45
  )
  $graphics.FillRectangle($background, 0, 0, $size, $size)

  $margin = [int]($size * 0.16)
  $diameter = $size - (2 * $margin)
  $wheelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 168, 134))
  $graphics.FillEllipse($wheelBrush, $margin, $margin, $diameter, $diameter)

  $innerMargin = [int]($size * 0.31)
  $innerDiameter = $size - (2 * $innerMargin)
  $innerBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(7, 24, 39))
  $graphics.FillEllipse($innerBrush, $innerMargin, $innerMargin, $innerDiameter, $innerDiameter)

  $pointer = @(
    (New-Object System.Drawing.Point([int]($size * 0.50), [int]($size * 0.055))),
    (New-Object System.Drawing.Point([int]($size * 0.42), [int]($size * 0.22))),
    (New-Object System.Drawing.Point([int]($size * 0.58), [int]($size * 0.22)))
  )
  $pointerBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 184, 72))
  $graphics.FillPolygon($pointerBrush, $pointer)

  $font = New-Object System.Drawing.Font('Arial', ($size * 0.13), [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $graphics.DrawString('VISA', $font, $textBrush, (New-Object System.Drawing.RectangleF(0, ($size * 0.40), $size, ($size * 0.20))), $format)

  $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $format.Dispose()
  $font.Dispose()
  $textBrush.Dispose()
  $pointerBrush.Dispose()
  $innerBrush.Dispose()
  $wheelBrush.Dispose()
  $background.Dispose()
  $graphics.Dispose()
  $bitmap.Dispose()
}

New-AppIcon 192 (Join-Path $publicDir 'icon-192.png')
New-AppIcon 512 (Join-Path $publicDir 'icon-512.png')

$androidRes = Join-Path $projectRoot 'android\app\src\main\res'
if (Test-Path -LiteralPath $androidRes) {
  $densitySizes = @{
    'mdpi' = 48
    'hdpi' = 72
    'xhdpi' = 96
    'xxhdpi' = 144
    'xxxhdpi' = 192
  }
  $foregroundSizes = @{
    'mdpi' = 108
    'hdpi' = 162
    'xhdpi' = 216
    'xxhdpi' = 324
    'xxxhdpi' = 432
  }

  foreach ($density in $densitySizes.Keys) {
    $mipmapDir = Join-Path $androidRes "mipmap-$density"
    New-AppIcon $densitySizes[$density] (Join-Path $mipmapDir 'ic_launcher.png')
    New-AppIcon $densitySizes[$density] (Join-Path $mipmapDir 'ic_launcher_round.png')
    New-AppIcon $foregroundSizes[$density] (Join-Path $mipmapDir 'ic_launcher_foreground.png')
  }
  Write-Output 'Generated web and Android launcher icons.'
} else {
  Write-Output 'Generated web icons.'
}
