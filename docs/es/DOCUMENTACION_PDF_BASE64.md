# Documentación: Función askAboutPDF con Soporte Base64

## Descripción General

La función `askAboutPDF` ha sido extendida para soportar el procesamiento de PDFs directamente desde strings en base64, permitiendo que las aplicaciones SAPUI5 envíen documentos PDF sin necesidad de almacenarlos previamente en el servidor.

## Funcionalidades

### Modo Dual de Operación

La función `askAboutPDF` ahora soporta dos modos de operación:

1. **Modo Storage (Original)**: Utiliza PDFs previamente subidos y almacenados
2. **Modo Base64 (Nuevo)**: Procesa PDFs directamente desde strings base64

## Definición del Servicio

```cds
action askAboutPDF(
  question: String(1000),      // Pregunta sobre el PDF
  fileName: String(255),       // Nombre del archivo (requerido)
  selectedModel: String(255),  // Modelo de IA a utilizar (opcional)
  pdfBase64: String           // PDF en formato base64 (opcional)
) returns {
  question: String;
  answer: String;
  sourceDocument: String;
  model: String;
  deploymentId: String;
  processingMode: String;      // "base64" o "storage"
  wordCount: Integer;
  timestamp: String;
};
```

## Uso desde SAPUI5

### Ejemplo 1: Usando Base64 (Nuevo)

```javascript
// En tu controlador SAPUI5
onAskAboutPDF: function() {
    var oModel = this.getView().getModel();
    var sQuestion = this.byId("questionInput").getValue();
    var sFileName = "documento_temporal.pdf";
    var sSelectedModel = this.byId("modelSelect").getSelectedKey();
    
    // Obtener el PDF como base64 (ejemplo desde FileReader)
    var sPdfBase64 = this._getPDFAsBase64(); // Tu método para obtener base64
    
    // Llamar al servicio
    oModel.callFunction("/askAboutPDF", {
        method: "POST",
        urlParameters: {
            question: sQuestion,
            fileName: sFileName,
            selectedModel: sSelectedModel,
            pdfBase64: sPdfBase64
        },
        success: function(oData) {
            console.log("Respuesta:", oData.value.answer);
            console.log("Modo de procesamiento:", oData.value.processingMode); // "base64"
            console.log("Palabras procesadas:", oData.value.wordCount);
            
            // Mostrar respuesta en la UI
            this._displayAnswer(oData.value.answer);
        }.bind(this),
        error: function(oError) {
            console.error("Error:", oError);
            this._showErrorMessage("Error procesando PDF");
        }.bind(this)
    });
},

// Método auxiliar para obtener PDF como base64
_getPDFAsBase64: function() {
    // Ejemplo: desde un FileUpload control
    var oFileUpload = this.byId("fileUploader");
    var oFile = oFileUpload.oFileUpload.files[0];
    
    return new Promise(function(resolve, reject) {
        var oReader = new FileReader();
        oReader.onload = function(e) {
            var sBase64 = e.target.result;
            // Remover el prefijo "data:application/pdf;base64," si está presente
            sBase64 = sBase64.replace(/^data:application\/pdf;base64,/, '');
            resolve(sBase64);
        };
        oReader.onerror = reject;
        oReader.readAsDataURL(oFile);
    });
}
```

### Ejemplo 2: Usando Storage (Modo Original)

```javascript
// Modo tradicional - sin cambios en el código existente
onAskAboutStoredPDF: function() {
    var oModel = this.getView().getModel();
    var sQuestion = this.byId("questionInput").getValue();
    var sFileName = "documento_almacenado.pdf"; // PDF previamente subido
    var sSelectedModel = this.byId("modelSelect").getSelectedKey();
    
    oModel.callFunction("/askAboutPDF", {
        method: "POST",
        urlParameters: {
            question: sQuestion,
            fileName: sFileName,
            selectedModel: sSelectedModel
            // No se incluye pdfBase64, usa el modo storage
        },
        success: function(oData) {
            console.log("Respuesta:", oData.value.answer);
            console.log("Modo de procesamiento:", oData.value.processingMode); // "storage"
        }.bind(this),
        error: function(oError) {
            console.error("Error:", oError);
        }.bind(this)
    });
}
```

### Ejemplo 3: Procesamiento con FileReader Completo

```javascript
onFileChange: function(oEvent) {
    var oFile = oEvent.getParameter("files")[0];
    
    if (oFile && oFile.type === "application/pdf") {
        this._convertToBase64(oFile).then(function(sBase64) {
            this._pdfBase64 = sBase64;
            this.byId("askButton").setEnabled(true);
        }.bind(this));
    }
},

_convertToBase64: function(oFile) {
    return new Promise(function(resolve, reject) {
        var oReader = new FileReader();
        oReader.onload = function(e) {
            var sBase64 = e.target.result.split(',')[1]; // Remover prefijo
            resolve(sBase64);
        };
        oReader.onerror = reject;
        oReader.readAsDataURL(oFile);
    });
},

onAskQuestion: function() {
    if (!this._pdfBase64) {
        MessageToast.show("Por favor selecciona un PDF primero");
        return;
    }
    
    var sQuestion = this.byId("questionInput").getValue();
    var oModel = this.getView().getModel();
    
    oModel.callFunction("/askAboutPDF", {
        method: "POST",
        urlParameters: {
            question: sQuestion,
            fileName: "documento_temporal.pdf",
            selectedModel: this.byId("modelSelect").getSelectedKey(),
            pdfBase64: this._pdfBase64
        },
        success: function(oData) {
            this.byId("answerText").setText(oData.value.answer);
        }.bind(this),
        error: function(oError) {
            MessageBox.error("Error procesando la pregunta");
        }
    });
}
```

## Validaciones y Limitaciones

### Validaciones Automáticas

El sistema valida automáticamente:

- **Formato Base64**: Verifica que el string sea base64 válido
- **Cabecera PDF**: Confirma que el contenido sea un PDF real (`%PDF`)
- **Tamaño Mínimo**: Valida que el PDF tenga al menos 100 bytes
- **Formato de Datos**: Remueve automáticamente prefijos como `data:application/pdf;base64,`

### Limitaciones

- **Tamaño del Payload**: Limitado por el tamaño máximo de request HTTP
- **Memoria**: Los PDFs se procesan en memoria (no se almacenan)
- **Performance**: El procesamiento es en tiempo real para cada request

## Respuesta del Servicio

```json
{
  "value": {
    "question": "¿Cuál es el tema principal del documento?",
    "answer": "El documento trata sobre...",
    "sourceDocument": "documento.pdf",
    "model": "gpt-4o",
    "deploymentId": "d123456789",
    "processingMode": "base64",  // "base64" o "storage"
    "wordCount": 1250,
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

## Casos de Uso Recomendados

### Usar Base64 cuando:
- PDFs son temporales o dinámicos
- No quieres almacenar archivos en el servidor
- Necesitas procesar documentos one-time
- Trabajas con documentos sensibles

### Usar Storage cuando:
- PDFs se consultan múltiples veces
- Tienes documentos de referencia permanentes
- Quieres optimizar performance para consultas repetidas
- Necesitas mantener historial de documentos

## Manejo de Errores

```javascript
error: function(oError) {
    var sErrorMessage = "Error desconocido";
    
    if (oError.responseJSON && oError.responseJSON.error) {
        var sError = oError.responseJSON.error.message;
        
        if (sError.includes("Invalid base64 format")) {
            sErrorMessage = "El formato del PDF no es válido";
        } else if (sError.includes("PDF data too small")) {
            sErrorMessage = "El archivo PDF está corrupto o es muy pequeño";
        } else if (sError.includes("missing PDF header")) {
            sErrorMessage = "El archivo no es un PDF válido";
        } else {
            sErrorMessage = "Error procesando el PDF: " + sError;
        }
    }
    
    MessageBox.error(sErrorMessage);
}
```

## Compatibilidad

- ✅ **100% Compatible** con código existente
- ✅ **Sin Breaking Changes** - aplicaciones actuales siguen funcionando
- ✅ **Migración Gradual** - puedes adoptar base64 cuando lo necesites
- ✅ **Misma Interfaz** - misma función, nuevas capacidades

## Consideraciones de Seguridad

- Los PDFs en base64 no se almacenan permanentemente
- El procesamiento es en memoria únicamente
- Validaciones automáticas previenen archivos maliciosos
- Logs detallados para auditoría y debugging
