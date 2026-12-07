# Sube los videos del portafolio a la instancia EC2 por scp.
#
# Los .mp4 no viven en git (pesan mas de 100 MB cada uno), asi que este
# script los copia al directorio que el contenedor de nginx monta como
# volumen de solo lectura.
#
# Ejemplo:
#   .\deploy\upload-videos.ps1 -HostName 54.123.45.67
#   .\deploy\upload-videos.ps1 -HostName 54.123.45.67 -SshUser ubuntu `
#       -KeyPath C:\keys\portafolio.pem -RemoteDir /home/ubuntu/Portafolio/frontend/public/assets/videos

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$HostName,

    [string]$SshUser = 'ec2-user',

    [string]$KeyPath = "$HOME\.ssh\portafolio.pem",

    [string]$RemoteDir = '/home/ec2-user/Portafolio/frontend/public/assets/videos'
)

$ErrorActionPreference = 'Stop'

$localDir = Join-Path $PSScriptRoot '..\frontend\public\assets\videos'
$localDir = (Resolve-Path $localDir).Path

if (-not (Test-Path $KeyPath)) {
    throw "No existe la llave SSH: $KeyPath"
}

$videos = @(Get-ChildItem -Path $localDir -Filter *.mp4 -File)
if ($videos.Count -eq 0) {
    throw "No hay archivos .mp4 en $localDir"
}

if (-not (Get-Command scp -ErrorAction SilentlyContinue)) {
    throw 'scp no esta disponible en el PATH (instala el cliente OpenSSH)'
}

$target = "${SshUser}@${HostName}"

Write-Host "Destino: ${target}:${RemoteDir}"
Write-Host "Archivos: $($videos.Count)"

Write-Host "`n==> Creando el directorio remoto"
& ssh -i $KeyPath -o StrictHostKeyChecking=accept-new $target "mkdir -p '$RemoteDir'"
if ($LASTEXITCODE -ne 0) { throw 'Fallo la conexion SSH' }

foreach ($v in $videos) {
    $mb = [math]::Round($v.Length / 1MB, 1)
    Write-Host "`n==> $($v.Name) ($mb MB)"
    & scp -i $KeyPath "$($v.FullName)" "${target}:${RemoteDir}/"
    if ($LASTEXITCODE -ne 0) { throw "Fallo el scp de $($v.Name)" }
}

Write-Host "`nListo. Los videos se sirven al instante: el directorio esta montado"
Write-Host 'como volumen de solo lectura en el contenedor de nginx.'
