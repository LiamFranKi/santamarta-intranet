# Script para iniciar túnel SSH a MySQL
Write-Host "Iniciando tunel SSH a MySQL de Santa Marta..." -ForegroundColor Cyan
Write-Host "   Puerto local: 3306 -> remoto: 3306" -ForegroundColor Gray
Write-Host "   La base que usa esta intranet es santamarta." -ForegroundColor Gray
Write-Host ""
Write-Host "Deja esta ventana abierta. Ctrl+C cierra el tunel." -ForegroundColor Yellow
Write-Host ""

# Túnel directo al servidor MySQL
# Redirige localhost:3306 → MySQL en el servidor (localhost:3306 dentro del servidor)
ssh -L 3306:localhost:3306 vanguard@89.117.52.9

