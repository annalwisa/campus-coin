Add-Type -AssemblyName System.Drawing

$root = Split-Path $PSScriptRoot -Parent
$prints = Join-Path $root "docs\prints"
$out = Join-Path $root "docs\slides"
New-Item -ItemType Directory -Force -Path $out | Out-Null

function Save-Slide {
  param($Path, $ImagePath, $Caption, $Title)
  $bmp = New-Object System.Drawing.Bitmap 1280, 720
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::FromArgb(244, 239, 228))

  if ($Title) {
    $titleFont = New-Object System.Drawing.Font "Segoe UI", 42, ([System.Drawing.FontStyle]::Bold)
    $subFont = New-Object System.Drawing.Font "Segoe UI", 22
    $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(20, 51, 40))
    $gold = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(141, 107, 47))
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Center
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString("CAMPUSCOIN  ·  SEPOLIA", $subFont, $gold, (New-Object System.Drawing.RectangleF 80, 180, 1120, 50), $fmt)
    $g.DrawString($Title, $titleFont, $ink, (New-Object System.Drawing.RectangleF 80, 240, 1120, 160), $fmt)
    $g.DrawString($Caption, $subFont, $ink, (New-Object System.Drawing.RectangleF 120, 430, 1040, 80), $fmt)
  } else {
    $img = [System.Drawing.Image]::FromFile($ImagePath)
    $maxW = 1160
    $maxH = 540
    $scale = [Math]::Min($maxW / $img.Width, $maxH / $img.Height)
    $w = [int]($img.Width * $scale)
    $h = [int]($img.Height * $scale)
    $x = [int]((1280 - $w) / 2)
    $y = 24 + [int](($maxH - $h) / 2)
    $g.DrawImage($img, $x, $y, $w, $h)
    $img.Dispose()
    $bar = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(20, 51, 40))
    $g.FillRectangle($bar, 0, 600, 1280, 120)
    $font = New-Object System.Drawing.Font "Segoe UI", 22
    $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(246, 241, 230))
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = [System.Drawing.StringAlignment]::Center
    $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString($Caption, $font, $white, (New-Object System.Drawing.RectangleF 40, 610, 1200, 90), $fmt)
  }

  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

Save-Slide (Join-Path $out "01.png") $null "Token ERC-20 do campus, publicado na rede de teste." "CampusCoin (CMP)"
Save-Slide (Join-Path $out "02.png") (Join-Path $prints "etherscan-token.png") "No Etherscan: CampusCoin, símbolo CMP, supply e holders."
Save-Slide (Join-Path $out "03.png") (Join-Path $prints "etherscan-deploy.png") "Deploy confirmado: contrato criado e 1.000.000 CMP cunhados."
Save-Slide (Join-Path $out "04.png") (Join-Path $prints "app-conectado.png") "Frontend na Sepolia: saldo, transferência, uso no campus e premiação."
Save-Slide (Join-Path $out "05.png") (Join-Path $prints "etherscan-transfer.png") "Transferência de 1 CMP confirmada no explorer."
Save-Slide (Join-Path $out "06.png") (Join-Path $prints "etherscan-spend.png") "Uso na biblioteca: 1 CMP queimado."
Save-Slide (Join-Path $out "07.png") $null "github.com/annalwisa/campus-coin" "Entrega"

Get-ChildItem $out | Select-Object Name, Length
