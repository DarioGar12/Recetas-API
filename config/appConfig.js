// config/appConfig.js
window.appConfig = {
  api: {
    spoonacular: {
      key: 'e59a851039a14a9e9b10d5d6d1a668c6',  // TU API KEY
      baseUrl: 'https://api.spoonacular.com'  // CORREGIDO: SIN ESPACIOS AL FINAL
    }
  },
  features: {
    useExternalAPI: true,  // Activar APIs externas
    enableRouter: true,    // Navegación SPA
    cacheResults: true     // Caché para mejor rendimiento
  },
  analytics: {
    enabled: false           // Sin seguimiento para tarea universitaria
  }
};