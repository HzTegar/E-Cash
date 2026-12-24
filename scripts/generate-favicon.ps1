Add-Type -AssemblyName System.Drawing

Add-Type -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;

public static class FaviconPainter
{
    public static void DrawPng(string filePath, int size)
    {
        using (var bmp = new Bitmap(size, size))
        using (var g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode      = SmoothingMode.AntiAlias;
            g.TextRenderingHint  = TextRenderingHint.AntiAliasGridFit;

            var top    = Color.FromArgb(0xFF, 0x38, 0xBD, 0xF8);
            var bottom = Color.FromArgb(0xFF, 0x0E, 0xA5, 0xE9);

            float r = size * 0.22f;
            float d = r * 2f;

            using (var shape = new GraphicsPath())
            {
                shape.AddArc(0,        0,        d, d, 180, 90);
                shape.AddArc(size - d, 0,        d, d, 270, 90);
                shape.AddArc(size - d, size - d, d, d, 0,   90);
                shape.AddArc(0,        size - d, d, d, 90,  90);
                shape.CloseFigure();

                using (var brush = new LinearGradientBrush(
                    new Rectangle(0, 0, size, size), top, bottom,
                    LinearGradientMode.Vertical))
                {
                    g.FillPath(brush, shape);
                }
                g.SetClip(shape);
            }

            float contentSize = size * 0.80f;
            float contentX    = (size - contentSize) / 2f;
            var   contentRect = new RectangleF(contentX, contentX, contentSize, contentSize);

            using (var white = new SolidBrush(Color.White))
            using (var letterFont = new Font("Segoe UI", size * 0.52f, FontStyle.Bold, GraphicsUnit.Pixel))
            {
                var fmt = new StringFormat
                {
                    Alignment     = StringAlignment.Center,
                    LineAlignment = StringAlignment.Center
                };
                g.DrawString("E", letterFont, white, contentRect, fmt);
            }

            bmp.Save(filePath, System.Drawing.Imaging.ImageFormat.Png);
        }
    }

    // Write a minimal valid ICO that embeds two PNG frames (32x32 and 16x16).
    public static void WriteIco(string icoPath, string png32Path, string png16Path)
    {
        byte[] png32 = File.ReadAllBytes(png32Path);
        byte[] png16 = File.ReadAllBytes(png16Path);

        using (var ms = new MemoryStream())
        using (var bw = new BinaryWriter(ms))
        {
            // ICONDIR
            bw.Write((short)0);   // reserved
            bw.Write((short)1);   // type: ICO
            bw.Write((short)2);   // count: 2 images

            int headerSize  = 6 + 16 * 2; // ICONDIR + 2 x ICONDIRENTRY
            int offset32    = headerSize;
            int offset16    = headerSize + png32.Length;

            // ICONDIRENTRY for 32x32
            bw.Write((byte)32);   // width
            bw.Write((byte)32);   // height
            bw.Write((byte)0);    // color count
            bw.Write((byte)0);    // reserved
            bw.Write((short)1);   // planes
            bw.Write((short)32);  // bit count
            bw.Write(png32.Length);
            bw.Write(offset32);

            // ICONDIRENTRY for 16x16
            bw.Write((byte)16);
            bw.Write((byte)16);
            bw.Write((byte)0);
            bw.Write((byte)0);
            bw.Write((short)1);
            bw.Write((short)32);
            bw.Write(png16.Length);
            bw.Write(offset16);

            bw.Write(png32);
            bw.Write(png16);

            File.WriteAllBytes(icoPath, ms.ToArray());
        }
    }
}
"@ -ReferencedAssemblies 'System.Drawing.dll', 'System.dll'

$root   = Split-Path -Parent $PSScriptRoot
$tmp    = Join-Path $env:TEMP "ecash-favicon"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

$png32 = Join-Path $tmp "favicon-32.png"
$png16 = Join-Path $tmp "favicon-16.png"
$ico   = Join-Path $root "src\app\favicon.ico"

[FaviconPainter]::DrawPng($png32, 32)
[FaviconPainter]::DrawPng($png16, 16)
[FaviconPainter]::WriteIco($ico, $png32, $png16)

$size = (Get-Item $ico).Length
Write-Host "favicon.ico diperbarui ($size bytes)"
