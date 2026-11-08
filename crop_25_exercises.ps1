Add-Type -AssemblyName System.Drawing

$sourcePath = 'C:\Users\LENOVO\.gemini\antigravity-ide\brain\05ea95b9-410c-4966-9fb6-f690783e2969\.user_uploaded\media_1792256925112.jpg'
$outDir = 'c:\Users\LENOVO\Desktop\L400\PROJECT WORK\BreakTime\BreakTime\frontend\assets\breaktime\exercises\photos'

$img = [System.Drawing.Bitmap]::FromFile($sourcePath)

function CropAndSave($name, $x, $y, $w, $h) {
    $bmp = New-Object System.Drawing.Bitmap([int]$w, [int]$h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $src = New-Object System.Drawing.Rectangle([int]$x, [int]$y, [int]$w, [int]$h)
    $dst = New-Object System.Drawing.Rectangle(0, 0, [int]$w, [int]$h)

    $g.DrawImage($img, $dst, $src, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()

    $destPath = Join-Path $outDir "$name.jpg"
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    $bmp.Dispose()
    Write-Output "Clean Crop Saved: $name.jpg ($w x $h)"
}

# ── Row A (1 to 10) ──
$rowA_ids = @(
    'neck_side_stretch',
    'shoulder_rolls',
    'standing_stretch',
    'standing_calf_raises',
    'seated_torso_twist',
    'wrist_finger_stretches',
    'ankle_circles',
    'standing_side_stretch',
    'marching_in_place',
    'standing_back_extension'
)

$colWidthA = 99.2
for ($i = 0; $i -lt 10; $i++) {
    $x = 16 + ($i * $colWidthA)
    $y = 66
    $w = 90
    $h = 75
    CropAndSave $rowA_ids[$i] $x $y $w $h
}

# ── Row B (11 to 17) ──
$rowB_ids = @(
    'standing_hamstring_stretch',
    'chest_opener',
    'standing_quadriceps_stretch',
    'cat_cow_stretch',
    'hip_flexor_stretch',
    'gentle_standing_back_stretch',
    'shoulder_cross_body_stretch'
)

$colWidthB = 141.7
for ($j = 0; $j -lt 7; $j++) {
    $x = 18 + ($j * $colWidthB)
    $y = 254
    $w = 132
    $h = 84
    CropAndSave $rowB_ids[$j] $x $y $w $h
}

# ── Row C (18 to 25) ──
$rowC_ids = @(
    'walking',
    'walking_in_place_arm_swings',
    'side_steps',
    'gentle_knee_raises',
    'step_touch',
    'heel_to_toe_walking',
    'sit_to_stand',
    'wall_push_ups'
)

$colWidthC = 124.0
for ($k = 0; $k -lt 8; $k++) {
    $x = 18 + ($k * $colWidthC)
    $y = 440
    $w = 115
    $h = 86
    CropAndSave $rowC_ids[$k] $x $y $w $h
}

$img.Dispose()
Write-Output "All 25 clean exercise photos re-cropped!"
