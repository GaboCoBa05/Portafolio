# Despliegue en EC2

Guía para levantar el portafolio en una instancia EC2 desde cero. Probado para **Amazon Linux 2023** y **Ubuntu**; el script detecta el gestor de paquetes y la arquitectura (`x86_64` o `aarch64`).

## 1. Security group

Reglas de entrada:

| Puerto | Origen | Para qué |
| --- | --- | --- |
| 22 (SSH) | Tu IP | Conectarte y subir los videos |
| 80 (HTTP) | `0.0.0.0/0` | Servir el sitio |

El backend no se publica: queda en `expose: 3000` dentro de la red interna de Docker.

## 2. Conectarse y clonar

```bash
ssh -i portafolio.pem ec2-user@<IP>
git clone https://github.com/GaboCoBa05/Portafolio.git
cd Portafolio
```

En Ubuntu el usuario es `ubuntu`, no `ec2-user`.

## 3. Instalar Docker

```bash
bash deploy/ec2-setup.sh
```

El script instala Docker, el plugin `docker compose`, habilita el servicio al arranque y agrega tu usuario al grupo `docker`.

> El grupo `docker` no aplica a la sesión actual: **cierra el SSH y vuelve a entrar** antes del siguiente paso, o usa `sudo` en todos los comandos.

## 4. Levantar el sitio

```bash
docker compose up -d --build
```

Verificación:

```bash
curl http://localhost/api/status
# {"status":"Backend de Cómputo en la Nube activo","timestamp":"..."}

curl -I http://localhost/css/styles.css
# HTTP/1.1 200 OK
```

## 5. Subir los videos

Los `.mp4` no están en git. Desde tu máquina Windows, en la raíz del repo:

```powershell
.\deploy\upload-videos.ps1 -HostName <IP>
```

En Ubuntu:

```powershell
.\deploy\upload-videos.ps1 -HostName <IP> -SshUser ubuntu `
    -KeyPath C:\ruta\portafolio.pem `
    -RemoteDir /home/ubuntu/Portafolio/frontend/public/assets/videos
```

El directorio del host está montado como volumen de solo lectura en nginx (`docker-compose.yml`), así que **no hay que reconstruir nada**: el video queda disponible al terminar la copia.

## 6. Actualizaciones

```bash
git pull
docker compose up -d --build
```

La base SQLite se recrea y vuelve a sembrar en cada reconstrucción del backend. Los videos viven en el host, así que sobreviven.

## Problemas comunes

| Síntoma | Causa / solución |
| --- | --- |
| `permission denied ... /var/run/docker.sock` | Falta cerrar y reabrir la sesión SSH después de `usermod -aG docker`. |
| `bind: address already in use` en el puerto 80 | Otro servicio usa el 80 (`sudo ss -lptn 'sport = :80'`). Deténlo o cambia el mapeo a `8080:80`. |
| El video da 404 | No se subieron los `.mp4`, o el nombre no coincide exactamente (`3.1 VMs.mp4` lleva espacio). |
| Página sin estilos | El contenedor se construyó con una versión vieja del repo: `docker compose up -d --build frontend`. |
| La API responde 500 | La tabla no se creó: revisa `docker compose logs backend`. |
