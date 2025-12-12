/*js/ui/recipeDetail.js */

(function() {
  function render(container, recipe) {
    if (!container || !recipe) {
      if (container) {
        container.innerHTML = '<p>Receta no encontrada</p>';
      }
      return;
    }

    const html = `
      <article class="recipe-detail">
        <h1>${Utils.escapeHtml(recipe.title)}</h1>
        <img src="${recipe.image || 'assets/images/placeholder.jpg'}" 
             alt="${Utils.escapeHtml(recipe.title)}" 
             class="recipe-image">
        
        <div class="recipe-content">
          <section>
            <h2>Ingredientes</h2>
            <ul>
              ${recipe.ingredients?.map(ing => `<li>${Utils.escapeHtml(ing)}</li>`).join('') || '<li>No hay ingredientes</li>'}
            </ul>
          </section>
          
          <section>
            <h2>Instrucciones</h2>
            <ol>
              ${recipe.steps?.map(step => `<li>${Utils.escapeHtml(step)}</li>`).join('') || '<li>No hay instrucciones</li>'}
            </ol>
          </section>
          
          <section>
            <h2>Información Nutricional</h2>
            <p>Calorías: ${recipe.nutrition?.calories || '-'} kcal</p>
            <p>Proteínas: ${recipe.nutrition?.protein_g || '-'} g</p>
            <p>Grasas: ${recipe.nutrition?.fat_g || '-'} g</p>
          </section>
        </div>
      </article>
    `;

    container.innerHTML = html;
  }

  function renderNotFound(container, id) {
    if (container) {
      container.innerHTML = `
        <div class="not-found">
          <h2>Receta no encontrada</h2>
          <p>No se encontró la receta con ID: ${Utils.escapeHtml(id)}</p>
          <a href="index.html" class="btn">Volver al inicio</a>
        </div>
      `;
    }
  }

  window.RecipeDetail = { render, renderNotFound };
})();