/**
 * js/controllers/favoritesController.js
 * Controlador de favoritos 
 */

(function() {
  const API_KEY = window.appConfig.api.spoonacular.key;
  const BASE_URL = window.appConfig.api.spoonacular.baseUrl;
  
  async function init(opts = {}) {
    const container = document.querySelector(opts.containerSelector || '#favoritesContainer');
    if (!container) {
      console.error('Contenedor de favoritos no encontrado');
      return;
    }

    container.innerHTML = `
      <div class="loading-favorites">
        <div class="spinner"></div>
        <p>Cargando favoritos...</p>
      </div>
    `;

    try {
      const favIds = window.LocalStorageService?.getFavorites() || [];
      
      if (favIds.length === 0) {
        container.innerHTML = `
          <div class="empty-favorites">
            <h2>❤️ No tienes recetas favoritas</h2>
            <p>Busca recetas en la página principal y haz clic en el corazón ♡ para guardarlas aquí</p>
            <a href="index.html" class="btn btn-primary">Ir a buscar recetas</a>
          </div>
        `;
        return;
      }

      // Mostrar mensaje de carga
      container.innerHTML = `
        <div class="loading-favorites">
          <div class="spinner"></div>
          <p>Cargando ${favIds.length} receta${favIds.length > 1 ? 's' : ''} favorita${favIds.length > 1 ? 's' : ''}...</p>
        </div>
      `;

      // Obtener detalles de las recetas favoritas
      const favoriteRecipes = [];
      
      for (const id of favIds) {
        try {
          // Si es una receta de Spoonacular (empieza con sp_)
          if (id.startsWith('sp_')) {
            const spoonacularId = id.replace('sp_', '');
            const recipe = await fetchSpoonacularRecipe(spoonacularId);
            if (recipe) {
              favoriteRecipes.push(recipe);
            }
          } 
          // Si es una receta local 
          else {
            console.warn(`Receta local no soportada: ${id}`);
          }
        } catch (error) {
          console.warn(`Error cargando receta favorita ${id}:`, error);
        }
      }

      if (favoriteRecipes.length === 0) {
        container.innerHTML = `
          <div class="empty-favorites">
            <h2>❌ No se pudieron cargar las recetas favoritas</h2>
            <p>Es posible que las recetas ya no estén disponibles en la API o haya problemas de conexión</p>
            <button class="btn btn-primary" id="reloadFavoritesBtn">Recargar favoritos</button>
          </div>
        `;
        
        // Agregar evento al botón de recargar
        document.getElementById('reloadFavoritesBtn')?.addEventListener('click', () => {
          init(opts);
        });
        
        return;
      }

      // Renderizar las recetas favoritas
      container.innerHTML = '';
      
      if (window.RecipeCard) {
        await window.RecipeCard.renderList(container, favoriteRecipes);
        
        // Agregar evento para quitar de favoritos
        container.addEventListener('click', (e) => {
          if (e.target.closest('.btn-favorite')) {
            const card = e.target.closest('.recipe-card');
            if (card) {
              const id = card.getAttribute('data-id');
              if (id && window.LocalStorageService) {
                window.LocalStorageService.removeFavorite(id);
                // Recargar la lista
                init(opts);
              }
            }
          }
        });
        
        // Manejar evento de actualización de favoritos
        document.addEventListener('favoriteUpdated', (e) => {
          const { recipeId, isFavorite } = e.detail;
          const card = container.querySelector(`.recipe-card[data-id="${recipeId}"]`);
          if (card && !isFavorite) {
            // Si se quitó de favoritos, eliminar la tarjeta
            card.remove();
            
            // Si no quedan favoritos, mostrar mensaje vacío
            if (container.children.length === 0) {
              container.innerHTML = `
                <div class="empty-favorites">
                  <h2>❤️ No tienes recetas favoritas</h2>
                  <p>Todas tus recetas favoritas han sido eliminadas</p>
                  <a href="index.html" class="btn btn-primary">Buscar más recetas</a>
                </div>
              `;
            }
          }
        });
      } else {
        // Fallback simple
        favoriteRecipes.forEach(recipe => {
          const card = document.createElement('div');
          card.className = 'recipe-card';
          card.innerHTML = `
            <h3>${recipe.title}</h3>
            <p>${recipe.ingredients?.slice(0, 3).join(', ') || 'Ingredientes no disponibles'}...</p>
            <div class="card-actions">
              <a href="recipe-detail.html?id=${recipe.id}" class="btn btn-primary">Ver detalle</a>
              <button class="btn btn-favorite heart" data-id="${recipe.id}">♥</button>
            </div>
          `;
          container.appendChild(card);
        });
      }

    } catch (error) {
      console.error('Error cargando favoritos:', error);
      container.innerHTML = `
        <div class="error-container centered">
          <div class="error-icon centered">❌</div>
          <h3 class="error-title centered">Error al cargar favoritos</h3>
          <p class="error-message centered">${error.message || 'Hubo un problema al cargar tus recetas favoritas'}</p>
          <button class="retry-btn centered" id="retryFavoritesBtn">🔄 Reintentar</button>
        </div>
      `;
      
      document.getElementById('retryFavoritesBtn')?.addEventListener('click', () => {
        init(opts);
      });
    }
  }

  async function fetchSpoonacularRecipe(id) {
    const url = `${BASE_URL}/recipes/${id}/information`;
    const params = new URLSearchParams({
      apiKey: API_KEY,
      includeNutrition: true
    });

    const response = await fetch(`${url}?${params}`);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(`Error ${response.status}: ${errorData?.message || 'Receta no encontrada'}`);
    }

    const data = await response.json();
    
    return {
      id: `sp_${data.id}`,
      title: data.title,
      image: data.image,
      ingredients: data.extendedIngredients.map(ing => ({
        name: ing.name,
        amount: ing.amount,
        unit: ing.unit,
        original: ing.original
      })),
      steps: data.analyzedInstructions?.[0]?.steps?.map(step => step.step) || [],
      nutrition: {
        calories: data.nutrition?.nutrients?.find(n => n.name === 'Calories')?.amount || 0,
        protein_g: data.nutrition?.nutrients?.find(n => n.name === 'Protein')?.amount || 0,
        fat_g: data.nutrition?.nutrients?.find(n => n.name === 'Fat')?.amount || 0
      },
      readyInMinutes: data.readyInMinutes,
      servings: data.servings
    };
  }

  window.FavoritesController = { init };
  
  // Inicializar automáticamente cuando el DOM esté listo
  document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('favorites.html')) {
      if (typeof window.FavoritesController !== 'undefined') {
        FavoritesController.init({
          containerSelector: '#favoritesContainer'
        });
      }
    }
  });
})();