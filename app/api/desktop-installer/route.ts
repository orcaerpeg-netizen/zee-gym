import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const defaultOrigin = (
    process.env.NEXT_PUBLIC_APP_URL || "https://zee-gym-ten.vercel.app"
  ).replace(/\/+$/, "");
  const fwdHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const fwdProto = req.headers.get("x-forwarded-proto") || "https";
  const cleanOrigin = (
    fwdHost ? `${fwdProto}://${fwdHost}` : req.nextUrl.origin || defaultOrigin
  ).replace(/\/+$/, "");

  const target = req.nextUrl.searchParams.get("target") || "admin";
  const urlPath =
    target === "member"
      ? "/member"
      : target === "card"
      ? "/card"
      : target === "landing"
      ? "/"
      : "/admin";

  const title =
    target === "member"
      ? "ZEE GYM Member QR"
      : target === "card"
      ? "ZEE GYM Smart Card"
      : target === "landing"
      ? "ZEE GYM Fitness Club"
      : "ZEE GYM Executive POS";

  const arabicDesc =
    target === "member"
      ? "بوابة وكارت العضوية والـ QR الشخصي — ZEE GYM"
      : target === "card"
      ? "بطاقة المسح السريع والـ QR الرسمية — ZEE GYM"
      : target === "landing"
      ? "الموقع الرسمي لنادي ZEE GYM — للرجال والسيدات"
      : "منظومة إدارة نادي ZEE GYM والكافيه والمكملات";

  const psScript = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$ws = New-Object -ComObject WScript.Shell
$d = [Environment]::GetFolderPath('Desktop')
$p = [Environment]::GetFolderPath('Programs')

$browser = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
if (-not (Test-Path $browser)) { $browser = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' }
if (-not (Test-Path $browser)) { $browser = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' }
if (-not (Test-Path $browser)) { $browser = 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe' }

$dirApp = Join-Path $env:LOCALAPPDATA 'ZeeGymStandalone'
New-Item -ItemType Directory -Force -Path $dirApp | Out-Null
$icoApp = Join-Path $dirApp 'zee.ico'
try {
  Invoke-WebRequest -Uri '${cleanOrigin}/zee.ico' -OutFile $icoApp -UseBasicParsing
} catch {
  try { Invoke-WebRequest -Uri '${cleanOrigin}/favicon.ico' -OutFile $icoApp -UseBasicParsing } catch {}
}

$title = '${title}'
$url = '${cleanOrigin}${urlPath}'

foreach ($folder in @($d, $p)) {
  $lnk = $ws.CreateShortcut((Join-Path $folder ($title + '.lnk')))
  if ($browser -and (Test-Path $browser)) {
    $lnk.TargetPath = $browser
    $lnk.Arguments = '--app=' + $url + ' --start-maximized'
  } else {
    $lnk.TargetPath = $url
  }
  if (Test-Path $icoApp) { $lnk.IconLocation = $icoApp + ',0' }
  $lnk.Description = '${arabicDesc}'
  $lnk.Save()
}

Write-Host ''
Write-Host '  [OK] تم تثبيت أيقونة ZEE GYM على سطح المكتب وقائمة Start بنجاح!' -ForegroundColor Green
if ($browser -and (Test-Path $browser)) {
  Start-Process $browser -ArgumentList ('--app=' + $url + ' --start-maximized')
}
`;

  const encoded = Buffer.from(psScript, "utf16le").toString("base64");

  const batContent = [
    "@echo off",
    "chcp 65001 >nul",
    "title تثبيت تطبيق ZEE GYM - زي جيم",
    "echo ========================================================",
    "echo   جاري تثبيت أيقونة تطبيق ZEE GYM على سطح المكتب...",
    "echo   Men & Ladies Fitness * Supplements * Cafe Corner",
    "echo   Powered by Orca Tech (01018671000)",
    "echo ========================================================",
    "echo.",
    `powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded}`,
    "echo.",
    "timeout /t 3 >nul",
  ].join("\r\n");

  const filename =
    target === "member"
      ? "Install-ZeeGym-Member.bat"
      : target === "card"
      ? "Install-ZeeGym-Card.bat"
      : target === "landing"
      ? "Install-ZeeGym-App.bat"
      : "Install-ZeeGym-Admin.bat";

  return new NextResponse(batContent, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
