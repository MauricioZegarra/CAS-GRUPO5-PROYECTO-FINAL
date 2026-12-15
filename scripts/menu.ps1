# Menú de MediFácil: prepara el equipo y ejecuta cada comprobación de calidad. Lo abre MediFacil.bat.
# Funciona con Windows PowerShell 5.1 (el que trae Windows) y con PowerShell 7, sin permisos de administrador.
# Sin menú:  MediFacil.bat unitarias            una opción por su nombre; el código de salida dice si aprobó
#            MediFacil.bat lista                las opciones disponibles
param([string]$Opcion = "", [string]$Detalle = "")

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"   # la barra de progreso hace muy lentas las descargas en PowerShell 5.1
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8; $Host.UI.RawUI.WindowTitle = "MediFácil: calidad de software" } catch { }

$Raiz = Split-Path -Parent $PSScriptRoot
$Propias = Join-Path $Raiz ".tools"
$Registros = Join-Path $Raiz "reports\menu"
$NodeMinimo = [version]"22.13.0"
$Nube = "https://medifacil-teal.vercel.app"
Set-Location $Raiz

function Write-Titulo([string]$Texto) { Write-Host ""; Write-Host "  $Texto" -ForegroundColor Cyan }
function Write-Bien([string]$Texto) { Write-Host "  [ok]    $Texto" -ForegroundColor Green }
function Write-Aviso([string]$Texto) { Write-Host "  [aviso] $Texto" -ForegroundColor Yellow }
function Write-Mal([string]$Texto) { Write-Host "  [falla] $Texto" -ForegroundColor Red }

# ------------------------------------------------------------------ preparar el equipo
function Get-NodeVersion {
  # La versión de Node que se usaría ahora, o nada
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) { return $null }
  try { return [version]((& $node.Source --version) -replace "^v", "") } catch { return $null }
}

function Install-Node {
  # Node portátil dentro del proyecto: se descarga del sitio oficial y se comprueba su huella SHA-256 antes de usarlo
  $base = "https://nodejs.org/dist/latest-v22.x"
  $arquitectura = "x64"
  if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { $arquitectura = "arm64" }
  Write-Host "  Descargando Node.js 22 portátil desde nodejs.org (unos 35 MB, sin instalar nada en Windows)..."
  $huellas = (Invoke-WebRequest "$base/SHASUMS256.txt" -UseBasicParsing).Content
  if ($huellas -isnot [string]) { $huellas = [Text.Encoding]::UTF8.GetString($huellas) }
  $linea = $huellas -split "`n" | Where-Object { $_ -match "node-v[\d.]+-win-$arquitectura\.zip\s*$" } | Select-Object -First 1
  if (-not $linea) { throw "nodejs.org no tiene un paquete para esta arquitectura: $arquitectura" }
  $huella, $archivo = ($linea.Trim() -split "\s+")
  New-Item -ItemType Directory -Force $Propias | Out-Null
  $zip = Join-Path $Propias $archivo
  Invoke-WebRequest "$base/$archivo" -OutFile $zip -UseBasicParsing
  if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $huella.ToUpper()) {
    Remove-Item $zip -Force
    throw "La descarga de Node.js no coincide con su huella oficial. Se borró; intenta otra vez."
  }
  & "$env:SystemRoot\System32\tar.exe" -xf $zip -C $Propias   # tar viene con Windows y no tiene límite de rutas largas
  if ($LASTEXITCODE -ne 0) { throw "No se pudo descomprimir Node.js." }
  Remove-Item $zip -Force
  Write-Bien "Node.js portátil listo en .tools (huella SHA-256 comprobada)"
}

function Use-Node {
  $version = Get-NodeVersion
  if ($version -and $version -ge $NodeMinimo) { return $version }
  $portatil = Get-ChildItem $Propias -Directory -Filter "node-v*" -ErrorAction SilentlyContinue | Sort-Object { [version](($_.Name -split "-")[1] -replace "^v", "") } | Select-Object -Last 1
  if (-not $portatil) {
    if ($version) { Write-Aviso "Node.js $version es antiguo: hace falta $NodeMinimo o superior" } else { Write-Aviso "No hay Node.js en este equipo" }
    Install-Node
    $portatil = Get-ChildItem $Propias -Directory -Filter "node-v*" | Select-Object -Last 1
  }
  $env:PATH = "$($portatil.FullName);$env:PATH"
  return Get-NodeVersion
}

function Test-Navegador {
  $ruta = & node -e "try{process.stdout.write(require('@playwright/test').chromium.executablePath())}catch{}"
  return ($ruta -and (Test-Path $ruta))
}

function Initialize-Equipo([switch]$Navegador) {
  # Deja listo lo que hace falta. Si ya está, no repite nada.
  $version = Use-Node
  Write-Bien "Node.js $version"
  $marca = Join-Path $Raiz "node_modules\.medifacil"
  $huella = (Get-FileHash (Join-Path $Raiz "package-lock.json") -Algorithm SHA256).Hash
  $hecho = (Test-Path $marca) -and ((Get-Content $marca -Raw).Trim() -eq $huella)
  if (-not $hecho) {
    $completas = $false
    if (Test-Path (Join-Path $Raiz "node_modules")) { & cmd /c "npm ls --depth=0 >nul 2>nul"; $completas = ($LASTEXITCODE -eq 0) }
    if (-not $completas) {
      Write-Host "  Instalando las dependencias con versión fija (2 a 5 minutos la primera vez)..."
      & cmd /c "npm ci --no-audit --no-fund --loglevel=error"
      if ($LASTEXITCODE -ne 0) { throw "npm ci no terminó bien. Revisa la conexión a internet y el espacio en disco." }
    }
    Set-Content $marca $huella -Encoding ASCII
  }
  Write-Bien "Dependencias del proyecto, con las versiones de package-lock.json"
  if ($Navegador) {
    if (-not (Test-Navegador)) {
      Write-Host "  Instalando el navegador de las pruebas (unos 150 MB, una sola vez)..."
      & cmd /c "npx playwright install chromium"
      if (-not (Test-Navegador)) { throw "No se pudo instalar el navegador de las pruebas." }
    }
    Write-Bien "Navegador de las pruebas (Chromium de Playwright)"
  }
}

function Update-Compilacion {
  # La compilación web que usan las pruebas de punta a punta debe ser más nueva que el código
  $salida = Join-Path $Raiz "dist\index.html"
  $fuentes = @(Get-ChildItem (Join-Path $Raiz "src"), (Join-Path $Raiz "public") -Recurse -File) + @(Get-Item (Join-Path $Raiz "App.tsx"), (Join-Path $Raiz "app.json"), (Join-Path $Raiz "package-lock.json"))
  $ultima = ($fuentes | Where-Object { $_.FullName -notmatch "\\public\\ocr\\" } | Measure-Object LastWriteTime -Maximum).Maximum
  if ((Test-Path $salida) -and (Get-Item $salida).LastWriteTime -gt $ultima) { return }
  Write-Host "  Compilando la aplicación web (1 a 2 minutos)..."
  & cmd /c "npm run build:web"
  if ($LASTEXITCODE -ne 0) { throw "La compilación web falló." }
}

function Show-Equipo {
  Write-Titulo "Estado del equipo"
  $so = Get-CimInstance Win32_OperatingSystem
  Write-Bien "$($so.Caption), $([math]::Round($so.TotalVisibleMemorySize / 1MB)) GB de memoria, PowerShell $($PSVersionTable.PSVersion)"
  $libre = [math]::Round((Get-PSDrive ($Raiz.Substring(0, 1))).Free / 1GB, 1)
  if ($libre -lt 4) { Write-Aviso "Quedan $libre GB libres; conviene tener 4 GB o más" } else { Write-Bien "$libre GB libres en disco" }
  if ($Raiz.Length -gt 90) { Write-Aviso "La ruta de la carpeta es larga ($($Raiz.Length) letras): si algo falla, muévela a una más corta" }
  $script:LASTEXITCODE = 0
  Initialize-Equipo -Navegador
  if (Get-Command git -ErrorAction SilentlyContinue) { Write-Bien "Git: $((& git --version) -replace 'git version ', '')" } else { Write-Aviso "Sin Git: todo funciona, pero el informe no dirá la revisión del código" }
  $exe = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($exe) { Write-Bien "Navegador para la exposición: $(Split-Path $exe -Leaf)" } else { Write-Aviso "Sin Chrome ni Edge: el modo exposición usará el navegador por defecto" }
  foreach ($puerto in 4180, 4183) {
    if (Get-NetTCPConnection -LocalPort $puerto -State Listen -ErrorAction SilentlyContinue) { Write-Aviso "El puerto $puerto está ocupado: cierra el otro programa antes de probar" }
  }
  & cmd /c "exit 0"
}

# ------------------------------------------------------------------ opciones del menú
$E2E = { param($ids) "npx playwright test -g `"E2E-($ids) `"" }
$Opciones = @(
  @{ N = 1; Id = "verificar"; Grupo = "Preparar"; Texto = "Verificar el equipo e instalar lo que falte"; Hacer = { Show-Equipo } }
  @{ N = 2; Id = "exponer"; Grupo = "Mostrar"; Texto = "Abrir la aplicación en modo exposición (dentro de un teléfono)"; Ver = $true; Compila = $true; Comando = "node demo/presentar.mjs" }
  @{ N = 3; Id = "web"; Grupo = "Mostrar"; Texto = "Abrir la aplicación publicada en internet"; Ver = $true; Abrir = $Nube }
  @{ N = 4; Id = "tablero"; Grupo = "Mostrar"; Texto = "Abrir el tablero de calidad publicado"; Ver = $true; Abrir = "$Nube/calidad/" }
  @{ N = 5; Id = "documentos"; Grupo = "Mostrar"; Texto = "Abrir los documentos: informe, artículo, diapositivas y video"; Ver = $true; Abrir = (Join-Path $Raiz "entregables") }
  @{ N = 10; Id = "estatico"; Grupo = "Pruebas por técnica"; Tiempo = "30 s"; Texto = "Análisis estático: tipos estrictos y reglas"; Mide = "MA-3"; Comando = "npm run typecheck && npm run lint" }
  @{ N = 11; Id = "unitarias"; Grupo = "Pruebas por técnica"; Tiempo = "20 s"; Texto = "Unitarias, de propiedades y de contrato"; Mide = "FS-2"; Comando = "npm test" }
  @{ N = 12; Id = "cobertura"; Grupo = "Pruebas por técnica"; Tiempo = "25 s"; Texto = "Cobertura de líneas y ramas, por archivo"; Mide = "MA-1"; Comando = "npm run coverage" }
  @{ N = 13; Id = "metricas"; Grupo = "Pruebas por técnica"; Tiempo = "10 s"; Texto = "Métricas del código: complejidad y tamaño"; Mide = "MA-4"; Comando = "npm run metrics" }
  @{ N = 14; Id = "e2e"; Grupo = "Pruebas por técnica"; Tiempo = "4 min"; Texto = "De punta a punta, en un navegador real"; Mide = "RE-1"; Navegador = $true; Compila = $true; Comando = "npx playwright test" }
  @{ N = 20; Id = "accesibilidad"; Grupo = "Pruebas por característica (ISO/IEC 25010)"; Tiempo = "1 min"; Texto = "Accesibilidad WCAG 2.2 AA"; Mide = "IC-2, IC-3"; Navegador = $true; Compila = $true; Comando = (& $E2E "40|41|42|43|44|45|54|85") }
  @{ N = 21; Id = "seguridad"; Grupo = "Pruebas por característica (ISO/IEC 25010)"; Tiempo = "30 s"; Texto = "Seguridad: cabeceras, envío de datos, código ajeno, dependencias"; Mide = "SE-1 a SE-3"; Navegador = $true; Compila = $true; Comando = "$(& $E2E '49|50|51|77|78') && npm audit" }
  @{ N = 22; Id = "rendimiento"; Grupo = "Pruebas por característica (ISO/IEC 25010)"; Tiempo = "40 s"; Texto = "Rendimiento: respuesta, un año de historial, descarga"; Mide = "PE-1 a PE-3"; Navegador = $true; Compila = $true; Comando = (& $E2E "52|53|56") }
  @{ N = 23; Id = "fiabilidad"; Grupo = "Pruebas por característica (ISO/IEC 25010)"; Tiempo = "40 s"; Texto = "Fiabilidad: sin internet, sin espacio, datos dañados, copia"; Mide = "RE-2, RE-3"; Navegador = $true; Compila = $true; Comando = (& $E2E "22|33|46|47|48|64") }
  @{ N = 24; Id = "proteccion"; Grupo = "Pruebas por característica (ISO/IEC 25010)"; Tiempo = "1 min"; Texto = "Protección de la persona: doble dosis, confirmaciones, emergencia"; Mide = "IC-4, SA-1"; Navegador = $true; Compila = $true; Comando = (& $E2E "03|07|08|13|58|65|66|67|71|81") }
  @{ N = 30; Id = "romper"; Grupo = "Probar las pruebas"; Tiempo = "1 min"; Texto = "Romper el producto a propósito y ver qué prueba lo nota"; Mide = "MA-5"; Romper = $true }
  @{ N = 31; Id = "mutacion"; Grupo = "Probar las pruebas"; Tiempo = "2 min"; Texto = "Inyectar defectos en la capa de avisos"; Mide = "MA-2"; Comando = "node scripts/mutation.mjs --only=src/notifications/ --min=85 --out=reports/menu/mutacion-avisos.json" }
  @{ N = 32; Id = "mutacion-total"; Grupo = "Probar las pruebas"; Tiempo = "10 a 40 min"; Texto = "Inyectar defectos en todas las capas"; Mide = "MA-2"; Comando = "node scripts/mutation.mjs --min=85 --out=reports/menu/mutacion.json" }
  @{ N = 33; Id = "voz"; Grupo = "Probar las pruebas"; Tiempo = "20 s"; Texto = "Experimento de voz: frases entendidas, con y sin ruido"; Mide = "FS-4, SA-3"; Comando = "npm run research:voice" }
  @{ N = 40; Id = "puerta"; Grupo = "Decidir"; Tiempo = "6 min"; Texto = "Puerta de calidad rápida: la misma de GitHub Actions"; Navegador = $true; Comando = "npm run quality:fast" }
  @{ N = 41; Id = "puerta-completa"; Grupo = "Decidir"; Tiempo = "30 a 60 min"; Texto = "Puerta de calidad completa, con documentos y tablero"; Navegador = $true; Comando = "npm run quality" }
  @{ N = 42; Id = "todo"; Grupo = "Decidir"; Tiempo = "10 min"; Texto = "Todas las pruebas por técnica y característica, con un resumen"; Todo = $true }
)
$EnTodo = "estatico", "unitarias", "cobertura", "metricas", "e2e", "accesibilidad", "seguridad", "rendimiento", "fiabilidad", "proteccion", "mutacion", "voz"

function Invoke-Registrado([string]$Id, [string]$Comando) {
  # Ejecuta, muestra y guarda la salida. Decide el código de salida, nunca el texto.
  New-Item -ItemType Directory -Force $Registros | Out-Null
  $registro = Join-Path $Registros ("{0}-{1}.txt" -f (Get-Date -Format "yyyyMMdd-HHmmss"), $Id)
  $antes = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & cmd /c "$Comando 2>&1" | ForEach-Object { $_; } | Tee-Object -FilePath $registro | Out-Host
  $codigo = $LASTEXITCODE
  $ErrorActionPreference = $antes
  return [pscustomobject]@{ Codigo = $codigo; Registro = $registro }
}

function Invoke-Opcion($o, [string]$Extra = "") {
  # Devuelve si aprobó, cuánto tardó y dónde quedó el registro
  $inicio = Get-Date
  $r = [pscustomobject]@{ Codigo = 0; Registro = "" }
  try {
    if ($o.Hacer) { & $o.Hacer | Out-Host }
    elseif ($o.Abrir) { Start-Process $o.Abrir }
    elseif ($o.Todo) { return Invoke-Todo }
    else {
      Write-Titulo "$($o.Texto)"
      Initialize-Equipo -Navegador:([bool]$o.Navegador) | Out-Host
      if ($o.Compila) { Update-Compilacion | Out-Host }
      $comando = $o.Comando
      if ($o.Romper) {
        if (-not $Extra) {
          & cmd /c "npm run -s demo:defecto" | Out-Host
          $Extra = Read-Host "  Código del fallo (Enter: S-08)"
          if (-not $Extra) { $Extra = "S-08" }
        }
        if ($Extra -notmatch "^[Ss]-\d\d$") { throw "El código tiene la forma S-08." }
        $comando = "npm run -s demo:defecto -- $Extra"
      }
      $r = Invoke-Registrado $o.Id $comando
    }
  } catch {
    Write-Mal $_.Exception.Message
    $r.Codigo = 1
  }
  $segundos = [math]::Round(((Get-Date) - $inicio).TotalSeconds)
  if (-not $o.Ver) {
    Write-Host ""
    if ($r.Codigo -eq 0) { Write-Bien "$($o.Texto): aprobado en $segundos s" } else { Write-Mal "$($o.Texto): no aprobado (código $($r.Codigo)) en $segundos s" }
    if ($r.Registro) { Write-Host "          Registro: $($r.Registro.Substring($Raiz.Length + 1))" -ForegroundColor DarkGray }
  }
  return [pscustomobject]@{ Opcion = $o.Texto; Medida = $o.Mide; Aprobado = ($r.Codigo -eq 0); Segundos = $segundos }
}

function Invoke-Todo {
  $inicio = Get-Date
  $filas = foreach ($id in $EnTodo) { Invoke-Opcion ($Opciones | Where-Object { $_.Id -eq $id }) }
  Write-Titulo "Resumen"
  foreach ($f in $filas) {
    $texto = "{0,-68} {1,-12} {2,5} s" -f $f.Opcion, $f.Medida, $f.Segundos
    if ($f.Aprobado) { Write-Bien $texto } else { Write-Mal $texto }
  }
  $bien = @($filas | Where-Object { $_.Aprobado }).Count
  $cuerpo = @("# Resumen de pruebas", "", "$(Get-Date -Format 'yyyy-MM-dd HH:mm'), equipo $env:COMPUTERNAME, Node.js $(Get-NodeVersion)", "", "| Prueba | Medida | Resultado | Segundos |", "|---|---|---|---|")
  $cuerpo += $filas | ForEach-Object { "| $($_.Opcion) | $($_.Medida) | $(if ($_.Aprobado) { 'Aprobado' } else { '**No aprobado**' }) | $($_.Segundos) |" }
  $archivo = Join-Path $Registros "resumen.md"
  [IO.File]::WriteAllLines($archivo, [string[]]$cuerpo)
  Write-Host ""
  Write-Host "  $bien de $(@($filas).Count) aprobadas. Resumen: reports\menu\resumen.md"
  return [pscustomobject]@{ Opcion = "Todas las pruebas"; Medida = ""; Aprobado = ($bien -eq @($filas).Count); Segundos = [math]::Round(((Get-Date) - $inicio).TotalSeconds) }
}

function Show-Menu {
  try { Clear-Host } catch { }
  Write-Host ""
  Write-Host "  MediFácil 2.0" -ForegroundColor Cyan -NoNewline
  Write-Host "   Calidad de Software, Grupo 5, UNSA"
  $grupo = ""
  foreach ($o in $Opciones) {
    if ($o.Grupo -ne $grupo) { $grupo = $o.Grupo; Write-Titulo $grupo }
    Write-Host ("  {0,3}  {1,-68}" -f $o.N, $o.Texto) -NoNewline
    Write-Host ("{0,-12} {1}" -f $o.Tiempo, $o.Mide) -ForegroundColor DarkGray
  }
  Write-Host ""
  Write-Host "    0  Salir"
  Write-Host ""
}

# ------------------------------------------------------------------ inicio
if ($Opcion) {
  if ($Opcion -eq "menu") { Show-Menu; exit 0 }
  if ($Opcion -eq "lista") { $Opciones | ForEach-Object { "{0,-16} {1}" -f $_.Id, $_.Texto }; exit 0 }
  $o = $Opciones | Where-Object { $_.Id -eq $Opcion -or "$($_.N)" -eq $Opcion } | Select-Object -First 1
  if (-not $o) { Write-Mal "No existe la opción «$Opcion». Prueba: MediFacil.bat lista"; exit 2 }
  $resultado = Invoke-Opcion $o $Detalle | Select-Object -Last 1
  if ($resultado.Aprobado) { exit 0 } else { exit 1 }
}
while ($true) {
  Show-Menu
  $eleccion = Read-Host "  Elige un número"
  if ($eleccion -eq "0") { break }
  $o = $Opciones | Where-Object { "$($_.N)" -eq $eleccion } | Select-Object -First 1
  if (-not $o) { continue }
  Invoke-Opcion $o | Out-Null
  if (-not $o.Abrir) { Write-Host ""; Read-Host "  Enter para volver al menú" | Out-Null }
}
