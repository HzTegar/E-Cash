Add-Type -AssemblyName System.Drawing

Add-Type -TypeDefinition @"

using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;

public static class IconPainter
{
    public static void Draw(string path, int size, bool maskable)
    {
        using (var bmp = new Bitmap(size, size))
        using (var g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;

            var top = Color.FromArgb(0xFF, 0x38, 0xBD, 0xF8);   // brand
            var bottom = Color.FromArgb(0xFF, 0x0E, 0xA5, 0xE9); // brand-strong

            using (var shape = new GraphicsPath())
            {
                if (maskable)
                {
                    shape.AddRectangle(new Rectangle(0, 0, size, size));
                }
                else
                {
                    float r = size * 0.22f;
                    float d = r * 2;
                    shape.AddArc(0, 0, d, d, 180, 90);
                    shape.AddArc(size - d, 0, d, d, 270, 90);
                    shape.AddArc(size - d, size - d, d, d, 0, 90);
                    shape.AddArc(0, size - d, d, d, 90, 90);
                    shape.CloseFigure();
                }

                var rect = new Rectangle(0, 0, size, size);
                using (var brush = new LinearGradientBrush(rect, top, bottom, LinearGradientMode.Vertical))
                {
                    g.FillPath(brush, shape);
                }
                g.SetClip(shape);
            }

            float safe = maskable ? 0.68f : 0.94f;
            float contentSize = size * safe;
            float contentX = (size - contentSize) / 2f;
            var contentRect = new RectangleF(contentX, contentX, contentSize, contentSize);

            using (var white = new SolidBrush(Color.White))
            {
                var letterFont = new Font("Segoe UI", size * 0.46f, FontStyle.Bold, GraphicsUnit.Pixel);
                var smallFont = new Font("Segoe UI", size * 0.115f, FontStyle.Bold, GraphicsUnit.Pixel);

                var letterSize = Measure(g, "E", letterFont);
                var smallSize = Measure(g, "CASH", smallFont);

                float totalH = letterSize.Height + smallSize.Height + size * 0.02f;
                float letterY = contentRect.Top + (contentRect.Height - totalH) / 2f;
                float smallY = letterY + letterSize.Height + size * 0.02f;

                var center = new StringFormat
                {
                    Alignment = StringAlignment.Center,
                    LineAlignment = StringAlignment.Center
                };

                g.DrawString("E", letterFont, white, new RectangleF(contentX, letterY, contentSize, letterSize.Height), center);
                g.DrawString("CASH", smallFont, white, new RectangleF(contentX, smallY, contentSize, smallSize.Height), center);

                letterFont.Dispose();
                smallFont.Dispose();
            }

            bmp.Save(path, System.Drawing.Imaging.ImageFormat.Png);
        }
    }

    private static SizeF Measure(Graphics g, string text, Font font)
    {
        return g.MeasureString(text, font, new PointF(0, 0), StringFormat.GenericTypographic);
    }
}
"@ -ReferencedAssemblies 'System.Drawing.dll', 'System.dll'

$root = Split-Path -Parent $PSScriptRoot
$icons = Join-Path $root "public\icons"
New-Item -ItemType Directory -Force -Path $icons | Out-Null

[IconPainter]::Draw((Join-Path $icons "icon-512.png"), 512, $false)
[IconPainter]::Draw((Join-Path $icons "maskable-512.png"), 512, $true)
[IconPainter]::Draw((Join-Path $icons "icon-192.png"), 192, $false)
[IconPainter]::Draw((Join-Path $icons "apple-touch-icon.png"), 180, $false)

Get-ChildItem $icons | Select-Object Name, Length
