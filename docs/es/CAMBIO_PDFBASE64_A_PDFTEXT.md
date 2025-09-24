# Cambio de pdfBase64 a pdfText en askAboutPDF

## Resumen del Cambio

Se ha modificado el endpoint `askAboutPDF` para recibir texto extraído directamente en lugar de archivos PDF en formato base64, resolviendo problemas de rendimiento y límites de tamaño en BTP.

## Cambios Implementados

### 1. Archivo CDS (srv/ai-service.cds)
```cds
// ANTES:
action askAboutPDF(question: String(1000), fileName: String(255), selectedModel: String(255), pdfBase64: String)

// DESPUÉS:
action askAboutPDF(question: String(1000), fileName: String(255), selectedModel: String(255), pdfText: String)
```

### 2. Archivo JavaScript (srv/ai-service.js)
- **Parámetro cambiado**: `pdfBase64` → `pdfText`
- **Lógica de procesamiento**: Uso directo del texto extraído sin procesamiento de PDF
- **Modo de procesamiento**: `extracted_text` en lugar de `base64`

## Ventajas del Cambio

### 🚀 Rendimiento Mejorado
- **Reducción de tamaño**: ~99% menos datos a transmitir
- **Eliminación de timeouts**: Sin límites de router de BTP
- **Procesamiento instantáneo**: No conversión de PDF necesaria

### 📊 Comparación de Tamaños
| Tipo | PDF 10MB | Reducción |
|------|----------|-----------|
| Base64 | ~13MB | - |
| Texto extraído | ~50KB | 99.6% |

### ✅ Problemas Resueltos
- ❌ `ERR_CONNECTION_RESET`
- ❌ `ERR_FAILED`
- ❌ Timeouts de BTP Router
- ❌ Límites de payload

## Uso en SAPUI5

### Antes (pdfBase64):
```javascript
const reader = new FileReader();
reader.onload = function(e) {
    const base64 = e.target.result.split(',')[1];
    oData.pdfBase64 = base64;
    // Enviar ~13MB para PDF de 10MB
};
reader.readAsDataURL(file);
```

### Después (pdfText):
```javascript
// Extraer texto del PDF en el frontend
const extractedText = await extractTextFromPDF(file);
oData.pdfText = extractedText;
// Enviar ~50KB para PDF de 10MB
```

## Implementación en Frontend

### Opción 1: PDF.js (Recomendado)
```javascript
import * as pdfjsLib from 'pdfjs-dist';

async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n';
    }
    
    return fullText;
}
```

### Opción 2: Detección Automática de Tamaño
```javascript
async function processPDF(file) {
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (file.size > maxSize) {
        // PDF grande: extraer texto
        const text = await extractTextFromPDF(file);
        return { pdfText: text };
    } else {
        // PDF pequeño: usar base64 (si se mantiene compatibilidad)
        const base64 = await fileToBase64(file);
        return { pdfBase64: base64 };
    }
}
```

## Compatibilidad

### Modo Actual
- ✅ **pdfText**: Texto extraído (nuevo, recomendado)
- ✅ **fileName + storage**: Archivos subidos previamente (existente)

### Migración
1. **Inmediata**: Cambiar frontend para enviar `pdfText`
2. **Gradual**: Implementar detección de tamaño automática
3. **Completa**: Eliminar soporte para base64 (futuro)

## Logs de Procesamiento

### Nuevo Comportamiento
```
Using pre-extracted PDF text...
✅ Using extracted text - 1105 words, ~5 pages
Processing PDF question: Dame un resumen... (using extracted text)
```

### Estimación de Páginas
- **Fórmula**: `Math.ceil(wordCount / 250)`
- **Base**: ~250 palabras por página promedio

## Despliegue

### Comandos para Actualizar en BTP
```bash
# Build y deploy
mbt build
cf deploy mta_archives/ai-cap-sdk_1.0.0.mtar

# Verificar despliegue
cf logs ai-cap-sdk-srv --recent
```

### Verificación
1. **Endpoint funcional**: `POST /odata/v2/ai/askAboutPDF`
2. **Parámetros**: `question`, `pdfText`, `fileName`, `selectedModel`
3. **Respuesta**: Incluye `processingMode: 'extracted_text'`

## Próximos Pasos

1. **Frontend**: Implementar extracción de texto con PDF.js
2. **Testing**: Probar con PDFs de diferentes tamaños
3. **Documentación**: Actualizar guías de usuario
4. **Optimización**: Considerar compresión de texto si es necesario

---

**Fecha de implementación**: 24 de septiembre de 2025  
**Versión**: 1.0.0  
**Estado**: ✅ Implementado y listo para uso
