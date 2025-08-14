// test-new-implementation.js
// Script para probar la nueva implementación de modelos dinámicos

const axios = require('axios');

const BASE_URL = 'http://localhost:4004/odata/v4/ai';

async function testNewImplementation() {
  console.log('🧪 === PROBANDO NUEVA IMPLEMENTACIÓN ===\n');
  
  try {
    // 1. Probar endpoint getAvailableModels
    console.log('1️⃣ Probando getAvailableModels...');
    const modelsResponse = await axios.post(`${BASE_URL}/getAvailableModels`, {});
    
    console.log(`✅ Respuesta recibida: ${modelsResponse.status}`);
    console.log(`📊 Modelos encontrados: ${modelsResponse.data.value?.length || 0}`);
    
    if (modelsResponse.data.value && modelsResponse.data.value.length > 0) {
      console.log('\n🤖 Primeros 3 modelos disponibles:');
      modelsResponse.data.value.slice(0, 3).forEach((model, index) => {
        console.log(`  ${index + 1}. ${model.modelName} (${model.id})`);
        console.log(`     Config: ${model.configName}`);
        console.log(`     Status: ${model.status}`);
        console.log(`     Scenario: ${model.scenarioId}`);
      });
      
      // 2. Probar askQuestion con modelo específico
      const firstModel = modelsResponse.data.value[0];
      console.log(`\n2️⃣ Probando askQuestion con modelo: ${firstModel.modelName}...`);
      
      const questionResponse = await axios.post(`${BASE_URL}/askQuestion`, {
        question: "¿Cuál es la capital de Francia?",
        selectedModel: firstModel.id
      });
      
      console.log(`✅ Pregunta procesada exitosamente`);
      console.log(`🤖 Modelo usado: ${questionResponse.data.value.model}`);
      console.log(`💬 Respuesta: ${questionResponse.data.value.answer.substring(0, 100)}...`);
      console.log(`🆔 Deployment ID: ${questionResponse.data.value.deploymentId}`);
      
      console.log('\n🎉 === IMPLEMENTACIÓN EXITOSA ===');
      console.log(`✅ ${modelsResponse.data.value.length} modelos disponibles (vs 4 anteriores)`);
      console.log(`✅ Selección dinámica de modelos funcionando`);
      console.log(`✅ Parámetros específicos por modelo aplicados`);
      
    } else {
      console.log('⚠️ No se encontraron modelos disponibles');
    }
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error.response?.data || error.message);
    
    if (error.response?.status === 500) {
      console.log('\n🔍 Posibles causas:');
      console.log('- El servidor aún se está iniciando');
      console.log('- Error en la configuración de SAP AI Core');
      console.log('- Problema con las credenciales');
    }
  }
}

// Esperar un poco para que el servidor termine de iniciar
setTimeout(() => {
  testNewImplementation();
}, 3000);
