 /* Este controlador maneja TODA la lógica de búsquedas:
 */

(function() {
  const API_KEY = window.appConfig.api.spoonacular.key; 
  // ← Clave de la API obtenida desde la configuración global

  const BASE_URL = window.appConfig.api.spoonacular.baseUrl;
  // ← URL base de la API

  const CACHE_DURATION = 30 * 60 * 1000; // 30 minutos
  // ← Tiempo que cada resultado permanece válido en memoria

  const searchCache = new Map();
  // ← Estructura usada como caché en memoria (clave → resultados + timestamp)

  function getCacheKey(query, filters = {}) {

    // Se crea una clave única por búsqueda + filtros,
    // para que "pasta vegetariana" no choque con "pasta normal".
    const filterString = Object.entries(filters)
      .sort()
      .map(([k, v]) => `${k}=${v}`)
      .join('&');
    return `search_${query.toLowerCase().trim()}_${filterString}`;
  }

  function isCacheValid(timestamp) {

    // Verifica si el caché aún es válido comparando tiempos.
    return Date.now() - timestamp < CACHE_DURATION;
  }

  async function getSuggestions(query) {

    // Función encargada de las sugerencias en tiempo real.
    // Se activa mientras el usuario escribe (debouncing desde UI).
    if (query.length < 2) return [];
    
    try {
      const params = new URLSearchParams({
        apiKey: API_KEY,
        query: query.trim(),
        number: 5
      });

      const response = await fetch(`${BASE_URL}/recipes/autocomplete?${params}`);
      
      if (!response.ok) {
        // Manejo de error con fallback
        const errorData = await response.json().catch(() => null);
        throw new Error(`API Error ${response.status}: ${errorData?.message || response.statusText}`);
      }

      const data = await response.json();

      // Retornamos solo los datos necesarios
      return data.map(item => ({ title: item.title, id: item.id }));
    } catch (error) {
      console.error('Error obteniendo sugerencias:', error);
      return [];
    }
  }

  async function searchExternalAPI(query, filters = {}) {

    // Esta función hace la búsqueda completa en Spoonacular.
    // Pero antes revisa el caché para evitar llamadas innecesarias.
    const cacheKey = getCacheKey(query, filters);
    const cached = searchCache.get(cacheKey);
    
    if (cached && isCacheValid(cached.timestamp)) {
      // ← Retorno desde caché 
      console.log('Cache hit:', query, filters);
      return applyFilters(cached.data, filters);
    }

    try {
      // Preparamos los parámetros de búsqueda
      const params = new URLSearchParams({
        apiKey: API_KEY,
        query: query.trim(),
        number: 12,
        addRecipeInformation: true,
        addRecipeNutrition: true,
        instructionsRequired: true,
        fillIngredients: true
      });

      // Agregar filtros si el usuario los activó
      if (filters.maxTime) {
        params.append('maxReadyTime', filters.maxTime);
      }
      if (filters.vegetarian) {
        params.append('diet', 'vegetarian');
      }

      const response = await fetch(`${BASE_URL}/recipes/complexSearch?${params}`, {
        headers: {
          // ← Encabezado para evitar algunos bloqueos de algunos servers
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(`API Error ${response.status}: ${errorData?.message || response.statusText}`);
      }

      const data = await response.json();

      // Formateamos los datos para que la UI los pueda usar fácilmente
      const formattedResults = formatSpoonacularResults(data.results);
      
      // Guardamos en caché
      searchCache.set(cacheKey, {
        data: formattedResults,
        timestamp: Date.now()
      });
      
      return applyFilters(formattedResults, filters);
    } catch (error) {
      console.error('Error en búsqueda externa:', error);
      throw error;
    }
  }

  function applyFilters(results, filters) {
    
    // Filtros aplicados en el cliente para mayor rapidez.
    return results.filter(recipe => {
      if (filters.maxTime && recipe.readyInMinutes > parseInt(filters.maxTime)) {
        return false;
      }
      if (filters.vegetarian && !recipe.diets.includes('vegetarian')) {
        return false;
      }
      return true;
    });
  }

  function sortResults(results, criteria = 'relevance') {

    // Permite ordenar los resultados según el criterio elegido.
    return [...results].sort((a, b) => {
      switch(criteria) {
        case 'time_asc':
          return (a.readyInMinutes || 0) - (b.readyInMinutes || 0);
        case 'time_desc':
          return (b.readyInMinutes || 0) - (a.readyInMinutes || 0);
        case 'popularity':
          return (b.spoonacularScore || 0) - (a.spoonacularScore || 0);
        default:
          return 0; // Mantener orden original de la API
      }
    });
  }

  function formatSpoonacularResults(results) {

    // Esta función transforma los datos de Spoonacular
    // a un formato estándar usado por toda la aplicación.
    return results.map(recipe => ({
      id: `sp_${recipe.id}`, // ← Estandarizamos ID para evitar conflictos
      title: recipe.title || 'Receta sin título',
      image: recipe.image || 'https://spoonacular.com/recipeImages/default.jpg',
      ingredients: recipe.extendedIngredients?.map(ing => ({
        name: ing.name || 'Ingrediente desconocido',
        amount: ing.amount || 1,
        unit: ing.unit || '',
        original: ing.original || `${ing.amount || 1} ${ing.unit || ''} ${ing.name || ''}`.trim()
      })) || [],
      steps: recipe.analyzedInstructions?.[0]?.steps?.map(step => step.step) || 
             recipe.instructions?.split(/\.|\n/).filter(step => step.trim()) || 
             ['Instrucciones no disponibles'],
      nutrition: {
        calories: Math.round(recipe.nutrition?.nutrients?.find(n => n.name === 'Calories')?.amount || 0),
        protein_g: Math.round(recipe.nutrition?.nutrients?.find(n => n.name === 'Protein')?.amount || 0),
        fat_g: Math.round(recipe.nutrition?.nutrients?.find(n => n.name === 'Fat')?.amount || 0),
        carbs_g: Math.round(recipe.nutrition?.nutrients?.find(n => n.name === 'Carbohydrates')?.amount || 0)
      },
      readyInMinutes: recipe.readyInMinutes || 0,
      servings: recipe.servings || 1,
      diets: recipe.diets || [],
      cuisines: recipe.cuisines || [],
      sourceUrl: recipe.sourceUrl || '#',
      spoonacularId: recipe.id,
      spoonacularScore: recipe.spoonacularScore || 0
    }));
  }

  window.SearchController = {
    search: searchExternalAPI,     // ← Búsqueda principal
    getSuggestions,                // ← Sugerencias en tiempo real
    sortResults,                   // ← Ordenamiento
    clearCache: () => searchCache.clear(), // ← Limpiar caché
    getCacheSize: () => searchCache.size   // ← Monitorizar peso del caché
  };
})();
