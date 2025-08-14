# Guía de Instalación - Procesamiento de PDFs con IA

## 📋 Requisitos Previos

### Requisitos del Sistema
- **Node.js**: 18.x, 20.x, o 22.x (LTS recomendado)
- **npm**: 8.x o superior (incluido con Node.js)
- **Git**: Para clonar el repositorio
- **Sistema Operativo**: Windows 10+, macOS 10.15+, o Linux (Ubuntu 18.04+)

### Verificar Requisitos
```bash
# Verificar versión de Node.js
node --version
# Debe mostrar v18.x.x, v20.x.x, o v22.x.x

# Verificar versión de npm
npm --version
# Debe mostrar 8.x.x o superior

# Verificar Git
git --version
# Debe mostrar git version 2.x.x o superior
```

### Credenciales Requeridas
- **SAP AI Core**: Credenciales de servicio (Client ID, Client Secret, Service URL)
- **Acceso a Internet**: Para descargar dependencias y conectar con SAP AI Core

## 🚀 Instalación Paso a Paso

### Paso 1: Clonar el Repositorio
```bash
# Clonar desde GitHub
git clone https://github.com/tu-usuario/ai-cap-sdk-js.git

# Navegar al directorio del proyecto
cd ai-cap-sdk-js

# Verificar que estás en la rama correcta
git branch
```

### Paso 2: Instalar Dependencias
```bash
# Instalar todas las dependencias
npm install

# Verificar instalación exitosa
npm list --depth=0
```

**Dependencias Principales que se Instalarán:**
- `@sap/cds`: Framework SAP CAP
- `@sap/ai-sdk`: SDK de SAP AI Core
- `pdf-parse`: Extracción de texto de PDFs
- `multer`: Manejo de subida de archivos
- `fs-extra`: Operaciones de sistema de archivos
- `express`: Servidor web

### Paso 3: Configurar Variables de Entorno
```bash
# Copiar archivo de ejemplo (si existe)
cp .env.example .env

# O crear archivo .env manualmente
touch .env
```

**Editar el archivo .env con tus credenciales:**
```bash
# Abrir con tu editor preferido
nano .env
# o
code .env
# o
vim .env
```

**Contenido mínimo requerido del archivo .env:**
```bash
# SAP AI Core (OBLIGATORIAS)
AICORE_SERVICE_URL=https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com
AICORE_CLIENT_ID=tu-client-id-aqui
AICORE_CLIENT_SECRET=tu-client-secret-aqui
AICORE_RESOURCE_GROUP=default

# Configuración básica
NODE_ENV=development
PORT=4004
LOG_LEVEL=info
MAX_FILE_SIZE=10485760
UPLOAD_DIR=srv/uploads
CLEANUP_DAYS=30
AI_TEMPERATURE=0.1
AI_MAX_TOKENS=1500
AI_TIMEOUT=30000
```

### Paso 4: Crear Directorio de Uploads
```bash
# Crear directorio para archivos PDF
mkdir -p srv/uploads

# Verificar que el directorio existe
ls -la srv/uploads/

# Debe mostrar el archivo .gitkeep
```

### Paso 5: Verificar Configuración
```bash
# Verificar que las variables de entorno están configuradas
node -e "require('dotenv').config(); console.log('AICORE_SERVICE_URL:', process.env.AICORE_SERVICE_URL ? 'Configurado' : 'No configurado');"

# Verificar estructura de archivos
ls -la srv/
# Debe mostrar: server.js, ai-service.js, pdf-processor.js, pdf-storage.js, uploads/
```

## 🏃‍♂️ Iniciar la Aplicación

### Desarrollo Local
```bash
# Iniciar servidor de desarrollo
npm start

# O usar el comando de desarrollo con recarga automática
npm run dev
```

**Salida esperada:**
```
[cds] - loaded model from 1 file(s):
  srv/ai-service.cds

[cds] - connect to db > sqlite { url: ':memory:' }
[cds] - serving AIService { path: '/odata/v4/ai' }

[cds] - server listening on { url: 'http://localhost:4004' }
[cds] - launched at 8/14/2025, 1:34:38 PM, version: 8.0.0, in: 1.234s
```

### Verificar que Funciona
```bash
# En otra terminal, probar endpoint de salud
curl http://localhost:4004/health

# Respuesta esperada:
# {"status":"ok","timestamp":"2025-08-14T13:34:38.000Z"}

# Probar endpoint de IA
curl -X POST http://localhost:4004/odata/v4/ai/askQuestion \
  -H "Content-Type: application/json" \
  -d '{"question": "Hola, ¿funcionas correctamente?"}'
```

## 🌐 Acceder a la Aplicación

### Interfaz Web
1. Abrir navegador web
2. Navegar a: `http://localhost:4004`
3. Deberías ver la interfaz con dos pestañas:
   - **Chat General**: Para consultas generales de IA
   - **Análisis PDF**: Para subir y consultar PDFs

### Probar Funcionalidad PDF
1. Ir a la pestaña "Análisis PDF"
2. Arrastrar un archivo PDF a la zona de subida
3. Esperar a que se procese (aparecerá en la lista)
4. Hacer una pregunta sobre el PDF
5. Verificar que recibes una respuesta contextualizada

## 🔧 Configuración Avanzada

### Configuración de Producción
```bash
# Variables adicionales para producción
echo "NODE_ENV=production" >> .env
echo "LOG_LEVEL=warn" >> .env
echo "MAX_FILE_SIZE=5242880" >> .env  # 5MB en producción
echo "CLEANUP_DAYS=7" >> .env         # Limpieza más frecuente
```

### Configuración de Logging
```bash
# Crear directorio de logs
mkdir -p logs

# Configurar logging avanzado
echo "LOG_DIR=logs" >> .env
echo "ENABLE_REQUEST_LOGGING=true" >> .env
```

### Configuración de Seguridad
```bash
# Headers de seguridad adicionales
echo "FORCE_HTTPS=false" >> .env  # true en producción
echo "CORS_ORIGINS=http://localhost:4004" >> .env
echo "RATE_LIMIT_UPLOADS=10" >> .env
echo "RATE_LIMIT_QUERIES=30" >> .env
```

## 🐛 Solución de Problemas de Instalación

### Error: "Cannot find module '@sap/cds'"
```bash
# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Error: "EACCES: permission denied, mkdir 'srv/uploads'"
```bash
# Verificar permisos
ls -la srv/
chmod 755 srv/
mkdir -p srv/uploads
chmod 755 srv/uploads
```

### Error: "AI service not responding"
```bash
# Verificar variables de entorno
cat .env | grep AICORE

# Probar conectividad
curl -I $AICORE_SERVICE_URL

# Verificar credenciales en SAP BTP
```

### Error: "Port 4004 already in use"
```bash
# Cambiar puerto
echo "PORT=4005" >> .env

# O matar proceso que usa el puerto
lsof -ti:4004 | xargs kill -9
```

### Error: "PDF processing failed"
```bash
# Verificar dependencia pdf-parse
npm list pdf-parse

# Reinstalar si es necesario
npm uninstall pdf-parse
npm install pdf-parse@^1.1.1
```

## 📊 Verificación de Instalación

### Checklist de Verificación
- [ ] Node.js 18+ instalado y funcionando
- [ ] Repositorio clonado correctamente
- [ ] Dependencias instaladas sin errores
- [ ] Archivo .env configurado con credenciales válidas
- [ ] Directorio srv/uploads creado
- [ ] Servidor inicia sin errores
- [ ] Endpoint /health responde correctamente
- [ ] Interfaz web accesible en http://localhost:4004
- [ ] Funcionalidad de chat general funciona
- [ ] Subida de PDF funciona
- [ ] Consultas sobre PDF funcionan

### Script de Verificación Automática
```bash
# Crear script de verificación
cat > verify-installation.sh << 'EOF'
#!/bin/bash
echo "🔍 Verificando instalación..."

# Verificar Node.js
if command -v node &> /dev/null; then
    echo "✅ Node.js: $(node --version)"
else
    echo "❌ Node.js no encontrado"
    exit 1
fi

# Verificar npm
if command -v npm &> /dev/null; then
    echo "✅ npm: $(npm --version)"
else
    echo "❌ npm no encontrado"
    exit 1
fi

# Verificar archivos principales
if [ -f "srv/server.js" ]; then
    echo "✅ Archivo server.js encontrado"
else
    echo "❌ Archivo server.js no encontrado"
fi

if [ -f ".env" ]; then
    echo "✅ Archivo .env encontrado"
else
    echo "❌ Archivo .env no encontrado"
fi

if [ -d "srv/uploads" ]; then
    echo "✅ Directorio uploads encontrado"
else
    echo "❌ Directorio uploads no encontrado"
fi

# Verificar dependencias
if [ -d "node_modules" ]; then
    echo "✅ Dependencias instaladas"
else
    echo "❌ Dependencias no instaladas"
fi

echo "🎉 Verificación completada"
EOF

# Hacer ejecutable y correr
chmod +x verify-installation.sh
./verify-installation.sh
```

## 📚 Siguientes Pasos

### Después de la Instalación
1. **Leer la documentación**: Revisar `docs/es/DOCUMENTACION_PDF_FEATURE.md`
2. **Probar funcionalidades**: Subir diferentes tipos de PDFs
3. **Configurar para producción**: Si planeas deployar
4. **Personalizar**: Ajustar configuraciones según tus necesidades

### Recursos Adicionales
- **Documentación técnica**: `docs/es/README_PDF_IMPLEMENTATION.md`
- **Diagramas de arquitectura**: `docs/diagrams/architecture-diagram.md`
- **Documentación en inglés**: `docs/en/`

### Soporte
- **Issues**: Reportar problemas en el repositorio de GitHub
- **Logs**: Revisar archivos en `logs/` para debugging
- **Comunidad**: Consultar documentación de SAP CAP y SAP AI Core

---

**Fecha de Creación**: 14 de Agosto, 2025  
**Versión**: 2.0.0  
**Idioma**: Español  
**Mantenedor**: Equipo de Desarrollo
