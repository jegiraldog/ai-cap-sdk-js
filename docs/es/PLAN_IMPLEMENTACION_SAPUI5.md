# Plan de Implementación - Aplicación SAPUI5 para AI CAP SDK

## Descripción General

Este documento proporciona un plan detallado para implementar una aplicación SAPUI5 independiente que consuma los servicios del proyecto AI CAP SDK desde SAP Business Application Studio (BAS).

## ✅ Plan Estratégico Completo

### 📋 Fases del Proyecto

1. __Configuración del Entorno__ - Setup de SAP BAS y workspace
2. __Creación del Proyecto__ - Generación con Fiori tools
3. __Configuración de Conectividad__ - Conexión con tu backend CAP
4. __Implementación de Componentes__ - Estructura de vistas y controladores
5. __Internacionalización__ - Configuración i18n
6. __Build y Deploy__ - Configuración para producción
7. __Testing__ - Setup de pruebas
8. __Despliegue BTP__ - Configuración MTA y Cloud Foundry

### 🎯 Arquitectura Definida

- __Frontend SAPUI5__ independiente en SAP BAS
- __Backend CAP__ (tu proyecto actual) como API provider
- __Comunicación__ vía OData v4 endpoints existentes
- __Separación clara__ de responsabilidades

### 📁 Estructura del Proyecto

- Layout completo de carpetas y archivos
- Configuraciones necesarias (manifest.json, ui5.yaml, etc.)
- Ejemplos de código para componentes principales
- Configuración de routing y navegación


## Arquitectura de la Solución

```
┌─────────────────────┐    HTTP/OData v4    ┌─────────────────────┐
│   SAPUI5 Frontend   │ ◄─────────────────► │   CAP Backend       │
│   (SAP BAS)         │                     │   (ai-cap-sdk-js)   │
├─────────────────────┤                     ├─────────────────────┤
│ • Chat General      │                     │ • AI Service        │
│ • Análisis PDF      │                     │ • PDF Processor     │
│ • Selector Modelos  │                     │ • Model Selection   │
│ • UI5 Controls      │                     │ • OData Endpoints   │
└─────────────────────┘                     └─────────────────────┘
```

## Fase 1: Configuración del Entorno

### 1.1 Preparación de SAP Business Application Studio

#### Acceso y Configuración
1. **Acceder a SAP BAS**
   - URL: `https://[subaccount].eu10.applicationstudio.cloud.sap/`
   - Login con credenciales SAP BTP

2. **Crear Dev Space**
   ```
   Tipo: SAP Fiori
   Nombre: ai-cap-ui5-frontend
   Extensiones adicionales:
   - SAP Fiori Tools
   - CDS Tools
   - MTA Tools
   - HTML5 Application Deployer
   ```

3. **Configurar Workspace**
   ```bash
   # Crear directorio del proyecto
   mkdir ai-cap-ui5-app
   cd ai-cap-ui5-app
   ```

### 1.2 Verificación de Conectividad con Backend CAP

#### Configuración de Proxy Local (Desarrollo)
```json
// En .vscode/settings.json del workspace BAS
{
  "fiori.preview": {
    "ui5": {
      "url": "https://ui5.sap.com"
    }
  },
  "proxy": {
    "/odata/v4/ai/*": {
      "target": "http://localhost:4004",
      "changeOrigin": true,
      "logLevel": "debug"
    },
    "/upload-pdf": {
      "target": "http://localhost:4004",
      "changeOrigin": true
    }
  }
}
```

## Fase 2: Creación del Proyecto SAPUI5

### 2.1 Generación del Proyecto Base

#### Usando Fiori Application Generator
```bash
# Instalar generador si no está disponible
npm install -g @sap/generator-fiori

# Generar aplicación
yo @sap/fiori
```

#### Configuración del Generador
```
Template: SAP Fiori Freestyle
Application Type: SAPUI5 freestyle
Module name: ai-cap-frontend
Application title: AI CAP SDK Frontend
Application namespace: com.sap.aicap
Description: Frontend para AI CAP SDK con chat y análisis PDF
Project folder path: ./
Add deployment configuration: Yes
Add FLP configuration: Yes
Configure advanced options: Yes
```

### 2.2 Estructura del Proyecto Generado

```
ai-cap-frontend/
├── webapp/
│   ├── controller/
│   │   └── App.controller.js
│   ├── view/
│   │   └── App.view.xml
│   ├── model/
│   │   └── models.js
│   ├── css/
│   │   └── style.css
│   ├── i18n/
│   │   ├── i18n.properties
│   │   └── i18n_es.properties
│   ├── test/
│   ├── manifest.json
│   └── index.html
├── package.json
├── ui5.yaml
└── xs-app.json
```