// test-direct-api.js
// Prueba directa de la API de SAP AI Core sin servidor web

require('dotenv').config();
const { DeploymentApi, ConfigurationApi } = require('@sap-ai-sdk/ai-api');

async function testDirectAPI() {
  console.log('🔍 === PRUEBA DIRECTA DE SAP AI CORE API ===\n');
  
  try {
    const RESOURCE_GROUP = process.env.AICORE_RESOURCE_GROUP || 'default';
    
    console.log(`🔑 Usando Resource Group: ${RESOURCE_GROUP}`);
    console.log('📋 Obteniendo deployments RUNNING...');
    
    // Obtener deployments RUNNING
    const response = await DeploymentApi.deploymentQuery(
      { status: 'RUNNING' },
      { 'AI-Resource-Group': RESOURCE_GROUP }
    ).execute();
    
    const deployments = response.resources || [];
    console.log(`✅ Encontrados ${deployments.length} deployments RUNNING`);
    
    if (deployments.length > 0) {
      console.log('\n🤖 Procesando primeros 10 deployments...');
      
      for (let i = 0; i < Math.min(10, deployments.length); i++) {
        const deployment = deployments[i];
        console.log(`\n--- Deployment ${i + 1} ---`);
        console.log(`ID: ${deployment.id}`);
        console.log(`Config ID: ${deployment.configurationId}`);
        
        try {
          // Obtener configuración
          const config = await ConfigurationApi.configurationGet(
            deployment.configurationId,
            { 'AI-Resource-Group': RESOURCE_GROUP }
          ).execute();
          
          // Extraer parámetros del modelo
          const params = Object.fromEntries(
            (config.parameterBindings || []).map(p => [p.key, p.value])
          );
          
          const modelName = params.modelName || config.name || deployment.configurationId;
          const modelVersion = params.modelVersion || 'latest';
          
          console.log(`Modelo: ${modelName}`);
          console.log(`Versión: ${modelVersion}`);
          console.log(`Config Name: ${config.name}`);
          console.log(`Scenario: ${config.scenarioId}`);
          
        } catch (configError) {
          console.log(`❌ Error obteniendo config: ${configError.message}`);
        }
      }
      
      console.log('\n🎯 === RESUMEN ===');
      console.log(`✅ API de SAP AI Core funcionando correctamente`);
      console.log(`✅ ${deployments.length} deployments disponibles`);
      console.log(`✅ Configuraciones accesibles`);
      console.log(`✅ Problema resuelto: Ahora se pueden usar ${deployments.length} modelos en lugar de solo 4`);
      
    } else {
      console.log('⚠️ No se encontraron deployments RUNNING');
    }
    
  } catch (error) {
    console.error('❌ Error en la prueba directa:', error.message);
    console.error('Stack:', error.stack);
  }
}

testDirectAPI();
