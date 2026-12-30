param(
  [int]$Port = 8765,
  [switch]$NoBrowser,
  [string]$DataDir = ''
)

# 蓝染日课 - zero-dependency local static server + file-backed progress store.
# Windows PowerShell 5.1+ / PowerShell 7+. Uses TcpListener on loopback only.
# Progress data is stored in <project>\local-data\state.json (override with -DataDir).

$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$url = "http://localhost:$Port/"
if ($DataDir) { $dataDirFull = [IO.Path]::GetFullPath($DataDir) } else { $dataDirFull = Join-Path $root 'local-data' }
$stateFile = Join-Path $dataDirFull 'state.json'
$stateTmp = Join-Path $dataDirFull 'state.json.tmp'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$maxBody = 8 * 1024 * 1024

try { [IO.Directory]::CreateDirectory($dataDirFull) | Out-Null } catch { }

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
    if (-not $NoBrowser) { try { Start-Process $url } catch { } }
    exit 0
  }
  Write-Host "ERROR: cannot listen on $url"
  Write-Host $_.Exception.Message
  exit 1
}

function Send-Response {
  param($Stream, [int]$Code, [string]$ContentType, [byte[]]$Body, [bool]$HeadOnly)
  $reason = 'OK'
  if ($Code -eq 400) { $reason = 'Bad Request' }
  elseif ($Code -eq 403) { $reason = 'Forbidden' }
  elseif ($Code -eq 404) { $reason = 'Not Found' }
  elseif ($Code -eq 405) { $reason = 'Method Not Allowed' }
  elseif ($Code -eq 413) { $reason = 'Payload Too Large' }
  elseif ($Code -eq 500) { $reason = 'Internal Server Error' }
  if ($null -eq $Body) { $Body = [byte[]]@() }
  $cache = if ($ContentType -like 'application/json*') { 'no-store' } else { 'no-cache' }
  $head = "HTTP/1.1 $Code $reason`r`n" +
          "Content-Type: $ContentType`r`n" +
          "Content-Length: $($Body.Length)`r`n" +
          "Cache-Control: $cache`r`n" +
          "X-Content-Type-Options: nosniff`r`n" +
          "Connection: close`r`n`r`n"
  $headBytes = [Text.Encoding]::ASCII.GetBytes($head)
  $Stream.Write($headBytes, 0, $headBytes.Length)
  if (-not $HeadOnly -and $Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
  $Stream.Flush()
}

function Send-Json {
  param($Stream, [int]$Code, [string]$Json, [bool]$HeadOnly)
  Send-Response $Stream $Code 'application/json; charset=utf-8' ($utf8.GetBytes($Json)) $HeadOnly
}

Write-Host "=========================================="
Write-Host "  Aoi Ran Nikki - local server is running"
Write-Host "  URL : $url"
Write-Host "  Root: $root"
Write-Host "  Data: $stateFile"
Write-Host "  Close this window or press Ctrl+C to stop."
Write-Host "=========================================="
if (-not $NoBrowser) { try { Start-Process $url } catch { } }

$rootPrefix = $root.TrimEnd('\') + '\'

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 5000
      $client.SendTimeout = 5000
      $stream = $client.GetStream()
      # Browsers often open speculative connections that send nothing; do not block the queue on them.
      $waitUntil = [DateTime]::UtcNow.AddMilliseconds(500)
      while (-not $stream.DataAvailable -and [DateTime]::UtcNow -lt $waitUntil) {
        Start-Sleep -Milliseconds 10
      }
      if (-not $stream.DataAvailable) { continue }

      # Read raw header bytes until CRLFCRLF (works for both PowerShell 5.1 and 7).
      $ms = New-Object System.IO.MemoryStream
      $headerEnd = -1
      while ($true) {
        $b = $stream.ReadByte()
        if ($b -lt 0) { break }
        $ms.WriteByte([byte]$b)
        $len = $ms.Length
        if ($len -gt 65536) { break }
        if ($len -ge 4) {
          $buf = $ms.GetBuffer()
          if ($buf[$len - 4] -eq 13 -and $buf[$len - 3] -eq 10 -and $buf[$len - 2] -eq 13 -and $buf[$len - 1] -eq 10) {
            $headerEnd = $len
            break
          }
        }
      }
      if ($headerEnd -lt 0) { $ms.Dispose(); continue }
      $headText = [Text.Encoding]::ASCII.GetString($ms.GetBuffer(), 0, $headerEnd)
      $ms.Dispose()

      $headLines = $headText -split "`r`n"
      $requestLine = $headLines[0]
      $headers = @{}
      for ($hi = 1; $hi -lt $headLines.Length; $hi++) {
        $line = $headLines[$hi]
        $colon = $line.IndexOf(':')
        if ($colon -gt 0) {
          $hk = $line.Substring(0, $colon).Trim().ToLowerInvariant()
          $headers[$hk] = $line.Substring($colon + 1).Trim()
        }
      }
      $contentLength = 0
      if ($headers.ContainsKey('content-length')) {
        [int]::TryParse($headers['content-length'], [ref]$contentLength) | Out-Null
      }
      if ($contentLength -lt 0 -or $contentLength -gt $maxBody) {
        Send-Response $stream 413 'text/plain; charset=utf-8' ($utf8.GetBytes('Payload Too Large')) $false
        continue
      }
      $bodyBytes = New-Object byte[] $contentLength
      $got = 0
      while ($got -lt $contentLength) {
        $n = $stream.Read($bodyBytes, $got, $contentLength - $got)
        if ($n -le 0) { break }
        $got += $n
      }

      $parts = $requestLine.Split(' ')
      if ($parts.Length -lt 2) {
        Send-Response $stream 400 'text/plain; charset=utf-8' ($utf8.GetBytes('Bad Request')) $false
        continue
      }
      $method = $parts[0].ToUpperInvariant()
      $target = $parts[1]
      $headOnly = ($method -eq 'HEAD')

      $cut = $target.IndexOfAny([char[]]@('?', '#'))
      if ($cut -ge 0) { $target = $target.Substring(0, $cut) }
      try { $decoded = [Uri]::UnescapeDataString($target) } catch {
        Send-Response $stream 400 'text/plain; charset=utf-8' ($utf8.GetBytes('Bad Request')) $headOnly
        continue
      }

      # ---------- progress file API ----------
      if ($decoded -eq '/api/state') {
        if ($method -eq 'GET' -or $method -eq 'HEAD') {
          if (Test-Path -LiteralPath $stateFile -PathType Leaf) {
            try {
              $fileBytes = [IO.File]::ReadAllBytes($stateFile)
              $fileJson = ConvertTo-Json -InputObject $stateFile -Compress
              $prefix = $utf8.GetBytes('{"ok":true,"storage":"file","exists":true,"file":' + $fileJson + ',"data":')
              $suffix = $utf8.GetBytes('}')
              $out = New-Object byte[] ($prefix.Length + $fileBytes.Length + $suffix.Length)
              [Array]::Copy($prefix, 0, $out, 0, $prefix.Length)
              [Array]::Copy($fileBytes, 0, $out, $prefix.Length, $fileBytes.Length)
              [Array]::Copy($suffix, 0, $out, $prefix.Length + $fileBytes.Length, $suffix.Length)
              Send-Response $stream 200 'application/json; charset=utf-8' $out $headOnly
            } catch {
              Send-Json $stream 500 '{"ok":false,"error":"read failed"}' $headOnly
            }
          } else {
            $fileJson = ConvertTo-Json -InputObject $stateFile -Compress
            Send-Json $stream 200 ('{"ok":true,"storage":"file","exists":false,"file":' + $fileJson + '}') $headOnly
          }
          continue
        }
        if ($method -eq 'POST') {
          if ($got -le 0) {
            Send-Json $stream 400 '{"ok":false,"error":"empty body"}' $false
            continue
          }
          try {
            $bodyText = $utf8.GetString($bodyBytes, 0, $got).Trim()
            if (-not $bodyText.StartsWith('{')) { throw 'not a json object' }
            $parsed = $bodyText | ConvertFrom-Json
            if ($null -eq $parsed -or $null -eq $parsed.words) { throw 'missing words' }
          } catch {
            Send-Json $stream 400 '{"ok":false,"error":"invalid json"}' $false
            continue
          }
          try {
            [IO.Directory]::CreateDirectory($dataDirFull) | Out-Null
            [IO.File]::WriteAllBytes($stateTmp, $utf8.GetBytes($bodyText))
            if (Test-Path -LiteralPath $stateFile -PathType Leaf) {
              try { [IO.File]::Replace($stateTmp, $stateFile, $null) }
              catch {
                [IO.File]::Copy($stateTmp, $stateFile, $true)
                [IO.File]::Delete($stateTmp)
              }
            } else {
              Move-Item -LiteralPath $stateTmp -Destination $stateFile -Force
            }
            $savedAt = (Get-Date).ToString('o')
            $fileJson = ConvertTo-Json -InputObject $stateFile -Compress
            $resp = '{"ok":true,"storage":"file","exists":true,"file":' + $fileJson + ',"bytes":' + $got + ',"savedAt":"' + $savedAt + '"}'
            Send-Json $stream 200 $resp $false
          } catch {
            Send-Json $stream 500 '{"ok":false,"error":"write failed"}' $false
          }
          continue
        }
        Send-Response $stream 405 'text/plain; charset=utf-8' ($utf8.GetBytes('Method Not Allowed')) $false
        continue
      }

      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        Send-Response $stream 405 'text/plain; charset=utf-8' ($utf8.GetBytes('Method Not Allowed')) $false
        continue
      }

      if ($decoded -eq '' -or $decoded -eq '/') { $decoded = '/index.html' }
      if ($decoded.EndsWith('/')) { $decoded += 'index.html' }

      $rel = $decoded.TrimStart('/').Replace('/', '\')
      if ($rel.Equals('local-data', [StringComparison]::OrdinalIgnoreCase) -or $rel.StartsWith('local-data\', [StringComparison]::OrdinalIgnoreCase)) {
        Send-Response $stream 403 'text/plain; charset=utf-8' ($utf8.GetBytes('Forbidden')) $headOnly
        continue
      }
      $full = [IO.Path]::GetFullPath((Join-Path $root $rel))
      if (-not $full.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase)) {
        Send-Response $stream 403 'text/plain; charset=utf-8' ($utf8.GetBytes('Forbidden')) $headOnly
        continue
      }
      if (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
        Send-Response $stream 404 'text/plain; charset=utf-8' ($utf8.GetBytes('Not Found')) $headOnly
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