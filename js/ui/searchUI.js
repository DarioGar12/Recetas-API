/**
 * js/ui/searchUI.js
 * UI de búsqueda con animaciones, filtros, historial y sugerencias
 */

(function() {
  const DEBOUNCE_DELAY = 300; // Retraso de escritura
  let searchTimeout = null;
  let currentResults = []; // Resultados actuales
  let currentView = 'grid'; // Vista por defecto
  let currentSort = 'relevance'; // Orden por defecto

  function init(opts = {}) {
    // Elementos principales
    const input = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearBtn');
    const form = document.getElementById('searchForm');
    const resultsContainer = document.getElementById('results');
    const noResultsContainer = document.getElementById('noResults');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const suggestionsContainer = document.getElementById('suggestionsContainer');
    const timeFilter = document.getElementById('timeFilter');
    const vegetarianFilter = document.getElementById('vegetarianFilter');
    const sortSelect = document.getElementById('sortSelect');
    const gridViewBtn = document.getElementById('gridView');
    const listViewBtn = document.getElementById('listView');
    const clearHistoryBtn = document.getElementById('clearHistory');
    const ingredientSearchBtn = document.getElementById('ingredientSearchBtn');
    const findRecipesBtn = document.getElementById('findRecipesBtn');
    const ingredientInput = document.getElementById('ingredientInput');

    if (!input || !resultsContainer) {
      console.error('SearchUI: faltan elementos');
      return;
    }

    // Cambiar vista (grid / lista)
    if (gridViewBtn && listViewBtn) {
      gridViewBtn.addEventListener('click', () => {
        currentView = 'grid';
        updateViewButtons();
        renderResults(currentResults);
      });
      
      listViewBtn.addEventListener('click', () => {
        currentView = 'list';
        updateViewButtons();
        renderResults(currentResults);
      });
    }

    // Ordenar resultados
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        const sorted = window.SearchController.sortResults(currentResults, currentSort);
        renderResults(sorted);
        animateSortChange();
      });
    }

    // Filtro tiempo
    if (timeFilter) {
      timeFilter.addEventListener('change', applyFilters);
    }
    // Filtro vegetariano
    if (vegetarianFilter) {
      vegetarianFilter.addEventListener('change', applyFilters);
    }

    // Búsqueda al enviar formulario
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      performSearch(input.value.trim());
    });

    // Input con debounce + sugerencias
    input.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      
      // Mostrar botón limpiar
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', query.length === 0);
      }
      
      // Mostrar sugerencias
      if (query.length >= 2 && suggestionsContainer) {
        showSuggestions(query);
      } else if (suggestionsContainer) {
        suggestionsContainer.innerHTML = '';
        suggestionsContainer.style.display = 'none';
      }
      
      if (query.length < 2) {
        if (noResultsContainer) noResultsContainer.classList.add('hidden');
        return;
      }
      
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        performSearch(query);
      }, DEBOUNCE_DELAY);
    });

    // Ocultar sugerencias
    document.addEventListener('click', (e) => {
      if (suggestionsContainer && !e.target.closest('.search-container')) {
        suggestionsContainer.innerHTML = '';
        suggestionsContainer.style.display = 'none';
      }
    });

    // Mostrar historial
    renderSearchHistory();
    if (clearHistoryBtn) {
      clearHistoryBtn.addEventListener('click', () => {
        window.LocalStorageService.clearSearchHistory();
        renderSearchHistory();
      });
    }

    // Toggle búsqueda por ingredientes
    if (ingredientSearchBtn) {
      ingredientSearchBtn.addEventListener('click', () => {
        const container = document.getElementById('ingredientSearchContainer');
        if (container) container.classList.toggle('hidden');
      });
    }

    // Búsqueda por ingredientes
    if (findRecipesBtn && ingredientInput) {
      findRecipesBtn.addEventListener('click', () => {
        const ingredients = ingredientInput.value.trim();
        if (ingredients) performIngredientSearch(ingredients);
      });

      ingredientInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const ingredients = ingredientInput.value.trim();
          if (ingredients) performIngredientSearch(ingredients);
        }
      });
    }

    // Animación de controles
    setTimeout(() => {
      const controls = document.querySelector('.results-controls');
      if (controls) {
        controls.style.opacity = '1';
        controls.style.transform = 'translateY(0)';
      }
    }, 300);
  }

  // Animación contador
  function animateResultsCount() {
    const controls = document.querySelector('.results-controls');
    if (controls) {
      controls.classList.add('new-results');
      setTimeout(() => controls.classList.remove('new-results'), 500);
    }
  }

  // Animar cambio orden
  function animateSortChange() {
    const select = document.getElementById('sortSelect');
    if (select) {
      select.classList.add('changed');
      setTimeout(() => select.classList.remove('changed'), 300);
    }
  }

  // Actualizar botones vista
  function updateViewButtons() {
    const gridViewBtn = document.getElementById('gridView');
    const listViewBtn = document.getElementById('listView');
    
    if (gridViewBtn && listViewBtn) {
      gridViewBtn.classList.toggle('active', currentView === 'grid');
      listViewBtn.classList.toggle('active', currentView === 'list');
    }
  }

  // Mostrar sugerencias API
  async function showSuggestions(query) {
    const suggestionsContainer = document.getElementById('suggestionsContainer');
    if (!suggestionsContainer) return;

    try {
      const suggestions = await window.SearchController.getSuggestions(query);
      
      // Renderizar sugerencias
      if (suggestions.length > 0) {
        suggestionsContainer.innerHTML = suggestions.map(suggestion => `
          <div class="suggestion-item" data-id="${suggestion.id}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M9 11a3 3 0 1 1 6 0a3 3 0 0 1-6 0z"></path>
              <path d="M22 12c-2.667 4.667-7.333 7.333-14 8M9 12a3 3 0 1 1 6 0"></path>
            </svg>
            <div class="suggestion-content">
              <div class="title">${suggestion.title}</div>
              <div class="subtitle">Receta sugerida</div>
            </div>
          </div>
        `).join('');
        
        suggestionsContainer.style.display = 'block';
        
        // Eventos de sugerencias
        suggestionsContainer.querySelectorAll('.suggestion-item').forEach(item => {
          item.addEventListener('click', () => {
            const input = document.getElementById('searchInput');
            input.value = item.querySelector('.title').textContent;
            suggestionsContainer.style.display = 'none';
            performSearch(input.value);
          });
        });
      } else {
        suggestionsContainer.innerHTML = '';
        suggestionsContainer.style.display = 'none';
      }
    } catch (error) {
      console.error('Error sugerencias:', error);
      suggestionsContainer.innerHTML = '';
      suggestionsContainer.style.display = 'none';
    }
  }

  // Mostrar historial
  function renderSearchHistory() {
    const historyContainer = document.getElementById('searchHistory');
    if (!historyContainer) return;

    const history = window.LocalStorageService.getSearchHistory();
    
    if (history.length > 0) {
      historyContainer.innerHTML = `
        <div class="search-history">
          <div class="history-title">
            <h3>Historial de búsquedas</h3>
            <button id="clearHistory" class="btn btn-sm">Limpiar</button>
          </div>
          <div class="history-list">
            ${history.map(item => `
              <span class="history-item" data-query="${item.query}">
                ${item.query}
              </span>
            `).join('')}
          </div>
        </div>
      `;
      
      // Click en ítems del historial
      historyContainer.querySelectorAll('.history-item').forEach(item => {
        item.addEventListener('click', () => {
          const query = item.getAttribute('data-query');
          const input = document.getElementById('searchInput');
          input.value = query;
          performSearch(query);
        });
      });

      // Botón limpiar
      document.getElementById('clearHistory')?.addEventListener('click', () => {
        window.LocalStorageService.clearSearchHistory();
        renderSearchHistory();
      });
    } else {
      historyContainer.innerHTML = '';
    }
  }

  // Aplicar filtros activos
  function applyFilters() {
    const timeFilter = document.getElementById('timeFilter');
    const vegetarianFilter = document.getElementById('vegetarianFilter');
    
    const filters = {
      maxTime: timeFilter?.value || null,
      vegetarian: vegetarianFilter?.checked || false
    };
    
    if (currentResults.length > 0) {
      const filtered = window.SearchController.sortResults(
        currentResults.filter(recipe => {
          if (filters.maxTime && recipe.readyInMinutes > parseInt(filters.maxTime)) return false;
          if (filters.vegetarian && !recipe.diets.includes('vegetarian')) return false;
          return true;
        }),
        currentSort
      );
      
      renderResults(filtered);
    }
  }

  // Búsqueda normal
  async function performSearch(query) {
    const resultsContainer = document.getElementById('results');
    const noResultsContainer = document.getElementById('noResults');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const searchTermElement = noResultsContainer?.querySelector('.search-term');
    const suggestionsContainer = document.getElementById('suggestionsContainer');
    const resultsCountElement = document.getElementById('resultsCount');

    // Ocultar sugerencias
    if (suggestionsContainer) suggestionsContainer.style.display = 'none';

    if (loadingIndicator) loadingIndicator.classList.remove('hidden');
    if (noResultsContainer) noResultsContainer.classList.add('hidden');
    if (resultsCountElement) resultsCountElement.textContent = '0';

    try {
      // Obtener filtros
      const timeFilter = document.getElementById('timeFilter');
      const vegetarianFilter = document.getElementById('vegetarianFilter');
      
      const filters = {
        maxTime: timeFilter?.value || null,
        vegetarian: vegetarianFilter?.checked || false
      };

      const results = await window.SearchController.search(query, filters);

      // Guardar en historial
      window.LocalStorageService.addToSearchHistory(query);
      renderSearchHistory();
      
      currentResults = results;

      // Mostrar sin resultados
      if (results.length === 0) {
        resultsContainer.innerHTML = '';
        if (noResultsContainer && searchTermElement) {
          searchTermElement.textContent = query;
          noResultsContainer.classList.remove('hidden');
        }
        if (resultsCountElement) resultsCountElement.textContent = '0';
      } else {
        if (resultsCountElement) resultsCountElement.textContent = results.length;
        renderResults(results);
      }
    } catch (error) {
      console.error('Error en búsqueda:', error);

      // Error API
      if (error.message.includes('405') || error.message.includes('Method Not Allowed')) {
        resultsContainer.innerHTML = `
          <div class="error-container">
            <div class="error-icon">⚠️</div>
            <h3 class="error-title">Error de API</h3>
            <p class="error-message">Límite diario o fallo de conexión</p>
            <button class="retry-btn" id="retrySearchBtn">Reintentar</button>
          </div>
        `;
      } else {
        resultsContainer.innerHTML = `
          <div class="error-container">
            <div class="error-icon">❌</div>
            <h3 class="error-title">Error en la búsqueda</h3>
            <p class="error-message">${error.message}</p>
            <button class="retry-btn" id="retrySearchBtn">Reintentar</button>
          </div>
        `;
      }

      // Botón reintentar
      document.getElementById('retrySearchBtn')?.addEventListener('click', () => {
        const currentQuery = document.getElementById('searchInput')?.value.trim();
        if (currentQuery && currentQuery.length >= 2) {
          performSearch(currentQuery);
        }
      });

      if (resultsCountElement) resultsCountElement.textContent = '0';
    } finally {
      if (loadingIndicator) loadingIndicator.classList.add('hidden');
    }
  }

  // Búsqueda por ingredientes
  async function performIngredientSearch(ingredients) {
    const resultsContainer = document.getElementById('results');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const resultsCountElement = document.getElementById('resultsCount');
    
    if (loadingIndicator) loadingIndicator.classList.remove('hidden');
    if (resultsCountElement) resultsCountElement.textContent = '0';

    try {
      // Separar ingredientes
      const ingredientList = ingredients.split(',')
        .map(ing => ing.trim())
        .filter(ing => ing.length > 0);
      
      if (ingredientList.length === 0) {
        alert('Ingrese al menos un ingrediente');
        return;
      }
      
      const query = ingredientList.join(', ');
      const results = await window.SearchController.search(query);
      
      currentResults = results;

      if (results.length === 0) {
        resultsContainer.innerHTML = `
          <div class="no-results show">
            <p>No se encontraron recetas con: "${query}"</p>
          </div>
        `;
        if (resultsCountElement) resultsCountElement.textContent = '0';
      } else {
        resultsContainer.innerHTML = `<h3>Recetas con: ${query}</h3>`;
        if (resultsCountElement) resultsCountElement.textContent = results.length;
        renderResults(results);
      }
      
      // Guardar en historial
      window.LocalStorageService.addToSearchHistory(`Ingredientes: ${query}`);
      renderSearchHistory();
      
    } catch (error) {
      console.error('Error ingredientes:', error);
      resultsContainer.innerHTML = `
        <div class="error-container">
          <h3>Error</h3>
          <p>${error.message}</p>
        </div>
      `;
      if (resultsCountElement) resultsCountElement.textContent = '0';
    } finally {
      if (loadingIndicator) loadingIndicator.classList.add('hidden');
    }
  }

  // Renderizar resultados
  function renderResults(results) {
    const resultsContainer = document.getElementById('results');
    if (!resultsContainer) return;

    const sorted = window.SearchController.sortResults(results, currentSort);
    resultsContainer.innerHTML = '';
    
    // Si existe RecipeCard
    if (window.RecipeCard) {
      if (currentView === 'grid') {
        resultsContainer.classList.add('results-grid');
        resultsContainer.classList.remove('list-view');
      } else {
        resultsContainer.classList.remove('results-grid');
        resultsContainer.classList.add('list-view');
      }
      
      window.RecipeCard.renderList(resultsContainer, sorted, currentView === 'list');
    } else {
      // Fallback simple
      sorted.forEach(recipe => {
        const card = document.createElement('div');
        card.className = `recipe-card ${currentView === 'list' ? 'list-item' : ''}`;
        card.innerHTML = `
          <img src="${recipe.image || 'https://spoonacular.com/recipeImages/default.jpg'}" 
               alt="${recipe.title}" 
               loading="lazy"
               onerror="this.src='https://spoonacular.com/recipeImages/default.jpg'">
          <div class="body">
            <div class="header">
              <h3>${recipe.title}</h3>
              <div class="meta">
                ${recipe.readyInMinutes ? `<span>⏱️ ${recipe.readyInMinutes} min</span>` : ''}
                ${recipe.servings ? `<span>🍽️ ${recipe.servings} porc.</span>` : ''}
              </div>
            </div>
            <div class="ingredients">
              ${recipe.ingredients.slice(0, 3).map(ing => 
                typeof ing === 'object' ? ing.original || ing.name : ing
              ).join(', ') + (recipe.ingredients.length > 3 ? '...' : '')}
            </div>
            <div class="card-actions">
              <a href="recipe-detail.html?id=${recipe.id}" class="btn btn-primary">Ver detalle</a>
              <button class="btn btn-favorite" data-id="${recipe.id}">♡</button>
            </div>
          </div>
        `;
        resultsContainer.appendChild(card);
      });
    }
    
    const countElement = document.getElementById('resultsCount');
    if (countElement) countElement.textContent = results.length;
    
    animateResultsCount();
  }

  window.SearchUI = { init };
})();
