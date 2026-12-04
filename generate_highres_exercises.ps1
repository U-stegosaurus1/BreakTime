# BreakTime High-Resolution Exercise Visuals Generator (800x800)
Add-Type -AssemblyName System.Drawing

$outDir = 'c:\Users\LENOVO\Desktop\L400\PROJECT WORK\BreakTime\BreakTime\frontend\assets\breaktime\exercises\photos'
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

function HexColor($hex, $alpha = 255) {
    $hex = $hex.TrimStart('#')
    if ($hex.Length -eq 6) {
        $r = [Convert]::ToInt32($hex.Substring(0, 2), 16)
        $g = [Convert]::ToInt32($hex.Substring(2, 2), 16)
        $b = [Convert]::ToInt32($hex.Substring(4, 2), 16)
        return [System.Drawing.Color]::FromArgb($alpha, $r, $g, $b)
    }
    return [System.Drawing.Color]::FromArgb($alpha, 108, 58, 224)
}

function DrawRoundedRect($g, $brush, $x, $y, $w, $h, $radius) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = [float]($radius * 2)
    $path.AddArc([float]$x, [float]$y, $d, $d, 180, 90)
    $path.AddArc([float]($x + $w - $d), [float]$y, $d, $d, 270, 90)
    $path.AddArc([float]($x + $w - $d), [float]($y + $h - $d), $d, $d, 0, 90)
    $path.AddArc([float]$x, [float]($y + $h - $d), $d, $d, 90, 90)
    $path.CloseFigure()
    $g.FillPath($brush, $path)
    $path.Dispose()
}

function DrawRoundedRectBorder($g, $pen, $x, $y, $w, $h, $radius) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = [float]($radius * 2)
    $path.AddArc([float]$x, [float]$y, $d, $d, 180, 90)
    $path.AddArc([float]($x + $w - $d), [float]$y, $d, $d, 270, 90)
    $path.AddArc([float]($x + $w - $d), [float]($y + $h - $d), $d, $d, 0, 90)
    $path.AddArc([float]$x, [float]($y + $h - $d), $d, $d, 90, 90)
    $path.CloseFigure()
    $g.DrawPath($pen, $path)
    $path.Dispose()
}

function DrawMotionArrow($g, $pen, $brush, $x1, $y1, $x2, $y2, $arrowSize = 14) {
    $g.DrawLine($pen, [float]$x1, [float]$y1, [float]$x2, [float]$y2)
    $angle = [Math]::Atan2($y2 - $y1, $x2 - $x1)
    $p1 = New-Object System.Drawing.PointF([float]$x2, [float]$y2)
    $p2 = New-Object System.Drawing.PointF([float]($x2 - $arrowSize * [Math]::Cos($angle - [Math]::PI / 6)), [float]($y2 - $arrowSize * [Math]::Sin($angle - [Math]::PI / 6)))
    $p3 = New-Object System.Drawing.PointF([float]($x2 - $arrowSize * [Math]::Cos($angle + [Math]::PI / 6)), [float]($y2 - $arrowSize * [Math]::Sin($angle + [Math]::PI / 6)))
    $pts = @($p1, $p2, $p3)
    $g.FillPolygon($brush, $pts)
}

function DrawArcArrow($g, $pen, $brush, $cx, $cy, $r, $startAngle, $sweepAngle, $arrowSize = 14) {
    $rect = New-Object System.Drawing.Rectangle([int]($cx - $r), [int]($cy - $r), [int]($r * 2), [int]($r * 2))
    $g.DrawArc($pen, $rect, [float]$startAngle, [float]$sweepAngle)
    
    $endAngleRad = ($startAngle + $sweepAngle) * [Math]::PI / 180.0
    $tipX = $cx + $r * [Math]::Cos($endAngleRad)
    $tipY = $cy + $r * [Math]::Sin($endAngleRad)
    
    $tangent = $endAngleRad + [Math]::PI / 2.0
    if ($sweepAngle -lt 0) { $tangent -= [Math]::PI }
    
    $p1 = New-Object System.Drawing.PointF([float]$tipX, [float]$tipY)
    $p2 = New-Object System.Drawing.PointF([float]($tipX - $arrowSize * [Math]::Cos($tangent - [Math]::PI / 6)), [float]($tipY - $arrowSize * [Math]::Sin($tangent - [Math]::PI / 6)))
    $p3 = New-Object System.Drawing.PointF([float]($tipX - $arrowSize * [Math]::Cos($tangent + [Math]::PI / 6)), [float]($tipY - $arrowSize * [Math]::Sin($tangent + [Math]::PI / 6)))
    $pts = @($p1, $p2, $p3)
    $g.FillPolygon($brush, $pts)
}

function RenderBaseCanvas($accentHex, $bgHex) {
    $bmp = New-Object System.Drawing.Bitmap 800, 800
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Background gradient
    $rect = New-Object System.Drawing.Rectangle(0, 0, 800, 800)
    $cTop = HexColor $bgHex 255
    $cBot = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $cTop, $cBot, [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
    $g.FillRectangle($bgBrush, $rect)
    $bgBrush.Dispose()

    # Ambient decorative circles
    $ambientBrush = New-Object System.Drawing.SolidBrush (HexColor $accentHex 18)
    $g.FillEllipse($ambientBrush, 120, 100, 560, 560)
    $ambientBrush.Dispose()

    $innerCircleBrush = New-Object System.Drawing.SolidBrush (HexColor $accentHex 28)
    $g.FillEllipse($innerCircleBrush, 210, 190, 380, 380)
    $innerCircleBrush.Dispose()

    # Floor shadow
    $shadowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(35, 26, 26, 46))
    $g.FillEllipse($shadowBrush, 220, 680, 360, 36)
    $shadowBrush.Dispose()

    return @{ Bitmap = $bmp; Graphics = $g }
}

function DrawCardHeader($g, $title, $number, $category, $accentHex) {
    # Pill container
    $pillBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(240, 255, 255, 255))
    DrawRoundedRect $g $pillBrush 40 40 720 72 24
    $pillBrush.Dispose()

    $pillBorder = New-Object System.Drawing.Pen (HexColor $accentHex 120), 2.0
    DrawRoundedRectBorder $g $pillBorder 40 40 720 72 24
    $pillBorder.Dispose()

    # Number badge
    $numBrush = New-Object System.Drawing.SolidBrush (HexColor $accentHex 255)
    DrawRoundedRect $g $numBrush 56 52 70 48 16
    $numBrush.Dispose()

    $fontNum = New-Object System.Drawing.Font("Arial", 18, [System.Drawing.FontStyle]::Bold)
    $whiteBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    $sfCenter = New-Object System.Drawing.StringFormat
    $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
    $sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString("#$number", $fontNum, $whiteBrush, (New-Object System.Drawing.RectangleF(56, 52, 70, 48)), $sfCenter)

    # Title text
    $fontTitle = New-Object System.Drawing.Font("Arial", 22, [System.Drawing.FontStyle]::Bold)
    $titleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 26, 26, 46))
    $sfLeft = New-Object System.Drawing.StringFormat
    $sfLeft.Alignment = [System.Drawing.StringAlignment]::Near
    $sfLeft.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString($title, $fontTitle, $titleBrush, (New-Object System.Drawing.RectangleF(142, 44, 420, 64)), $sfLeft)

    # Category tag
    $catBg = New-Object System.Drawing.SolidBrush (HexColor $accentHex 40)
    DrawRoundedRect $g $catBg 575 54 165 44 14
    $catBg.Dispose()

    $fontCat = New-Object System.Drawing.Font("Arial", 12, [System.Drawing.FontStyle]::Bold)
    $catTextBrush = New-Object System.Drawing.SolidBrush (HexColor $accentHex 255)
    $g.DrawString($category.ToUpper(), $fontCat, $catTextBrush, (New-Object System.Drawing.RectangleF(575, 54, 165, 44)), $sfCenter)

    # Clean up fonts
    $fontNum.Dispose()
    $fontTitle.Dispose()
    $fontCat.Dispose()
    $whiteBrush.Dispose()
    $titleBrush.Dispose()
    $catTextBrush.Dispose()
    $sfCenter.Dispose()
    $sfLeft.Dispose()
}

function SaveCanvas($canvas, $name) {
    $dest = Join-Path $outDir "$name.jpg"
    $canvas.Bitmap.Save($dest, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    $canvas.Graphics.Dispose()
    $canvas.Bitmap.Dispose()
    Write-Output "Rendered High-Res: $name.jpg"
}

# Common Colors
$cSkin = [System.Drawing.Color]::FromArgb(255, 255, 219, 186)
$cHair = [System.Drawing.Color]::FromArgb(255, 30, 27, 75)
$cPants = [System.Drawing.Color]::FromArgb(255, 30, 41, 59)
$cShoe = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
$cShoeSole = [System.Drawing.Color]::FromArgb(255, 100, 116, 139)

Write-Output "Setup complete. Rendering 29 high-res exercises..."

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 1: Neck Side Stretch
# ─────────────────────────────────────────────────────────────────────────────
function Render_neck_side_stretch {
    $c = RenderBaseCanvas "8B5CF6" "F5F3FF"
    $g = $c.Graphics
    DrawCardHeader $g "Neck Side Stretch" "1" "Neck & Shoulder" "8B5CF6"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 360, 480, 350, 670)
    $g.DrawLine($penPants, 440, 480, 450, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 318, 660, 52, 24)
    $g.DrawEllipse($shoePen, 318, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 430, 660, 52, 24)
    $g.DrawEllipse($shoePen, 430, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Violet Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "8B5CF6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 310, 450, 310)
    $torsoPath.AddLine(450, 310, 440, 485)
    $torsoPath.AddLine(440, 485, 360, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Left Arm (hanging relaxed)
    $penArm = New-Object System.Drawing.Pen (HexColor "8B5CF6"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 450, 325, 470, 450)

    # Right Arm (hand reaching over head to guide gentle tilt)
    $penSkin = New-Object System.Drawing.Pen $cSkin, 24.0
    $penSkin.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penSkin.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 350, 325, 320, 260)
    $g.DrawLine($penSkin, 320, 260, 385, 185)
    $penArm.Dispose()
    $penSkin.Dispose()

    # Neck
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 275, 28, 40)

    # Head (tilted to right)
    $g.TranslateTransform(400, 240)
    $g.RotateTransform(18)
    $g.FillEllipse($skinBrush, -38, -50, 76, 85)
    # Hair
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, -38, -52, 76, 65, 170, 200)
    $hairBrush.Dispose()
    $skinBrush.Dispose()
    $g.ResetTransform()

    # Muscle highlight & motion arrow (neck left side stretch)
    $glowBrush = New-Object System.Drawing.SolidBrush (HexColor "8B5CF6" 60)
    $g.FillEllipse($glowBrush, 410, 270, 36, 44)
    $glowBrush.Dispose()

    $arrowPen = New-Object System.Drawing.Pen (HexColor "8B5CF6"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "8B5CF6")
    DrawArcArrow $g $arrowPen $arrowBrush 400 240 65 30 50 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "neck_side_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 2: Shoulder Rolls
# ─────────────────────────────────────────────────────────────────────────────
function Render_shoulder_rolls {
    $c = RenderBaseCanvas "14B8A6" "F0FDFA"
    $g = $c.Graphics
    DrawCardHeader $g "Shoulder Rolls" "2" "Neck & Shoulder" "14B8A6"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 365, 480, 360, 670)
    $g.DrawLine($penPants, 435, 480, 440, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 330, 660, 52, 24)
    $g.DrawEllipse($shoePen, 330, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 420, 660, 52, 24)
    $g.DrawEllipse($shoePen, 420, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Teal Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "14B8A6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(340, 305, 460, 305)
    $torsoPath.AddLine(460, 305, 440, 485)
    $torsoPath.AddLine(440, 485, 360, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (resting with bent elbows)
    $penArm = New-Object System.Drawing.Pen (HexColor "14B8A6"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 340, 320, 320, 440)
    $g.DrawLine($penArm, 460, 320, 480, 440)
    $penArm.Dispose()

    # Hands
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillEllipse($skinBrush, 310, 435, 24, 24)
    $g.FillEllipse($skinBrush, 468, 435, 24, 24)

    # Neck & Head
    $g.FillRectangle($skinBrush, 386, 265, 28, 42)
    $g.FillEllipse($skinBrush, 362, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 188, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Dual Circular Motion Arrows on Shoulders
    $arrowPen = New-Object System.Drawing.Pen (HexColor "14B8A6"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "14B8A6")
    DrawArcArrow $g $arrowPen $arrowBrush 330 315 45 40 280 15
    DrawArcArrow $g $arrowPen $arrowBrush 470 315 45 140 280 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "shoulder_rolls"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 3: Standing Stretch (Upward Reach)
# ─────────────────────────────────────────────────────────────────────────────
function Render_standing_stretch {
    $c = RenderBaseCanvas "06B6D4" "ECFEFF"
    $g = $c.Graphics
    DrawCardHeader $g "Standing Stretch" "3" "Full-Body" "06B6D4"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 375, 480, 370, 670)
    $g.DrawLine($penPants, 425, 480, 430, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 340, 660, 52, 24)
    $g.DrawEllipse($shoePen, 340, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 410, 660, 52, 24)
    $g.DrawEllipse($shoePen, 410, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Cyan Jersey elongated upward)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "06B6D4")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(355, 300, 445, 300)
    $torsoPath.AddLine(445, 300, 430, 485)
    $torsoPath.AddLine(430, 485, 370, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Head looking slightly up
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 388, 255, 24, 48)
    $g.FillEllipse($skinBrush, 364, 185, 72, 80)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 364, 183, 72, 60, 180, 180)
    $hairBrush.Dispose()

    # Arms extending straight up overhead
    $penArm = New-Object System.Drawing.Pen (HexColor "06B6D4"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 360, 310, 385, 170)
    $g.DrawLine($penArm, 440, 310, 415, 170)
    $penArm.Dispose()

    # Interlaced Hands
    $g.FillEllipse($skinBrush, 380, 148, 40, 30)
    $skinBrush.Dispose()

    # Upward energy rays / arrows
    $arrowPen = New-Object System.Drawing.Pen (HexColor "06B6D4"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "06B6D4")
    DrawMotionArrow $g $arrowPen $arrowBrush 400 135 400 90 14
    DrawMotionArrow $g $arrowPen $arrowBrush 350 160 330 115 12
    DrawMotionArrow $g $arrowPen $arrowBrush 450 160 470 115 12
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "standing_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 4: Standing Calf Raises
# ─────────────────────────────────────────────────────────────────────────────
function Render_standing_calf_raises {
    $c = RenderBaseCanvas "10B981" "ECFDF5"
    $g = $c.Graphics
    DrawCardHeader $g "Standing Calf Raises" "4" "Legs & Hips" "10B981"

    # Support bar / desk silhouette on right
    $barPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(180, 200, 220)), 12.0
    $barPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $barPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($barPen, 520, 380, 520, 680)
    $g.DrawLine($barPen, 500, 380, 540, 380)
    $barPen.Dispose()

    # Legs & Pants (High on tiptoes, heels elevated!)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 460, 365, 630)
    $g.DrawLine($penPants, 430, 460, 430, 630)
    $penPants.Dispose()

    # Calf muscle highlight glow
    $glowBrush = New-Object System.Drawing.SolidBrush (HexColor "10B981" 90)
    $g.FillEllipse($glowBrush, 345, 520, 40, 65)
    $g.FillEllipse($glowBrush, 415, 520, 40, 65)
    $glowBrush.Dispose()

    # Shoes (tilted on balls of feet with heels off ground)
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 340, 630, 48, 22)
    $g.DrawEllipse($shoePen, 340, 630, 48, 22)
    $g.FillEllipse($shoeBrush, 410, 630, 48, 22)
    $g.DrawEllipse($shoePen, 410, 630, 48, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Emerald Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "10B981")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 280, 450, 280)
    $torsoPath.AddLine(450, 280, 435, 465)
    $torsoPath.AddLine(435, 465, 365, 465)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arm holding support bar
    $penArm = New-Object System.Drawing.Pen (HexColor "10B981"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 450, 300, 510, 375)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 240, 28, 42)
    $g.FillEllipse($skinBrush, 362, 165, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 163, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Upward lift arrows beneath heels
    $arrowPen = New-Object System.Drawing.Pen (HexColor "10B981"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "10B981")
    DrawMotionArrow $g $arrowPen $arrowBrush 310 675 310 630 14
    DrawMotionArrow $g $arrowPen $arrowBrush 480 675 480 630 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "standing_calf_raises"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 5: Seated Torso Twist
# ─────────────────────────────────────────────────────────────────────────────
function Render_seated_torso_twist {
    $c = RenderBaseCanvas "14B8A6" "F0FDFA"
    $g = $c.Graphics
    DrawCardHeader $g "Seated Torso Twist" "5" "Seated" "14B8A6"

    # Chair (modern ergonomic minimalist chair)
    $chairPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 148, 163, 184)), 10.0
    $chairPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $chairPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Backrest & Seat
    $g.DrawLine($chairPen, 320, 340, 320, 520)
    $g.DrawLine($chairPen, 310, 520, 480, 520)
    # Legs
    $g.DrawLine($chairPen, 330, 520, 325, 670)
    $g.DrawLine($chairPen, 470, 520, 475, 670)
    $chairPen.Dispose()

    # Legs & Pants (seated, 90 deg knees)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Thighs
    $g.DrawLine($penPants, 360, 500, 460, 500)
    # Shins
    $g.DrawLine($penPants, 460, 500, 465, 660)
    $penPants.Dispose()

    # Shoes flat on floor
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 450, 650, 56, 24)
    $g.DrawEllipse($shoePen, 450, 650, 56, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Twisted to the right, showing angled shoulders)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "14B8A6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 320, 440, 340)
    $torsoPath.AddLine(440, 340, 420, 510)
    $torsoPath.AddLine(420, 510, 350, 510)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arm crossing to outside of knee
    $penArm = New-Object System.Drawing.Pen (HexColor "14B8A6"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 360, 330, 460, 480)
    # Back arm holding chair back
    $g.DrawLine($penArm, 430, 350, 325, 410)
    $penArm.Dispose()

    # Head (turned looking back over right shoulder)
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 375, 275, 26, 46)
    $g.FillEllipse($skinBrush, 356, 205, 74, 82)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 356, 203, 74, 60, 160, 190)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Torso twist rotation guide arrows
    $arrowPen = New-Object System.Drawing.Pen (HexColor "14B8A6"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "14B8A6")
    DrawArcArrow $g $arrowPen $arrowBrush 390 420 70 20 120 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "seated_torso_twist"
}

Write-Output "Batch 1 (1-5) rendered."

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 6: Wrist and Finger Stretches
# ─────────────────────────────────────────────────────────────────────────────
function Render_wrist_finger_stretches {
    $c = RenderBaseCanvas "F59E0B" "FFFBEB"
    $g = $c.Graphics
    DrawCardHeader $g "Wrist & Finger Stretches" "6" "Arms & Wrists" "F59E0B"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 365, 670)
    $g.DrawLine($penPants, 430, 480, 435, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 335, 660, 52, 24)
    $g.DrawEllipse($shoePen, 335, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 415, 660, 52, 24)
    $g.DrawEllipse($shoePen, 415, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Amber Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "F59E0B")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 310, 450, 310)
    $torsoPath.AddLine(450, 310, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 265, 28, 46)
    $g.FillEllipse($skinBrush, 362, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 188, 76, 65, 180, 180)
    $hairBrush.Dispose()

    # Right Arm Extended Forward (horizontal)
    $penArm = New-Object System.Drawing.Pen (HexColor "F59E0B"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 430, 330, 520, 350)
    $penArm.Dispose()

    # Forearm & Hand flexing up
    $penSkin = New-Object System.Drawing.Pen $cSkin, 24.0
    $penSkin.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penSkin.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penSkin, 520, 350, 570, 350)
    # Fingers pointing up
    $g.DrawLine($penSkin, 570, 350, 570, 280)

    # Left Hand reaching across pulling fingers gently back
    $penLeftArm = New-Object System.Drawing.Pen (HexColor "F59E0B"), 24.0
    $penLeftArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penLeftArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penLeftArm, 360, 335, 480, 390)
    $penLeftArm.Dispose()
    $g.DrawLine($penSkin, 480, 390, 565, 305)
    $penSkin.Dispose()
    $skinBrush.Dispose()

    # Stretch pull arrow & wrist halo
    $glowBrush = New-Object System.Drawing.SolidBrush (HexColor "F59E0B" 90)
    $g.FillEllipse($glowBrush, 550, 330, 42, 42)
    $glowBrush.Dispose()

    $arrowPen = New-Object System.Drawing.Pen (HexColor "F59E0B"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "F59E0B")
    DrawMotionArrow $g $arrowPen $arrowBrush 595 290 535 290 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "wrist_finger_stretches"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 7: Ankle Circles
# ─────────────────────────────────────────────────────────────────────────────
function Render_ankle_circles {
    $c = RenderBaseCanvas "3B82F6" "EFF6FF"
    $g = $c.Graphics
    DrawCardHeader $g "Ankle Circles" "7" "Legs & Hips" "3B82F6"

    # Support chair / stand
    $chairPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 148, 163, 184)), 10.0
    $chairPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $chairPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($chairPen, 300, 420, 300, 670)
    $g.DrawLine($chairPen, 290, 520, 440, 520)
    $g.DrawLine($chairPen, 430, 520, 430, 670)
    $chairPen.Dispose()

    # Left Leg (planted on floor)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 340, 500, 420, 500)
    $g.DrawLine($penPants, 420, 500, 420, 660)

    # Right Leg (lifted forward with ankle elevated)
    $g.DrawLine($penPants, 360, 490, 510, 515)
    $penPants.Dispose()

    # Planted Shoe
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 405, 650, 52, 24)
    $g.DrawEllipse($shoePen, 405, 650, 52, 24)

    # Lifted Shoe rotating
    $g.FillEllipse($shoeBrush, 510, 500, 54, 26)
    $g.DrawEllipse($shoePen, 510, 500, 54, 26)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Blue Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(330, 310, 420, 310)
    $torsoPath.AddLine(420, 310, 410, 490)
    $torsoPath.AddLine(410, 490, 330, 490)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms
    $penArm = New-Object System.Drawing.Pen (HexColor "3B82F6"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 350, 330, 310, 420)
    $g.DrawLine($penArm, 400, 330, 440, 430)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 366, 265, 26, 46)
    $g.FillEllipse($skinBrush, 344, 190, 74, 82)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 344, 188, 74, 60, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Circular rotation arrows around elevated ankle
    $arrowPen = New-Object System.Drawing.Pen (HexColor "3B82F6"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6")
    DrawArcArrow $g $arrowPen $arrowBrush 535 515 48 30 280 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "ankle_circles"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 8: Standing Side Stretch
# ─────────────────────────────────────────────────────────────────────────────
function Render_standing_side_stretch {
    $c = RenderBaseCanvas "EC4899" "FDF2F8"
    $g = $c.Graphics
    DrawCardHeader $g "Standing Side Stretch" "8" "Back & Posture" "EC4899"

    # Legs & Pants (Wide athletic stance)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 380, 480, 320, 670)
    $g.DrawLine($penPants, 420, 480, 480, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 288, 660, 54, 24)
    $g.DrawEllipse($shoePen, 288, 660, 54, 24)
    $g.FillEllipse($shoeBrush, 460, 660, 54, 24)
    $g.DrawEllipse($shoePen, 460, 660, 54, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Curved leaning laterally to the left)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "EC4899")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddBezier(350, 485, 330, 400, 310, 340, 335, 310)
    $torsoPath.AddLine(335, 310, 425, 290)
    $torsoPath.AddBezier(425, 290, 435, 350, 435, 420, 430, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Left Hand on Hip
    $penArm = New-Object System.Drawing.Pen (HexColor "EC4899"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 335, 315, 305, 400)
    $g.DrawLine($penArm, 305, 400, 345, 440)

    # Right Arm arched overhead gracefully pointing left
    $pathArm = New-Object System.Drawing.Drawing2D.GraphicsPath
    $pathArm.AddBezier(425, 290, 440, 180, 380, 140, 275, 175)
    $penArchedArm = New-Object System.Drawing.Pen (HexColor "EC4899"), 26.0
    $penArchedArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArchedArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawPath($penArchedArm, $pathArm)
    $penArm.Dispose()
    $penArchedArm.Dispose()
    $pathArm.Dispose()

    # Head tilted comfortably
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 360, 250, 26, 42)
    $g.FillEllipse($skinBrush, 340, 180, 72, 80)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 340, 178, 72, 60, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Latissimus & ribcage lateral stretch arc
    $arrowPen = New-Object System.Drawing.Pen (HexColor "EC4899"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "EC4899")
    DrawArcArrow $g $arrowPen $arrowBrush 390 310 110 320 80 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "standing_side_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 9: Marching in Place
# ─────────────────────────────────────────────────────────────────────────────
function Render_marching_in_place {
    $c = RenderBaseCanvas "6366F1" "EEF2FF"
    $g = $c.Graphics
    DrawCardHeader $g "Marching in Place" "9" "Light Cardio" "6366F1"

    # Left Leg (Planted firmly)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 470, 360, 670)

    # Right Leg (Driven HIGH to 90 degrees at hip!)
    # Thigh horizontal
    $g.DrawLine($penPants, 420, 470, 520, 470)
    # Shin vertical hanging down
    $g.DrawLine($penPants, 520, 470, 520, 580)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    # Planted shoe
    $g.FillEllipse($shoeBrush, 330, 660, 54, 24)
    $g.DrawEllipse($shoePen, 330, 660, 54, 24)
    # Elevated shoe
    $g.FillEllipse($shoeBrush, 500, 570, 52, 24)
    $g.DrawEllipse($shoePen, 500, 570, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Indigo Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "6366F1")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 290, 450, 290)
    $torsoPath.AddLine(450, 290, 430, 475)
    $torsoPath.AddLine(430, 475, 360, 475)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms in runner pump motion!
    $penArm = New-Object System.Drawing.Pen (HexColor "6366F1"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Left Arm pumping forward (bent at 90 deg)
    $g.DrawLine($penArm, 350, 310, 310, 370)
    $g.DrawLine($penArm, 310, 370, 350, 410)
    # Right Arm pumping backward
    $g.DrawLine($penArm, 450, 310, 490, 370)
    $g.DrawLine($penArm, 490, 370, 470, 420)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 245, 28, 46)
    $g.FillEllipse($skinBrush, 362, 170, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 168, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Dynamic lift motion arrow under rising knee
    $arrowPen = New-Object System.Drawing.Pen (HexColor "6366F1"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "6366F1")
    DrawMotionArrow $g $arrowPen $arrowBrush 555 520 555 450 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "marching_in_place"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 10: Standing Back Extension
# ─────────────────────────────────────────────────────────────────────────────
function Render_standing_back_extension {
    $c = RenderBaseCanvas "6366F1" "EEF2FF"
    $g = $c.Graphics
    DrawCardHeader $g "Standing Back Extension" "10" "Back & Posture" "6366F1"

    # Legs & Pants (Standing, hips pressed slightly forward)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 420, 480, 380, 670)
    $g.DrawLine($penPants, 450, 480, 440, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 350, 660, 52, 24)
    $g.DrawEllipse($shoePen, 350, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 420, 660, 52, 24)
    $g.DrawEllipse($shoePen, 420, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Arched backward, pelvis forward)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "6366F1")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(430, 480, 460, 480)
    $torsoPath.AddBezier(460, 480, 460, 390, 420, 320, 370, 300)
    $torsoPath.AddLine(370, 300, 320, 310)
    $torsoPath.AddBezier(320, 310, 370, 370, 400, 420, 430, 480)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (Palms supporting lower back / sacrum)
    $penArm = New-Object System.Drawing.Pen (HexColor "6366F1"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 345, 315, 370, 410)
    $g.DrawLine($penArm, 370, 410, 425, 450)
    $penArm.Dispose()

    # Head (Looking gently upward/backward)
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 335, 260, 26, 42)
    $g.FillEllipse($skinBrush, 305, 195, 76, 80)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 305, 193, 76, 60, 140, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Backward arch guide curve
    $arrowPen = New-Object System.Drawing.Pen (HexColor "6366F1"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "6366F1")
    DrawArcArrow $g $arrowPen $arrowBrush 370 320 80 140 100 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "standing_back_extension"
}

Write-Output "Batch 2 (6-10) rendered."

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 11: Standing Hamstring Stretch
# ─────────────────────────────────────────────────────────────────────────────
function Render_standing_hamstring_stretch {
    $c = RenderBaseCanvas "84CC16" "F7FEE7"
    $g = $c.Graphics
    DrawCardHeader $g "Hamstring Stretch" "11" "Legs & Hips" "84CC16"

    # Rear bent leg (supporting weight)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 340, 470, 310, 560)
    $g.DrawLine($penPants, 310, 560, 310, 670)

    # Front extended leg (heel planted, toes up!)
    $g.DrawLine($penPants, 370, 470, 490, 560)
    $g.DrawLine($penPants, 490, 560, 540, 650)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    # Rear flat shoe
    $g.FillEllipse($shoeBrush, 280, 660, 54, 24)
    $g.DrawEllipse($shoePen, 280, 660, 54, 24)
    # Front angled shoe (heel dug into floor, toes up 45 deg)
    $g.TranslateTransform(540, 650)
    $g.RotateTransform(-35)
    $g.FillEllipse($shoeBrush, -20, -12, 54, 24)
    $g.DrawEllipse($shoePen, -20, -12, 54, 24)
    $g.ResetTransform()
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (hinged forward from hips at 45 degrees with straight back)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "84CC16")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(340, 470, 440, 380)
    $torsoPath.AddLine(440, 380, 480, 410)
    $torsoPath.AddLine(480, 410, 370, 480)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (resting hands on bent thigh for support)
    $penArm = New-Object System.Drawing.Pen (HexColor "84CC16"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 450, 390, 380, 510)
    $penArm.Dispose()

    # Head & Neck
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 455, 345, 24, 38)
    $g.FillEllipse($skinBrush, 455, 275, 74, 80)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 455, 273, 74, 60, 150, 190)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Hamstring stretch highlight line along back of front thigh
    $glowPen = New-Object System.Drawing.Pen (HexColor "84CC16" 140), 10.0
    $glowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $glowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($glowPen, 390, 495, 510, 585)
    $glowPen.Dispose()

    # Stretch arrow
    $arrowPen = New-Object System.Drawing.Pen (HexColor "84CC16"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "84CC16")
    DrawMotionArrow $g $arrowPen $arrowBrush 410 520 480 575 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "standing_hamstring_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 12: Chest Opener
# ─────────────────────────────────────────────────────────────────────────────
function Render_chest_opener {
    $c = RenderBaseCanvas "F97316" "FFF7ED"
    $g = $c.Graphics
    DrawCardHeader $g "Chest Opener" "12" "Back & Posture" "F97316"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 360, 670)
    $g.DrawLine($penPants, 430, 480, 440, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 330, 660, 52, 24)
    $g.DrawEllipse($shoePen, 330, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 420, 660, 52, 24)
    $g.DrawEllipse($shoePen, 420, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Proud upright chest expanded)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "F97316")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(335, 300, 465, 300)
    $torsoPath.AddLine(465, 300, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Hands Clasped Behind Back
    $penArm = New-Object System.Drawing.Pen (HexColor "F97316"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Left Arm pulling back
    $g.DrawLine($penArm, 345, 315, 370, 430)
    # Right Arm pulling back
    $g.DrawLine($penArm, 455, 315, 430, 430)
    $penArm.Dispose()

    # Clasped hands
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillEllipse($skinBrush, 385, 420, 30, 26)

    # Head
    $g.FillRectangle($skinBrush, 386, 255, 28, 46)
    $g.FillEllipse($skinBrush, 362, 180, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 178, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Outward expansion arrows from chest / sternum
    $arrowPen = New-Object System.Drawing.Pen (HexColor "F97316"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "F97316")
    DrawMotionArrow $g $arrowPen $arrowBrush 380 340 310 340 14
    DrawMotionArrow $g $arrowPen $arrowBrush 420 340 490 340 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "chest_opener"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 13: Standing Quadriceps Stretch
# ─────────────────────────────────────────────────────────────────────────────
function Render_standing_quadriceps_stretch {
    $c = RenderBaseCanvas "10B981" "ECFDF5"
    $g = $c.Graphics
    DrawCardHeader $g "Quadriceps Stretch" "13" "Legs & Hips" "10B981"

    # Wall / balance support on left
    $barPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(180, 200, 220)), 12.0
    $barPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $barPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($barPen, 260, 320, 260, 680)
    $barPen.Dispose()

    # Standing Leg (Left leg planted firmly)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 365, 670)

    # Bent Leg (Right knee bent back 150 deg, foot held behind near glute!)
    # Thigh pointing down
    $g.DrawLine($penPants, 420, 480, 420, 560)
    # Shin folded upward behind
    $g.DrawLine($penPants, 420, 560, 480, 460)
    $penPants.Dispose()

    # Planted Shoe
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 335, 660, 54, 24)
    $g.DrawEllipse($shoePen, 335, 660, 54, 24)

    # Lifted Shoe held in hand
    $g.FillEllipse($shoeBrush, 470, 440, 48, 22)
    $g.DrawEllipse($shoePen, 470, 440, 48, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Upright)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "10B981")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 310, 450, 310)
    $torsoPath.AddLine(450, 310, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Left Hand on wall support
    $penArm = New-Object System.Drawing.Pen (HexColor "10B981"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 350, 320, 270, 350)

    # Right Hand holding foot behind
    $g.DrawLine($penArm, 450, 320, 480, 440)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 265, 28, 46)
    $g.FillEllipse($skinBrush, 362, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 188, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Quad stretch highlight on front of thigh
    $glowPen = New-Object System.Drawing.Pen (HexColor "10B981" 160), 8.0
    $glowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $glowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($glowPen, 405, 490, 405, 555)
    $glowPen.Dispose()

    SaveCanvas $c "standing_quadriceps_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 14: Cat-Cow Stretch
# ─────────────────────────────────────────────────────────────────────────────
function Render_cat_cow_stretch {
    $c = RenderBaseCanvas "8B5CF6" "F5F3FF"
    $g = $c.Graphics
    DrawCardHeader $g "Cat-Cow Stretch" "14" "Back & Posture" "8B5CF6"

    # Legs & Pants (Standing bent-knee athletic stance)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 300, 500, 300, 580)
    $g.DrawLine($penPants, 300, 580, 290, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 265, 660, 56, 24)
    $g.DrawEllipse($shoePen, 265, 660, 56, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Hands resting on knees / thighs
    $penArm = New-Object System.Drawing.Pen (HexColor "8B5CF6"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 460, 410, 350, 540)
    $penArm.Dispose()

    # Undulating spine wave (Cat arch & Cow dip transition)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "8B5CF6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddBezier(300, 500, 360, 390, 420, 390, 480, 410)
    $torsoPath.AddLine(480, 410, 460, 470)
    $torsoPath.AddBezier(460, 470, 410, 450, 350, 460, 300, 500)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Head (Looking forward / up in Cow transition)
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 480, 375, 26, 36)
    $g.FillEllipse($skinBrush, 490, 320, 74, 80)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 490, 318, 74, 60, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Spinal wave motion guide arrows (dual up & down mobility)
    $arrowPen = New-Object System.Drawing.Pen (HexColor "8B5CF6"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "8B5CF6")
    DrawArcArrow $g $arrowPen $arrowBrush 390 380 60 190 70 14
    DrawArcArrow $g $arrowPen $arrowBrush 390 440 60 10 70 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "cat_cow_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 15: Hip Flexor Stretch (Mini Lunge)
# ─────────────────────────────────────────────────────────────────────────────
function Render_hip_flexor_stretch {
    $c = RenderBaseCanvas "F59E0B" "FFFBEB"
    $g = $c.Graphics
    DrawCardHeader $g "Hip Flexor Stretch" "15" "Legs & Hips" "F59E0B"

    # Front bent leg (Right leg forward in gentle split stance)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 390, 480, 470, 540)
    $g.DrawLine($penPants, 470, 540, 460, 670)

    # Rear extended leg (Left leg stepped back, heel off ground)
    $g.DrawLine($penPants, 360, 480, 280, 580)
    $g.DrawLine($penPants, 280, 580, 240, 650)
    $penPants.Dispose()

    # Front planted shoe
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 435, 660, 56, 24)
    $g.DrawEllipse($shoePen, 435, 660, 56, 24)

    # Rear ball-of-foot shoe (heel raised)
    $g.FillEllipse($shoeBrush, 220, 640, 48, 22)
    $g.DrawEllipse($shoePen, 220, 640, 48, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Upright, pelvis tucked under)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "F59E0B")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(340, 310, 440, 310)
    $torsoPath.AddLine(440, 310, 410, 485)
    $torsoPath.AddLine(410, 485, 350, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Hands resting on hips
    $penArm = New-Object System.Drawing.Pen (HexColor "F59E0B"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 345, 320, 320, 390)
    $g.DrawLine($penArm, 320, 390, 360, 430)
    $g.DrawLine($penArm, 435, 320, 460, 390)
    $g.DrawLine($penArm, 460, 390, 420, 430)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 376, 265, 28, 46)
    $g.FillEllipse($skinBrush, 352, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 352, 188, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Hip flexor stretch arrow (pressing pelvis forward)
    $arrowPen = New-Object System.Drawing.Pen (HexColor "F59E0B"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "F59E0B")
    DrawMotionArrow $g $arrowPen $arrowBrush 325 470 380 470 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "hip_flexor_stretch"
}

Write-Output "Batch 3 (11-15) rendered."

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 16: Gentle Standing Back Stretch (Forward Fold)
# ─────────────────────────────────────────────────────────────────────────────
function Render_gentle_standing_back_stretch {
    $c = RenderBaseCanvas "06B6D4" "ECFEFF"
    $g = $c.Graphics
    DrawCardHeader $g "Standing Back Stretch" "16" "Back & Posture" "06B6D4"

    # Legs & Pants (Standing, knees generously bent)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 440, 430, 460, 530)
    $g.DrawLine($penPants, 460, 530, 440, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 415, 660, 54, 24)
    $g.DrawEllipse($shoePen, 415, 660, 54, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Draped forward in relaxing fold)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "06B6D4")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(440, 430, 410, 490)
    $torsoPath.AddBezier(410, 490, 350, 480, 310, 440, 310, 370)
    $torsoPath.AddLine(310, 370, 360, 350)
    $torsoPath.AddBezier(360, 350, 380, 400, 410, 420, 440, 430)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms hanging loosely toward floor
    $penArm = New-Object System.Drawing.Pen (HexColor "06B6D4"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 320, 380, 305, 530)
    $penArm.Dispose()

    # Head & Neck (Relaxed downward towards knees)
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 320, 340, 24, 34)
    $g.FillEllipse($skinBrush, 300, 270, 72, 78)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 300, 268, 72, 58, 200, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Decompression wave / relaxation ripples
    $glowPen = New-Object System.Drawing.Pen (HexColor "06B6D4" 160), 4.0
    $g.DrawArc($glowPen, 330, 400, 60, 60, 200, 120)
    $g.DrawArc($glowPen, 345, 385, 90, 90, 200, 120)
    $glowPen.Dispose()

    SaveCanvas $c "gentle_standing_back_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 17: Shoulder Cross-Body Stretch
# ─────────────────────────────────────────────────────────────────────────────
function Render_shoulder_cross_body_stretch {
    $c = RenderBaseCanvas "EC4899" "FDF2F8"
    $g = $c.Graphics
    DrawCardHeader $g "Shoulder Cross-Body Stretch" "17" "Neck & Shoulder" "EC4899"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 365, 480, 360, 670)
    $g.DrawLine($penPants, 435, 480, 440, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 330, 660, 52, 24)
    $g.DrawEllipse($shoePen, 330, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 420, 660, 52, 24)
    $g.DrawEllipse($shoePen, 420, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Rose Pink Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "EC4899")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 310, 450, 310)
    $torsoPath.AddLine(450, 310, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Right Arm crossing horizontally across chest
    $penArm = New-Object System.Drawing.Pen (HexColor "EC4899"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 440, 330, 310, 350)

    # Left Forearm hooked vertically under right arm pressing it to chest
    $g.DrawLine($penArm, 350, 410, 350, 320)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 265, 28, 46)
    $g.FillEllipse($skinBrush, 362, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 188, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Posterior deltoid stretch highlight & pull arrow
    $arrowPen = New-Object System.Drawing.Pen (HexColor "EC4899"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "EC4899")
    DrawMotionArrow $g $arrowPen $arrowBrush 320 375 375 375 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "shoulder_cross_body_stretch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 18: Walking Break
# ─────────────────────────────────────────────────────────────────────────────
function Render_walking {
    $c = RenderBaseCanvas "10B981" "ECFDF5"
    $g = $c.Graphics
    DrawCardHeader $g "Walking Break" "18" "Light Cardio" "10B981"

    # Forward Stride Legs
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Front leg stepping forward heel strike
    $g.DrawLine($penPants, 410, 470, 490, 560)
    $g.DrawLine($penPants, 490, 560, 520, 660)
    # Rear leg trailing pushing off toe
    $g.DrawLine($penPants, 370, 470, 320, 560)
    $g.DrawLine($penPants, 320, 560, 270, 650)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    # Front shoe landing on heel
    $g.FillEllipse($shoeBrush, 495, 655, 54, 24)
    $g.DrawEllipse($shoePen, 495, 655, 54, 24)
    # Rear shoe pushing off toe
    $g.FillEllipse($shoeBrush, 250, 640, 50, 22)
    $g.DrawEllipse($shoePen, 250, 640, 50, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Dynamic upright stride)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "10B981")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(360, 290, 460, 290)
    $torsoPath.AddLine(460, 290, 430, 475)
    $torsoPath.AddLine(430, 475, 360, 475)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Reciprocal Arm Swing
    $penArm = New-Object System.Drawing.Pen (HexColor "10B981"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Left Arm swinging forward
    $g.DrawLine($penArm, 360, 310, 300, 380)
    # Right Arm swinging back
    $g.DrawLine($penArm, 460, 310, 520, 380)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 396, 245, 28, 46)
    $g.FillEllipse($skinBrush, 372, 170, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 372, 168, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Walking speed / motion trails
    $trailPen = New-Object System.Drawing.Pen (HexColor "10B981" 160), 4.0
    $trailPen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
    $g.DrawLine($trailPen, 180, 670, 250, 670)
    $g.DrawLine($trailPen, 160, 640, 230, 640)
    $trailPen.Dispose()

    SaveCanvas $c "walking"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 19: Walking in Place with Arm Swings
# ─────────────────────────────────────────────────────────────────────────────
function Render_walking_in_place_arm_swings {
    $c = RenderBaseCanvas "3B82F6" "EFF6FF"
    $g = $c.Graphics
    DrawCardHeader $g "Walking with Arm Swings" "19" "Light Cardio" "3B82F6"

    # Legs & Pants (Stepping rhythm in place)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 360, 670)
    # Right knee slightly lifted
    $g.DrawLine($penPants, 430, 480, 450, 560)
    $g.DrawLine($penPants, 450, 560, 440, 640)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 330, 660, 52, 24)
    $g.DrawEllipse($shoePen, 330, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 415, 630, 52, 24)
    $g.DrawEllipse($shoePen, 415, 630, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Blue Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 290, 450, 290)
    $torsoPath.AddLine(450, 290, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Deliberate Large Arm Swings
    $penArm = New-Object System.Drawing.Pen (HexColor "3B82F6"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Left arm swinging far forward
    $g.DrawLine($penArm, 350, 310, 270, 380)
    # Right arm swinging far back
    $g.DrawLine($penArm, 450, 310, 530, 380)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 245, 28, 46)
    $g.FillEllipse($skinBrush, 362, 170, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 168, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Pendulum arm swing arcs
    $arrowPen = New-Object System.Drawing.Pen (HexColor "3B82F6"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6")
    DrawArcArrow $g $arrowPen $arrowBrush 270 380 40 120 100 14
    DrawArcArrow $g $arrowPen $arrowBrush 530 380 40 300 100 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "walking_in_place_arm_swings"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 20: Side Steps
# ─────────────────────────────────────────────────────────────────────────────
function Render_side_steps {
    $c = RenderBaseCanvas "14B8A6" "F0FDFA"
    $g = $c.Graphics
    DrawCardHeader $g "Side Steps" "20" "Light Cardio" "14B8A6"

    # Legs & Pants (Athletic wide side-step)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 290, 660)
    $g.DrawLine($penPants, 430, 480, 510, 660)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 260, 650, 56, 24)
    $g.DrawEllipse($shoePen, 260, 650, 56, 24)
    $g.FillEllipse($shoeBrush, 485, 650, 56, 24)
    $g.DrawEllipse($shoePen, 485, 650, 56, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Slight athletic bend)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "14B8A6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 310, 450, 310)
    $torsoPath.AddLine(450, 310, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (Together at chest in rhythmic clap)
    $penArm = New-Object System.Drawing.Pen (HexColor "14B8A6"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 350, 320, 385, 390)
    $g.DrawLine($penArm, 450, 320, 415, 390)
    $penArm.Dispose()

    # Hands clapping
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillEllipse($skinBrush, 385, 375, 30, 30)

    # Head
    $g.FillRectangle($skinBrush, 386, 265, 28, 46)
    $g.FillEllipse($skinBrush, 362, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 188, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Lateral double-headed directional arrows on floor
    $arrowPen = New-Object System.Drawing.Pen (HexColor "14B8A6"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "14B8A6")
    DrawMotionArrow $g $arrowPen $arrowBrush 370 710 240 710 15
    DrawMotionArrow $g $arrowPen $arrowBrush 430 710 560 710 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "side_steps"
}

Write-Output "Batch 4 (16-20) rendered."

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 21: Gentle Knee Raises
# ─────────────────────────────────────────────────────────────────────────────
function Render_gentle_knee_raises {
    $c = RenderBaseCanvas "0EA5E9" "F0F9FF"
    $g = $c.Graphics
    DrawCardHeader $g "Gentle Knee Raises" "21" "Legs & Hips" "0EA5E9"

    # Standing Leg (Planted straight)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 365, 670)

    # Raised Leg (Left knee pulled up smooth and controlled)
    $g.DrawLine($penPants, 430, 480, 500, 450)
    $g.DrawLine($penPants, 500, 450, 490, 550)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    # Planted shoe
    $g.FillEllipse($shoeBrush, 335, 660, 54, 24)
    $g.DrawEllipse($shoePen, 335, 660, 54, 24)
    # Raised shoe
    $g.FillEllipse($shoeBrush, 465, 540, 50, 22)
    $g.DrawEllipse($shoePen, 465, 540, 50, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Sky Blue Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "0EA5E9")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 300, 450, 300)
    $torsoPath.AddLine(450, 300, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (Balanced at sides / lightly bent)
    $penArm = New-Object System.Drawing.Pen (HexColor "0EA5E9"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 350, 315, 320, 420)
    $g.DrawLine($penArm, 450, 315, 480, 420)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 255, 28, 46)
    $g.FillEllipse($skinBrush, 362, 180, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 178, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Vertical knee raise vector arrow
    $arrowPen = New-Object System.Drawing.Pen (HexColor "0EA5E9"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "0EA5E9")
    DrawMotionArrow $g $arrowPen $arrowBrush 535 520 535 430 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "gentle_knee_raises"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 22: Step Touch
# ─────────────────────────────────────────────────────────────────────────────
function Render_step_touch {
    $c = RenderBaseCanvas "D946EF" "FDF4FF"
    $g = $c.Graphics
    DrawCardHeader $g "Step Touch" "22" "Light Cardio" "D946EF"

    # Legs & Pants (Stepped right, left toe tapping beside right heel)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Right leg planted
    $g.DrawLine($penPants, 410, 480, 450, 670)
    # Left leg tapping toe lightly beside
    $g.DrawLine($penPants, 370, 480, 390, 660)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    # Right planted shoe
    $g.FillEllipse($shoeBrush, 430, 660, 54, 24)
    $g.DrawEllipse($shoePen, 430, 660, 54, 24)
    # Left toe tap shoe (tilted up on toe)
    $g.FillEllipse($shoeBrush, 375, 650, 44, 22)
    $g.DrawEllipse($shoePen, 375, 650, 44, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Magenta Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "D946EF")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 300, 450, 300)
    $torsoPath.AddLine(450, 300, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (Bouncing rhythmically at sides)
    $penArm = New-Object System.Drawing.Pen (HexColor "D946EF"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 350, 315, 310, 390)
    $g.DrawLine($penArm, 310, 390, 340, 430)
    $g.DrawLine($penArm, 450, 315, 490, 390)
    $g.DrawLine($penArm, 490, 390, 460, 430)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 255, 28, 46)
    $g.FillEllipse($skinBrush, 362, 180, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 178, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Tap bounce rhythm arc
    $arrowPen = New-Object System.Drawing.Pen (HexColor "D946EF"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "D946EF")
    DrawArcArrow $g $arrowPen $arrowBrush 380 660 30 200 120 12
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "step_touch"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 23: Heel-to-Toe Walking
# ─────────────────────────────────────────────────────────────────────────────
function Render_heel_to_toe_walking {
    $c = RenderBaseCanvas "0EA5E9" "F0F9FF"
    $g = $c.Graphics
    DrawCardHeader $g "Heel-to-Toe Walking" "23" "Full-Body" "0EA5E9"

    # Straight balance trail line on floor
    $linePen = New-Object System.Drawing.Pen (HexColor "0EA5E9" 140), 6.0
    $linePen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
    $g.DrawLine($linePen, 200, 680, 600, 680)
    $linePen.Dispose()

    # Legs & Pants (Right heel placed directly touching left toes!)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Left rear leg
    $g.DrawLine($penPants, 380, 480, 360, 670)
    # Right front leg
    $g.DrawLine($penPants, 420, 480, 440, 670)
    $penPants.Dispose()

    # Shoes (Right heel directly in front touching left toe!)
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 335, 665, 52, 22)
    $g.DrawEllipse($shoePen, 335, 665, 52, 22)
    $g.FillEllipse($shoeBrush, 415, 665, 52, 22)
    $g.DrawEllipse($shoePen, 415, 665, 52, 22)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Focused balance posture)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "0EA5E9")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(360, 300, 440, 300)
    $torsoPath.AddLine(440, 300, 430, 485)
    $torsoPath.AddLine(430, 485, 370, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms outstretched sideways for tightrope balance!
    $penArm = New-Object System.Drawing.Pen (HexColor "0EA5E9"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 360, 320, 250, 320)
    $g.DrawLine($penArm, 440, 320, 550, 320)
    $penArm.Dispose()

    # Hands
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillEllipse($skinBrush, 235, 310, 22, 22)
    $g.FillEllipse($skinBrush, 545, 310, 22, 22)

    # Head looking forward with focus
    $g.FillRectangle($skinBrush, 386, 255, 28, 46)
    $g.FillEllipse($skinBrush, 362, 180, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 178, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Forward direction arrow along line
    $arrowPen = New-Object System.Drawing.Pen (HexColor "0EA5E9"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "0EA5E9")
    DrawMotionArrow $g $arrowPen $arrowBrush 480 680 540 680 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "heel_to_toe_walking"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 24: Sit-to-Stand
# ─────────────────────────────────────────────────────────────────────────────
function Render_sit_to_stand {
    $c = RenderBaseCanvas "D946EF" "FDF4FF"
    $g = $c.Graphics
    DrawCardHeader $g "Sit-to-Stand" "24" "Seated" "D946EF"

    # Minimalist chair silhouette behind
    $chairPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 148, 163, 184)), 10.0
    $chairPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $chairPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($chairPen, 310, 420, 310, 550)
    $g.DrawLine($chairPen, 300, 550, 420, 550)
    $g.DrawLine($chairPen, 320, 550, 315, 680)
    $chairPen.Dispose()

    # Legs & Pants (Rising out of chair: hips hinged, knees at 110 deg)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Thigh rising at 35 degree angle
    $g.DrawLine($penPants, 350, 490, 430, 440)
    # Shin to floor
    $g.DrawLine($penPants, 430, 440, 440, 660)
    $penPants.Dispose()

    # Shoes planted on floor
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 415, 655, 56, 24)
    $g.DrawEllipse($shoePen, 415, 655, 56, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Leaning slightly forward as rising)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "D946EF")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 490, 420, 440)
    $torsoPath.AddLine(420, 440, 470, 290)
    $torsoPath.AddLine(470, 290, 410, 280)
    $torsoPath.AddLine(410, 280, 350, 490)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms reached forward for counterbalance
    $penArm = New-Object System.Drawing.Pen (HexColor "D946EF"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 440, 300, 540, 310)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 440, 245, 26, 42)
    $g.FillEllipse($skinBrush, 430, 175, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 430, 173, 76, 65, 160, 190)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Upward rising motion arrows from chair
    $arrowPen = New-Object System.Drawing.Pen (HexColor "D946EF"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "D946EF")
    DrawMotionArrow $g $arrowPen $arrowBrush 310 500 340 400 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "sit_to_stand"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 25: Wall Push-Ups
# ─────────────────────────────────────────────────────────────────────────────
function Render_wall_push_ups {
    $c = RenderBaseCanvas "EF4444" "FEF2F2"
    $g = $c.Graphics
    DrawCardHeader $g "Wall Push-Ups" "25" "Arms & Wrists" "EF4444"

    # Wall on right side
    $wallBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 226, 232, 240))
    $g.FillRectangle($wallBrush, 550, 160, 40, 520)
    $wallBrush.Dispose()
    $wallPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 148, 163, 184)), 3.0
    $g.DrawRectangle($wallPen, 550, 160, 40, 520)
    $wallPen.Dispose()

    # Legs & Pants (In straight plank line at 65 degree angle to floor)
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 390, 440, 270, 660)
    $penPants.Dispose()

    # Shoes (Heels raised slightly pushing off floor)
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 245, 650, 52, 24)
    $g.DrawEllipse($shoePen, 245, 650, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Aligned in straight plank)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "EF4444")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(390, 440, 480, 280)
    $torsoPath.AddLine(480, 280, 440, 260)
    $torsoPath.AddLine(440, 260, 350, 420)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (Bent at 90 deg pushing against wall)
    $penArm = New-Object System.Drawing.Pen (HexColor "EF4444"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Upper arm
    $g.DrawLine($penArm, 460, 290, 500, 340)
    # Forearm to wall
    $g.DrawLine($penArm, 500, 340, 550, 320)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 455, 230, 26, 38)
    $g.FillEllipse($skinBrush, 450, 160, 76, 82)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 450, 158, 76, 60, 160, 190)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Push force resistance arrows at palms
    $arrowPen = New-Object System.Drawing.Pen (HexColor "EF4444"), 5.0
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "EF4444")
    DrawMotionArrow $g $arrowPen $arrowBrush 530 360 480 370 14
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "wall_push_ups"
}

Write-Output "Batch 5 (21-25) rendered."

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 26: Breathing Reset
# ─────────────────────────────────────────────────────────────────────────────
function Render_breathing {
    $c = RenderBaseCanvas "A855F7" "F5F3FF"
    $g = $c.Graphics
    DrawCardHeader $g "Breathing Reset" "26" "Wellness Reset" "A855F7"

    # Peaceful concentric breath ripple rings
    $ringPen = New-Object System.Drawing.Pen (HexColor "A855F7" 120), 4.0
    $ringPen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
    $g.DrawEllipse($ringPen, 260, 260, 280, 280)
    $g.DrawEllipse($ringPen, 200, 200, 400, 400)
    $g.DrawEllipse($ringPen, 140, 140, 520, 520)
    $ringPen.Dispose()

    # Seated cross-legged meditation pose
    $penPants = New-Object System.Drawing.Pen $cPants, 34.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Folded crossed legs
    $g.DrawLine($penPants, 330, 560, 470, 560)
    $g.DrawLine($penPants, 300, 530, 500, 530)
    $penPants.Dispose()

    # Torso (Serene upright violet jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "A855F7")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(355, 340, 445, 340)
    $torsoPath.AddLine(445, 340, 435, 520)
    $torsoPath.AddLine(435, 520, 365, 520)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms (Hands resting gently on knees in chin mudra)
    $penArm = New-Object System.Drawing.Pen (HexColor "A855F7"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 355, 360, 310, 460)
    $g.DrawLine($penArm, 310, 460, 320, 520)
    $g.DrawLine($penArm, 445, 360, 490, 460)
    $g.DrawLine($penArm, 490, 460, 480, 520)
    $penArm.Dispose()

    # Head
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 295, 28, 48)
    $g.FillEllipse($skinBrush, 362, 220, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 218, 76, 65, 180, 180)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Expanding diaphragm / breath glow
    $glowBrush = New-Object System.Drawing.SolidBrush (HexColor "A855F7" 70)
    $g.FillEllipse($glowBrush, 365, 390, 70, 70)
    $glowBrush.Dispose()

    SaveCanvas $c "breathing"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 27: Eye Rest (20-20-20)
# ─────────────────────────────────────────────────────────────────────────────
function Render_eye_rest {
    $c = RenderBaseCanvas "06B6D4" "ECFEFF"
    $g = $c.Graphics
    DrawCardHeader $g "Eye Rest (20-20-20)" "27" "Wellness Reset" "06B6D4"

    # Distant horizon target (20 feet focus point)
    $targetPen = New-Object System.Drawing.Pen (HexColor "06B6D4"), 4.0
    $g.DrawEllipse($targetPen, 540, 320, 90, 90)
    $g.DrawEllipse($targetPen, 565, 345, 40, 40)
    $targetPen.Dispose()
    $targetCenter = New-Object System.Drawing.SolidBrush (HexColor "06B6D4")
    $g.FillEllipse($targetCenter, 577, 357, 16, 16)
    $targetCenter.Dispose()

    # Distance beam lines extending to target
    $beamPen = New-Object System.Drawing.Pen (HexColor "06B6D4" 160), 3.0
    $beamPen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
    $g.DrawLine($beamPen, 380, 340, 540, 365)
    $g.DrawLine($beamPen, 380, 370, 540, 365)
    $beamPen.Dispose()

    # "20 FT" distance badge
    $badgeBrush = New-Object System.Drawing.SolidBrush (HexColor "06B6D4" 40)
    DrawRoundedRect $g $badgeBrush 530 430 110 36 12
    $badgeBrush.Dispose()
    $fontFt = New-Object System.Drawing.Font("Arial", 13, [System.Drawing.FontStyle]::Bold)
    $ftBrush = New-Object System.Drawing.SolidBrush (HexColor "06B6D4")
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString("20 FEET", $fontFt, $ftBrush, (New-Object System.Drawing.RectangleF(530, 430, 110, 36)), $sf)
    $fontFt.Dispose()
    $ftBrush.Dispose()
    $sf.Dispose()

    # Stylized profile figure looking into distance
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillEllipse($skinBrush, 240, 270, 110, 120)
    # Nose profile
    $g.FillEllipse($skinBrush, 335, 325, 26, 26)

    # Hair profile
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 220, 260, 120, 110, 150, 180)
    $hairBrush.Dispose()

    # Eye icon in profile looking relaxed forward
    $eyePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 30, 27, 75)), 5.0
    $g.DrawArc($eyePen, 310, 320, 34, 22, 10, 160)
    $eyePen.Dispose()

    # Neck & Torso in profile
    $g.FillRectangle($skinBrush, 270, 380, 44, 70)
    $skinBrush.Dispose()

    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "06B6D4")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(250, 440, 360, 440)
    $torsoPath.AddLine(360, 440, 380, 670)
    $torsoPath.AddLine(380, 670, 220, 670)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    SaveCanvas $c "eye_rest"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 28: Hydration Break
# ─────────────────────────────────────────────────────────────────────────────
function Render_hydration {
    $c = RenderBaseCanvas "3B82F6" "EFF6FF"
    $g = $c.Graphics
    DrawCardHeader $g "Hydration Break" "28" "Wellness Reset" "3B82F6"

    # Legs & Pants
    $penPants = New-Object System.Drawing.Pen $cPants, 32.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penPants, 370, 480, 365, 670)
    $g.DrawLine($penPants, 430, 480, 435, 670)
    $penPants.Dispose()

    # Shoes
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 335, 660, 52, 24)
    $g.DrawEllipse($shoePen, 335, 660, 52, 24)
    $g.FillEllipse($shoeBrush, 415, 660, 52, 24)
    $g.DrawEllipse($shoePen, 415, 660, 52, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Blue Jersey)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(350, 310, 450, 310)
    $torsoPath.AddLine(450, 310, 435, 485)
    $torsoPath.AddLine(435, 485, 365, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Head tilted slightly back drinking
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 386, 260, 28, 48)
    $g.FillEllipse($skinBrush, 362, 185, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 362, 183, 76, 65, 170, 190)
    $hairBrush.Dispose()

    # Arm holding water glass / bottle up to lips
    $penArm = New-Object System.Drawing.Pen (HexColor "3B82F6"), 24.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 440, 320, 470, 390)
    $g.DrawLine($penArm, 470, 390, 415, 255)
    $penArm.Dispose()

    # Modern water bottle / tumbler
    $bottleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(230, 224, 242, 254))
    $bottlePen = New-Object System.Drawing.Pen (HexColor "3B82F6"), 3.0
    $g.FillRectangle($bottleBrush, 400, 205, 32, 60)
    $g.DrawRectangle($bottlePen, 400, 205, 32, 60)
    $bottleBrush.Dispose()
    $bottlePen.Dispose()

    # Water level inside
    $waterBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6" 160)
    $g.FillRectangle($waterBrush, 403, 225, 26, 38)
    $waterBrush.Dispose()

    # Refreshing water drops and sparkle symbols
    $dropBrush = New-Object System.Drawing.SolidBrush (HexColor "3B82F6" 200)
    $g.FillEllipse($dropBrush, 470, 210, 14, 18)
    $g.FillEllipse($dropBrush, 340, 230, 12, 16)
    $g.FillEllipse($dropBrush, 480, 280, 10, 14)
    $dropBrush.Dispose()
    $skinBrush.Dispose()

    SaveCanvas $c "hydration"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXERCISE 29: Squats
# ─────────────────────────────────────────────────────────────────────────────
function Render_squats {
    $c = RenderBaseCanvas "EF4444" "FFF1F2"
    $g = $c.Graphics
    DrawCardHeader $g "Bodyweight Squats" "29" "Full-Body" "EF4444"

    # Deep squat legs (thighs approaching parallel to floor!)
    $penPants = New-Object System.Drawing.Pen $cPants, 34.0
    $penPants.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penPants.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    # Thighs angled back
    $g.DrawLine($penPants, 330, 470, 460, 470)
    # Shins to floor
    $g.DrawLine($penPants, 460, 470, 440, 660)
    $penPants.Dispose()

    # Shoes firmly planted
    $shoeBrush = New-Object System.Drawing.SolidBrush $cShoe
    $shoePen = New-Object System.Drawing.Pen $cShoeSole, 3.0
    $g.FillEllipse($shoeBrush, 415, 655, 56, 24)
    $g.DrawEllipse($shoePen, 415, 655, 56, 24)
    $shoeBrush.Dispose()
    $shoePen.Dispose()

    # Torso (Hinged at 45 deg, chest proud)
    $torsoBrush = New-Object System.Drawing.SolidBrush (HexColor "EF4444")
    $torsoPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $torsoPath.AddLine(330, 470, 410, 310)
    $torsoPath.AddLine(410, 310, 470, 325)
    $torsoPath.AddLine(470, 325, 410, 485)
    $torsoPath.CloseFigure()
    $g.FillPath($torsoBrush, $torsoPath)
    $torsoBrush.Dispose()
    $torsoPath.Dispose()

    # Arms reached forward horizontally for counterbalance
    $penArm = New-Object System.Drawing.Pen (HexColor "EF4444"), 26.0
    $penArm.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $penArm.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($penArm, 440, 320, 560, 320)
    $penArm.Dispose()

    # Head looking forward
    $skinBrush = New-Object System.Drawing.SolidBrush $cSkin
    $g.FillRectangle($skinBrush, 420, 260, 26, 42)
    $g.FillEllipse($skinBrush, 405, 190, 76, 85)
    $hairBrush = New-Object System.Drawing.SolidBrush $cHair
    $g.FillPie($hairBrush, 405, 188, 76, 65, 170, 190)
    $hairBrush.Dispose()
    $skinBrush.Dispose()

    # Squat cycle motion arrows (down and up)
    $arrowPen = New-Object System.Drawing.Pen (HexColor "EF4444"), 5.5
    $arrowBrush = New-Object System.Drawing.SolidBrush (HexColor "EF4444")
    DrawMotionArrow $g $arrowPen $arrowBrush 280 430 280 510 15
    DrawMotionArrow $g $arrowPen $arrowBrush 310 510 310 430 15
    $arrowPen.Dispose()
    $arrowBrush.Dispose()

    SaveCanvas $c "squats"
}

# ─────────────────────────────────────────────────────────────────────────────
# EXECUTE ALL 29 RENDERS
# ─────────────────────────────────────────────────────────────────────────────
Render_neck_side_stretch
Render_shoulder_rolls
Render_standing_stretch
Render_standing_calf_raises
Render_seated_torso_twist
Render_wrist_finger_stretches
Render_ankle_circles
Render_standing_side_stretch
Render_marching_in_place
Render_standing_back_extension
Render_standing_hamstring_stretch
Render_chest_opener
Render_standing_quadriceps_stretch
Render_cat_cow_stretch
Render_hip_flexor_stretch
Render_gentle_standing_back_stretch
Render_shoulder_cross_body_stretch
Render_walking
Render_walking_in_place_arm_swings
Render_side_steps
Render_gentle_knee_raises
Render_step_touch
Render_heel_to_toe_walking
Render_sit_to_stand
Render_wall_push_ups
Render_breathing
Render_eye_rest
Render_hydration
Render_squats

Write-Output "ALL 29 HIGH-RES EXERCISE VISUALS RENDERED SUCCESSFULLY!"
