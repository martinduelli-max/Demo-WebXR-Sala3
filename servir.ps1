# Sirve la demo por HTTPS en la red local para abrirla desde el Quest por wifi.
# Uso:  powershell -ExecutionPolicy Bypass -File .\servir.ps1
#       (opcional) -puerto 8443   |   -http  (solo para probar en esta PC: http://localhost)
param([int]$puerto = 8443, [switch]$http)

$ErrorActionPreference = 'Stop'
$raiz = (Resolve-Path $PSScriptRoot).Path

$ip = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notmatch 'vEthernet|WSL|Loopback|VirtualBox|VMware' } |
    Sort-Object { if ($_.InterfaceAlias -match 'Wi-?Fi|Wireless|WLAN') { 0 } else { 1 } } |
    Select-Object -First 1 -ExpandProperty IPAddress
if (-not $ip) { $ip = '127.0.0.1' }

$cert = $null
if (-not $http) {
    $nombre = "Urquiza Demo WebXR $ip"
    $cert = Get-ChildItem Cert:\CurrentUser\My | Where-Object { $_.FriendlyName -eq $nombre -and $_.NotAfter -gt (Get-Date) -and $_.HasPrivateKey } | Select-Object -First 1
    if (-not $cert) {
        Write-Host "Creando certificado autofirmado para $ip ..."
        $cert = New-SelfSignedCertificate -Subject "CN=$ip" -FriendlyName $nombre -CertStoreLocation Cert:\CurrentUser\My `
            -KeyAlgorithm RSA -KeyLength 2048 -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(1) `
            -TextExtension @("2.5.29.17={text}IPAddress=$ip&DNS=localhost", "2.5.29.37={text}1.3.6.1.5.5.7.3.1")
    }
}

$tipos = @{
    '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
    '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.glb' = 'model/gltf-binary'; '.ico' = 'image/x-icon'
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $puerto)
$listener.Start()
$esquema = if ($http) { 'http' } else { 'https' }
Write-Host ''
Write-Host "Demo Sala 3 sirviendo $raiz"
Write-Host "  En el Quest (misma wifi):  $($esquema)://$($ip):$puerto"
Write-Host "  En esta PC:                $($esquema)://localhost:$puerto"
if (-not $http) { Write-Host '  El navegador avisa que la conexion no es privada: Avanzado > Continuar.' }
Write-Host '  Ctrl+C para cortar.'
Write-Host ''

function Send-Respuesta($stream, [int]$codigo, [string]$estado, [string]$tipo, [byte[]]$cuerpo) {
    $cab = "HTTP/1.1 $codigo $estado`r`nContent-Type: $tipo`r`nContent-Length: $($cuerpo.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
    $b = [System.Text.Encoding]::ASCII.GetBytes($cab)
    $stream.Write($b, 0, $b.Length)
    if ($cuerpo.Length) { $stream.Write($cuerpo, 0, $cuerpo.Length) }
    $stream.Flush()
}

try {
    while ($true) {
        while (-not $listener.Pending()) { Start-Sleep -Milliseconds 30 }
        $cliente = $listener.AcceptTcpClient()
        try {
            $cliente.ReceiveTimeout = 3000; $cliente.SendTimeout = 5000
            $stream = $cliente.GetStream()
            if (-not $http) {
                $ssl = [System.Net.Security.SslStream]::new($stream, $false)
                $ssl.AuthenticateAsServer($cert, $false, [System.Security.Authentication.SslProtocols]::Tls12, $false)
                $stream = $ssl
            }
            $lector = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 4096, $true)
            $linea = $lector.ReadLine()
            while ($true) { $h = $lector.ReadLine(); if ($null -eq $h -or $h -eq '') { break } }
            if (-not $linea) { continue }
            $partes = $linea.Split(' ')
            $ruta = [System.Uri]::UnescapeDataString(($partes[1] -split '\?')[0]).TrimStart('/')
            if ($ruta -eq '') { $ruta = 'index.html' }
            $archivo = [System.IO.Path]::GetFullPath((Join-Path $raiz $ruta))
            if ($archivo.StartsWith($raiz + '\', [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $archivo -PathType Leaf) -and [System.IO.Path]::GetExtension($archivo) -notin '.ps1', '.zip') {
                $ext = [System.IO.Path]::GetExtension($archivo).ToLower()
                $tipo = if ($tipos.ContainsKey($ext)) { $tipos[$ext] } else { 'application/octet-stream' }
                Send-Respuesta $stream 200 'OK' $tipo ([System.IO.File]::ReadAllBytes($archivo))
                Write-Host "200 /$ruta"
            } else {
                Send-Respuesta $stream 404 'Not Found' 'text/plain' ([System.Text.Encoding]::ASCII.GetBytes('404'))
                Write-Host "404 /$ruta"
            }
        } catch {
            # Conexiones que el navegador abre y no usa, o certificado todavia no aceptado: se ignoran.
        } finally {
            $cliente.Close()
        }
    }
} finally {
    $listener.Stop()
}
