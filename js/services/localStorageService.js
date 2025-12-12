/**
 * js/services/localStorageService.js
 * Servicio de favoritos y historial de búsquedas
 */

(function() {

  // Claves usadas para almacenar datos en localStorage
  const FAVORITES_KEY = 'recetas_favoritas';
  const SEARCH_HISTORY_KEY = 'search_history';
  
  /*Si localStorage no está disponible (modo incógnito estricto, error del navegador, etc.),*/
  function initStorage() {
    try {
      if (!localStorage.getItem(FAVORITES_KEY)) {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([]));
      }
      if (!localStorage.getItem(SEARCH_HISTORY_KEY)) {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify([]));
      }
    } catch (e) {
      console.warn('No se puede usar localStorage, usando fallback en memoria');
      // Variables globales de respaldo para cuando localStorage falla
      window._favoritesFallback = [];
      window._historyFallback = [];
    }
  }

  //        FAVORITOS


  /**
   * Obtiene la lista de favoritos almacenada.
   * Si localStorage no está disponible, usa el fallback.
   */
  function getFavorites() {
    try {
      const data = localStorage.getItem(FAVORITES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return window._favoritesFallback || [];
    }
  }

  /**
   * Verifica si un ID está marcado como favorito.
   * Compara usando String() para evitar problemas entre números/cadenas.
   */
  function isFavorite(id) {
    const favorites = getFavorites();
    return favorites.some(favId => String(favId) === String(id));
  }

  /**
   * Agrega un ID a la lista de favoritos si no existe ya.
   */
  function addFavorite(id) {
    if (!id) return;
    
    const favorites = getFavorites();
    const stringId = String(id);
    
    // Evita duplicados
    if (!favorites.some(favId => String(favId) === stringId)) {
      favorites.push(stringId);
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
      } catch (e) {
        // Fallback en memoria
        window._favoritesFallback = favorites;
      }
    }
  }

  /**
   * Elimina un ID de favoritos.
   */
  function removeFavorite(id) {
    if (!id) return;
    
    const favorites = getFavorites();
    const stringId = String(id);
    
    const newFavorites = favorites.filter(favId => String(favId) !== stringId);
    
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
    } catch (e) {
      window._favoritesFallback = newFavorites;
    }
  }

  /**
   * Alterna el estado de favorito:
   * - Si ya es favorito → lo elimina
   * - Si no lo es → lo agrega
   */
  function toggleFavorite(id) {
    if (!id) return;
    if (isFavorite(id)) {
      removeFavorite(id);
    } else {
      addFavorite(id);
    }
  }

  //     HISTORIAL DE BÚSQUEDAS

  /**
   * Obtiene el historial de búsquedas almacenado.
   */
  function getSearchHistory() {
    try {
      const data = localStorage.getItem(SEARCH_HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return window._historyFallback || [];
    }
  }

  /**
   * Agrega una consulta al historial.
   */
  function addToSearchHistory(query) {
    if (!query || query.length < 2) return;
    
    try {
      const history = getSearchHistory();
      const existsIndex = history.findIndex(item => item.query === query);
      
      // Si ya existe → mover al inicio
      if (existsIndex !== -1) {
        const existing = history.splice(existsIndex, 1)[0];
        history.unshift(existing);
      } else {
        // Si no existe → agregar al inicio
        history.unshift({
          query: query,
          timestamp: Date.now()
        });
      }
      
      // Limitar a máximo 10 elementos
      const trimmedHistory = history.slice(0, 10);
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(trimmedHistory));
    } catch (e) {
      console.warn('Error guardando historial:', e);
    }
  }

  /**
   * Limpia completamente el historial de búsquedas.
   */
  function clearSearchHistory() {
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify([]));
    } catch (e) {
      window._historyFallback = [];
    }
  }

  // Llamado inicial al cargar el archivo
  initStorage();

  // Se exportan las funciones públicamente para uso global
  window.LocalStorageService = {
    // Favoritos
    getFavorites,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    
    // Historial de búsquedas
    getSearchHistory,
    addToSearchHistory,
    clearSearchHistory
  };
  
  console.log('✅ LocalStorageService inicializado correctamente');
})();
