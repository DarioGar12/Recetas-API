/**
 * js/ui/recipeCard.js
 * Componente de tarjeta de receta con soporte para vista de lista
 */

class RecipeCard {
  constructor() {
    this.template = `
      <article class="recipe-card" data-id="{{id}}">
        <img src="{{image}}" alt="{{title}}" onerror="this.src='https://spoonacular.com/recipeImages/default.jpg'" loading="lazy">
        <div class="body">
          <h3>{{title}}</h3>
          <div class="meta">
            {{#if readyInMinutes}}<span>⏱️ {{readyInMinutes}} min</span>{{/if}}
            {{#if servings}}<span>🍽️ {{servings}} porc.</span>{{/if}}
          </div>
          <div class="ingredients">{{ingredients}}</div>
          <div class="card-actions">
            <a href="recipe-detail.html?id={{id}}" class="btn btn-primary">Ver detalle</a>
            <button class="btn btn-favorite {{#if isFavorite}}heart{{/if}}" data-id="{{id}}" aria-label="{{favLabel}}">
              {{#if isFavorite}}♥{{else}}♡{{/if}}
            </button>
          </div>
        </div>
      </article>
    `;
    
    this.listTemplate = `
      <article class="recipe-card list-item" data-id="{{id}}">
        <img src="{{image}}" alt="{{title}}" onerror="this.src='https://spoonacular.com/recipeImages/default.jpg'" loading="lazy">
        <div class="body">
          <div class="header">
            <h3>{{title}}</h3>
            <div class="meta">
              {{#if readyInMinutes}}<span>⏱️ {{readyInMinutes}} min</span>{{/if}}
              {{#if servings}}<span>🍽️ {{servings}} porc.</span>{{/if}}
            </div>
          </div>
          <div class="ingredients">{{ingredients}}</div>
          <div class="summary">
            <p><strong>Resumen:</strong> {{summary}}</p>
          </div>
          <div class="card-actions">
            <a href="recipe-detail.html?id={{id}}" class="btn btn-primary">Ver detalle completo</a>
            <button class="btn btn-favorite {{#if isFavorite}}heart{{/if}}" data-id="{{id}}" aria-label="{{favLabel}}">
              {{#if isFavorite}}♥{{else}}♡{{/if}}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  static getInstance() {
    if (!window._recipeCardInstance) {
      window._recipeCardInstance = new RecipeCard();
    }
    return window._recipeCardInstance;
  }

  escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  formatTemplate(recipe, isList = false) {
    const isFavorite = window.LocalStorageService?.isFavorite(recipe.id) || false;
    const favLabel = isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos';
    
    // Formatear ingredientes
    let ingredientsText = '';
    if (Array.isArray(recipe.ingredients)) {
      if (recipe.ingredients.length > 0 && typeof recipe.ingredients[0] === 'object') {
        const limited = recipe.ingredients.slice(0, 4);
        ingredientsText = limited.map(ing => 
          ing.original || `${ing.amount || ''} ${ing.unit || ''} ${ing.name || ''}`.trim()
        ).join(', ') + (recipe.ingredients.length > 4 ? '...' : '');
      } else {
        ingredientsText = recipe.ingredients.slice(0, 5).join(', ') + (recipe.ingredients.length > 5 ? '...' : '');
      }
    } else {
      ingredientsText = 'Ingredientes no disponibles';
    }
    
    // Resumen para vista de lista
    const summary = recipe.summary || 'Receta con ingredientes seleccionados. Consulta el detalle para ver instrucciones completas.';

    const template = isList ? this.listTemplate : this.template;
    
    return template
      .replace(/{{id}}/g, this.escapeHtml(recipe.id || ''))
      .replace(/{{title}}/g, this.escapeHtml(recipe.title || 'Sin título'))
      .replace(/{{image}}/g, this.escapeHtml(recipe.image || 'https://spoonacular.com/recipeImages/default.jpg'))
      .replace(/{{ingredients}}/g, this.escapeHtml(ingredientsText))
      .replace(/{{summary}}/g, this.escapeHtml(summary))
      .replace(/{{#if readyInMinutes}}.*?{{\/if}}/g, recipe.readyInMinutes ? `<span>⏱️ ${recipe.readyInMinutes} min</span>` : '')
      .replace(/{{#if servings}}.*?{{\/if}}/g, recipe.servings ? `<span>🍽️ ${recipe.servings} porc.</span>` : '')
      .replace(/{{#if isFavorite}}.*?{{\/if}}/g, isFavorite ? 'heart' : '')
      .replace(/{{#if isFavorite}}♥{{else}}♡{{\/if}}/g, isFavorite ? '♥' : '♡')
      .replace(/{{favLabel}}/g, favLabel);
  }

  async render(container, recipe, isList = false) {
    if (typeof container === 'string') {
      container = document.querySelector(container);
    }
    
    if (!container || !recipe) return null;
    
    const html = this.formatTemplate(recipe, isList);
    const div = document.createElement('div');
    div.innerHTML = html;
    const card = div.firstElementChild;
    
    // Manejar botón de favoritos
    const favBtn = card.querySelector('.btn-favorite');
    if (favBtn) {
      const recipeId = card.getAttribute('data-id');
      
      favBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (!recipeId) return;
        
        if (window.LocalStorageService) {
          window.LocalStorageService.toggleFavorite(recipeId);
          
          // Actualizar UI inmediatamente
          const isNowFavorite = window.LocalStorageService.isFavorite(recipeId);
          favBtn.textContent = isNowFavorite ? '♥' : '♡';
          favBtn.classList.toggle('heart', isNowFavorite);
          favBtn.setAttribute('aria-label', isNowFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos');
          
          // Feedback visual
          favBtn.style.transform = 'scale(1.2)';
          setTimeout(() => {
            favBtn.style.transform = 'scale(1)';
          }, 300);
          
          console.log(`Favorito actualizado: ${recipeId} - ${isNowFavorite ? 'añadido' : 'quitado'}`);
          
          // Disparar evento para que otras partes de la app se actualicen
          const event = new CustomEvent('favoriteUpdated', { 
            detail: { recipeId, isFavorite: isNowFavorite } 
          });
          document.dispatchEvent(event);
        }
      });
      
      // Actualizar estado inicial del botón
      if (window.LocalStorageService) {
        const isFav = window.LocalStorageService.isFavorite(recipeId);
        favBtn.textContent = isFav ? '♥' : '♡';
        favBtn.classList.toggle('heart', isFav);
        favBtn.setAttribute('aria-label', isFav ? 'Quitar de favoritos' : 'Añadir a favoritos');
      }
    }
    
    // Clic en la tarjeta para ver detalle
    card.addEventListener('click', (e) => {
      if (!e.target.closest('.btn-favorite') && !e.target.closest('a')) {
        const recipeId = card.getAttribute('data-id');
        if (recipeId) {
          window.location.href = `recipe-detail.html?id=${encodeURIComponent(recipeId)}`;
        }
      }
    });
    
    container.appendChild(card);
    return card;
  }

  async renderList(container, recipes, isList = false) {
    if (typeof container === 'string') {
      container = document.querySelector(container);
    }
    
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!Array.isArray(recipes) || recipes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>😕 No se encontraron recetas</h3>
          <p>Intenta buscar con términos diferentes</p>
        </div>
      `;
      return;
    }
    
    const limitedRecipes = recipes.slice(0, 12);
    
    for (const recipe of limitedRecipes) {
      await this.render(container, recipe, isList);
    }
  }
}

// Inicializar después de que el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  window.RecipeCard = RecipeCard.getInstance();
  console.log('✅ RecipeCard inicializado');
});