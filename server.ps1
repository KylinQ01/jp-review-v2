param([int]$Port = 8765)

# 蓝染日课 - zero-dependency local static server (Windows PowerShell 5.1+ / PowerShell 7+)
# Uses TcpListener on loopback only, so it needs neither Python nor admin rights.

$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$url = "http://localhost:$Port/"

$mime = @{
  '.html'        = 'text/html; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.js'          = 'application/javascript; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.png'         = 'image/png'
  '.jpg'         = 'image/jpeg'
  '.jpeg'        = 'image/jpeg'
  '.gif'         = 'image/gif'
  '.svg'         = 'image/svg+xml'
  '.ico'         = 'image/x-icon'
  '.txt'         = 'text/plain; charset=utf-8'
  '.md'          = 'text/plain; charset=utf-8'
}

try {
  $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
  $listener.Start()
} catch {
  # Port may already be served by a previous run of this script: just open the page.
  $running = $false
  try {
    $probe = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
    $running = ($probe.StatusCode -eq 200)
  } catch { }
  if ($running) {
    Write-Host "Server already running at $url"
    try { Start-Process $url } catch { }
    exit 0
  }
  Write-Host "ERROR: cannot listen on $url"
  Write-Host $_.Exception.Message
  exit 1
}

function Send-Response {
  param($Stream, [int]$Code, [string]$ContentType, [byte[]]$Body, [bool]$HeadOnly)
  $reason = 'OK'
  if ($Code -eq 403) { $reason = 'Forbidden' }
  elseif ($Code -eq 404) { $reason = 'Not Found' }
  elseif ($Code -eq 405) { $reason = 'Method Not Allowed' }
  elseif ($Code -eq 400) { $reason = 'Bad Request' }
  if ($null -eq $Body) { $Body = [byte[]]@() }
  $head = "HTTP/1.1 $Code $reason`r`n" +
          "Content-Type: $ContentType`r`n" +
          "Content-Length: $($Body.Length)`r`n" +
          "Cache-Control: no-cache`r`n" +
          "X-Content-Type-Options: nosniff`r`n" +
          "Connection: close`r`n`r`n"
  $headBytes = [Text.Encoding]::ASCII.GetBytes($head)
  $Stream.Write($headBytes, 0, $headBytes.Length)
  if (-not $HeadOnly -and $Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
  $Stream.Flush()
}

Write-Host "=========================================="
Write-Host "  Aoi Ran Nikki - local server is running"
Write-Host "  URL : $url"
Write-Host "  Root: $root"
Write-Host "  Close this window or press Ctrl+C to stop."
Write-Host "=========================================="
try { Start-Process $url } catch { }

$rootPrefix = $root.TrimEnd('\') + '\'

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000
      $client.SendTimeout = 3000
      $stream = $client.GetStream()
      # Browsers often open speculative connections that send nothing; do not block the queue on them.
      $waitUntil = [DateTime]::UtcNow.AddMilliseconds(500)
      while (-not $stream.DataAvailable -and [DateTime]::UtcNow -lt $waitUntil) {
        Start-Sleep -Milliseconds 10
      }
      if (-not $stream.DataAvailable) { continue }
      $reader = New-Object System.IO.StreamReader($stream, [Text.Encoding]::ASCII, $false, 4096, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrEmpty($requestLine)) { continue }
      while ($true) {
        $headerLine = $reader.ReadLine()
        if ($null -eq $headerLine -or $headerLine -eq '') { break }
      }

      $parts = $requestLine.Split(' ')
      if ($parts.Length -lt 2) {
        Send-Response $stream 400 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Bad Request')) $false
        continue
      }
      $method = $parts[0].ToUpperInvariant()
      $target = $parts[1]
      $headOnly = ($method -eq 'HEAD')
      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        Send-Response $stream 405 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Method Not Allowed')) $false
        continue
      }

      $cut = $target.IndexOfAny([char[]]@('?', '#'))
      if ($cut -ge 0) { $target = $target.Substring(0, $cut) }
      try { $decoded = [Uri]::UnescapeDataString($target) } catch {
        Send-Response $stream 400 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Bad Request')) $headOnly
        continue
      }
      if ($decoded -eq '' -or $decoded -eq '/') { $decoded = '/index.html' }
      if ($decoded.EndsWith('/')) { $decoded += 'index.html' }

      $rel = $decoded.TrimStart('/').Replace('/', '\')
      $full = [IO.Path]::GetFullPath((Join-Path $root $rel))
      if (-not $full.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase)) {
        Send-Response $stream 403 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Forbidden')) $headOnly
        continue
      }
      if (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
        Send-Response $stream 404 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Not Found')) $headOnly
        continue
      }

      $ext = [IO.Path]::GetExtension($full).ToLowerInvariant()
      $contentType = 'application/octet-stream'
      if ($mime.ContainsKey($ext)) { $contentType = $mime[$ext] }
      $bytes = [IO.File]::ReadAllBytes($full)
      Send-Response $stream 200 $contentType $bytes $headOnly
    } catch {
      # One broken connection must never stop the server.
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}