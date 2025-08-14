# Implementación de Procesamiento de PDFs con IA - Guía Técnica

## 🚀 Inicio Rápido

```bash
# Instalación y configuración
npm install
cp .env.example .env
# Configurar variables de entorno en .env
npm start
# Navegar a http://localhost:4004
```

## 📦 Nuevas Dependencias Agregadas

```json
{
  "pdf-parse": "^1.1.1",
  "multer": "^1.4.5-lts.1", 
  "fs-extra": "^11.1.1"
}
```

### Matriz de Compatibilidad

| Dependencia | Versión | Node.js | SAP CAP | Estado |
|-------------|---------|---------|---------|--------|
| pdf-parse   | 1.1.1   | 16+     | 7.x+    | ✅ Estable |
| multer      | 1.4.5   | 14+     | 7.x+    | ✅ LTS |
| fs-extra    | 11.1.1  | 14+     | 7.x+    | ✅ Estable |

## 📁 Estructura de Archivos

```
srv/
├── server.js           # Middleware Express para subida de archivos
├── ai-service.js       # Servicios CAP extendidos
├── pdf-processor.js    # Extracción de texto de PDFs
├── pdf-storage.js      # Sistema de almacenamiento persistente
└── uploads/            # Archivos PDF + metadata.json (ignorado por git)
    └── .gitkeep       # Mantiene estructura de directorio

app/
└── index.html         # UI actualizada con pestañas PDF

docs/
├── es/                # Documentación en español
├── en/                # Documentación en inglés
└── diagrams/          # Diagramas del sistema

.env.example           # Plantilla de variables de entorno
.gitignore             # Actualizado para ignorar PDFs y metadatos
```

## ✨ Características Implementadas

### 1. Subida y Procesamiento de PDFs
- **Interfaz drag & drop**: Arrastrar y soltar archivos
- **Extracción automática de texto**: Usando pdf-parse
- **Almacenamiento de metadatos**: Sistema persistente
- **Límite de tamaño**: 10MB por archivo
- **Validación de tipo**: Solo archivos PDF

### 2. Consultas IA sobre PDFs
- **Respuestas contextuales**: Usando GPT-4o
- **Soporte multiidioma**: Español e inglés
- **Q&A específico por documento**: Consultas dirigidas
- **Historial de consultas**: Seguimiento de interacciones

### 3. Sistema de Almacenamiento
- **Enfoque híbrido**: Cache en memoria + persistencia JSON
- **Supervivencia a reinicios**: Datos persistentes
- **Limpieza automática**: Gestión de archivos antiguos
- **Búsqueda por contenido**: Capacidades de búsqueda

## 🔧 Configuración Técnica

### Variables de Entorno Requeridas

```bash
# SAP AI Core (OBLIGATORIAS)
AICORE_SERVICE_URL=https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com
AICORE_CLIENT_ID=tu-client-id
AICORE_CLIENT_SECRET=tu-client-secret
AICORE_RESOURCE_GROUP=default

# Configuración de la Aplicación
NODE_ENV=development
PORT=4004
LOG_LEVEL=info

# Configuración de PDFs
MAX_FILE_SIZE=10485760
UPLOAD_DIR=srv/uploads
CLEANUP_DAYS=30

# Configuración de IA
AI_TEMPERATURE=0.1
AI_MAX_TOKENS=1500
AI_TIMEOUT=30000
```

### Configuración de Orquestación IA

```javascript
// Para consultas PDF - respuestas precisas
{
  llm: {
    model_name: 'gpt-4o',
    model_params: {
      temperature: 0.1,        // Baja para precisión
      max_tokens: 1500,        // Respuestas detalladas
      top_p: 0.8,             // Respuestas enfocadas
      frequency_penalty: 0.0,
      presence_penalty: 0.0
    }
  }
}
```

### Configuración de Subida de Archivos

```javascript
// Configuración Multer
{
  maxFileSize: 10 * 1024 * 1024,    // 10MB
  allowedTypes: ['application/pdf'],  // Solo PDFs
  destination: 'srv/uploads/',        // Directorio destino
  filename: (req, file, cb) => {     // Nomenclatura con timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    cb(null, `${timestamp}_${file.originalname}`);
  }
}
```

## 📊 Endpoints de API

### Subir PDF
```http
POST /upload-pdf
Content-Type: multipart/form-data
```

**Ejemplo con curl:**
```bash
curl -X POST http://localhost:4004/upload-pdf \
  -F "pdf=@documento.pdf"
```

**Respuesta:**
```json
{
  "success": true,
  "message": "PDF subido y procesado exitosamente",
  "fileName": "2025-08-14_documento.pdf",
  "wordCount": 850,
  "pageCount": 5,
  "processingTime": 3.2
}
```

### Consultar Contenido PDF
```http
POST /odata/v4/ai/askAboutPDF
Content-Type: application/json

{
  "question": "¿De qué trata este documento?",
  "fileName": "documento.pdf"
}
```

**Respuesta:**
```json
{
  "question": "¿De qué trata este documento?",
  "answer": "Según el documento, trata sobre...",
  "sourceDocument": "documento.pdf",
  "model": "gpt-4o",
  "timestamp": "2025-08-14T13:30:15.123Z",
  "processingTime": 4.1
}
```

### Listar PDFs
```http
POST /odata/v4/ai/listUploadedPDFs
Content-Type: application/json

{}
```

**Respuesta:**
```json
{
  "pdfs": [
    {
      "fileName": "2025-08-14_documento.pdf",
      "originalName": "documento.pdf",
      "uploadDate": "2025-08-14T13:24:37.000Z",
      "status": "processed",
      "wordCount": 850,
      "pageCount": 5
    }
  ],
  "total": 1
}
```

## 🔄 Flujo de Datos

### 1. Subida de Archivo
```
Archivo → Multer → PDFProcessor → PDFStorage → Respuesta
```

### 2. Consulta IA
```
Pregunta → AI Service → OrchestrationClient → GPT-4o → Respuesta
```

### 3. Almacenamiento
```
Cache en Memoria ↔ Archivo JSON (persistente)
```

## 🛡️ Manejo de Errores

### Validaciones de Archivo
- **Tipo de archivo**: Verificación MIME type
- **Tamaño**: Límite de 10MB
- **Estructura PDF**: Validación de headers
- **Contenido**: Verificación de integridad

### Códigos de Error Comunes

| Código | Error | Descripción |
|--------|-------|-------------|
| 400 | INVALID_FILE_TYPE | Archivo no es PDF |
| 413 | FILE_TOO_LARGE | Archivo excede 10MB |
| 422 | PDF_PROCESSING_ERROR | Error al procesar PDF |
| 500 | AI_SERVICE_ERROR | Error en servicio IA |
| 504 | AI_TIMEOUT | Timeout en respuesta IA |

## 📈 Métricas de Rendimiento

### Benchmarks Esperados

| Métrica | Valor Esperado | Notas |
|---------|----------------|-------|
| Tiempo de subida | < 5 segundos | Para archivos < 10MB |
| Extracción de texto | < 3 segundos | Depende del tamaño |
| Respuesta IA | 5-15 segundos | Según complejidad |
| Memoria por PDF | ~50MB | En cache |

### Optimizaciones Implementadas

- **Cache en memoria**: Acceso rápido a contenido frecuente
- **Carga perezosa**: Solo cargar cuando se necesita
- **Limpieza automática**: Gestión de archivos antiguos
- **Procesamiento asíncrono**: No bloquea la UI

## 🧪 Testing

### Caso de Prueba Exitoso
```javascript
// Documento de prueba
const testDocument = {
  name: "Certificación SAP Generative AI Developer",
  size: "2.1MB",
  pages: 8,
  wordCount: 1250
};

// Consulta de prueba
const testQuery = "¿De qué trata este documento?";

// Respuesta esperada
const expectedResponse = {
  success: true,
  answer: "Análisis detallado de la certificación...",
  processingTime: "< 10 segundos"
};
```

### Comandos de Testing
```bash
# Ejecutar tests unitarios
npm test

# Test de integración
npm run test:integration

# Test de carga
npm run test:load
```

## 🔍 Monitoreo

### Logs Importantes
```bash
# Procesamiento exitoso
PDF uploaded: filename.pdf
PDF processed successfully: filename.pdf
Processing PDF question: [question] for file: [filename]

# Errores comunes
PDF processing failed: [error]
AI service timeout: [timeout]
Storage error: [error]
```

### Métricas Clave
- **PDFs procesados por día**
- **Tiempo promedio de procesamiento**
- **Consultas IA por minuto**
- **Tasa de errores**
- **Uso de memoria**

## 🔒 Seguridad

### Validaciones Implementadas
- **Sanitización de nombres**: Caracteres especiales removidos
- **Validación de tipo**: Solo PDFs permitidos
- **Límites de tamaño**: Prevención de ataques DoS
- **Validación de entrada**: Todos los endpoints protegidos

### Headers de Seguridad
```javascript
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});
```

## 🚀 Deployment

### Entorno de Desarrollo
```bash
# Configuración local
NODE_ENV=development
LOG_LEVEL=debug
MAX_FILE_SIZE=10485760
```

### Entorno de Producción
```bash
# Configuración optimizada
NODE_ENV=production
LOG_LEVEL=warn
MAX_FILE_SIZE=5242880  # 5MB en producción
CLEANUP_DAYS=7         # Limpieza más frecuente
```

### Docker Configuration
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN mkdir -p srv/uploads
EXPOSE 4004
CMD ["npm", "start"]
```

## 📋 Checklist de Instalación

- [ ] Node.js 18+ instalado
- [ ] Variables de entorno configuradas
- [ ] Directorio srv/uploads creado
- [ ] Dependencias instaladas (`npm install`)
- [ ] Servidor iniciado (`npm start`)
- [ ] Endpoint de salud verificado (`/health`)
- [ ] Prueba de subida PDF realizada
- [ ] Prueba de consulta IA realizada

## 🔧 Troubleshooting Rápido

### Problema: "Cannot upload PDF"
```bash
# Verificar permisos
ls -la srv/uploads/
chmod 755 srv/uploads/

# Verificar variables de entorno
echo $MAX_FILE_SIZE
echo $UPLOAD_DIR
```

### Problema: "AI service not responding"
```bash
# Verificar conectividad
curl -I $AICORE_SERVICE_URL

# Verificar credenciales
echo $AICORE_CLIENT_ID
echo $AICORE_CLIENT_SECRET
```

### Problema: "PDF processing failed"
```bash
# Verificar logs
tail -f logs/combined.log

# Verificar dependencias
npm list pdf-parse
```

---

**Estado**: ✅ Completamente funcional y probado  
**Última Actualización**: 14 de Agosto, 2025  
**Versión**: 2.0.0  
**Idioma**: Español
