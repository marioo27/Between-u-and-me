Add-Type -AssemblyName System.Drawing
$dir = Join-Path $PSScriptRoot '..\frontend\public\portraits'
$maxW = 640
$quality = 85L
$encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
  [System.Drawing.Imaging.Encoder]::Quality,
  $quality
)

Get-ChildItem $dir -Filter *.jpg |
  Where-Object { $_.Length -gt 1200000 } |
  ForEach-Object {
    $path = $_.FullName
    $before = $_.Length
    $img = [System.Drawing.Image]::FromFile($path)
    try {
      $w = $img.Width
      $h = $img.Height
      $nw = [Math]::Min($maxW, $w)
      $nh = [int][Math]::Round($h * ($nw / [double]$w))
      $bmp = New-Object System.Drawing.Bitmap $nw, $nh
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($img, 0, 0, $nw, $nh)
      $g.Dispose()
      $img.Dispose()
      $img = $null
      $tmp = "$path.tmp.jpg"
      $bmp.Save($tmp, $encoder, $ep)
      $bmp.Dispose()
      Move-Item -Force $tmp $path
      $after = (Get-Item $path).Length
      Write-Output ("{0}: {1:N0} -> {2:N0} ({3}x{4})" -f $_.Name, $before, $after, $nw, $nh)
    }
    catch {
      if ($null -ne $img) { $img.Dispose() }
      Write-Output ("FAIL {0}: {1}" -f $_.Name, $_.Exception.Message)
    }
  }
