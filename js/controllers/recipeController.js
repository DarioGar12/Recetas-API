/* Este archivo es el controlador encargado de obtener
 * exclusivamente la información detallada de una receta
 * usando la API de Spoonacular.
 */

(function() {
  const API_KEY = window.appConfig.api.spoonacular.key; 
  // ← Obtiene la API Key desde la configuración centralizada.

  const BASE_URL = window.appConfig.api.spoonacular.baseUrl;
  // ← URL base de la API, también desde configuración global.
  
  async function getRecipeById(id) {

    // Esta función recibe un ID de receta y consulta Spoonacular.
    // También limpia IDs con prefijo 'sp_' que usamos internamente.

    // Eliminar prefijo 'sp_' si existe
    const cleanId = id.startsWith('sp_') ? id.replace('sp_', '') : id;
    
    // Hacemos la solicitud a Spoonacular para obtener toda la info
    const response = await fetch(`${BASE_URL}/recipes/${cleanId}/information?apiKey=${API_KEY}&includeNutrition=true`);
    
    if (!response.ok) {
      // Si hay un error, lanzamos mensaje personalizado
      throw new Error(`Error ${response.status}: Receta no encontrada`);
    }
    
    // Convertimos la respuesta a JSON
    const data = await response.json();


    // Aquí transformamos la respuesta para quedarnos solo con los datos
    // que realmente vamos a usar en la interfaz.
    return {
      id: data.id,
      title: data.title,
      image: data.image,
      ingredients: data.extendedIngredients.map(ing => ing.name),
      steps: data.analyzedInstructions[0]?.steps.map(step => step.step) || [],
      nutrition: {
        calories: data.nutrition?.nutrients?.find(n => n.name === 'Calories')?.amount || 0,
        protein_g: data.nutrition?.nutrients?.find(n => n.name === 'Protein')?.amount || 0,
        fat_g: data.nutrition?.nutrients?.find(n => n.name === 'Fat')?.amount || 0
      }
    };
  }

  function getIdFromQuery() {

    // Esta función toma el ID que viene en la URL,
    // por ejemplo: recipe.html?id=123
    return new URLSearchParams(window.location.search).get('id');
  }

  async function initFromQuery() {

    // Esta función inicializa la página de detalle,
    // obtiene el ID desde la URL y carga la receta.
    const id = getIdFromQuery();
    const container = document.getElementById('recipeContainer');
    
    if (!id || !container) {
      // Si no hay ID o falta el contenedor, mostramos error básico
      container.innerHTML = '<p>ID de receta no proporcionado</p>';
      return;
    }

    // Mostramos un loader mientras se obtiene la información
    container.innerHTML = `
      <div class="loading-detail">
        <div class="spinner"></div>
        <p>Cargando receta...</p>
      </div>
    `;

    try {
      // Intentamos obtener la receta y luego la mostramos
      const recipe = await getRecipeById(id);
      renderRecipe(container, recipe);

    } catch (error) {
      // Manejo de errores si falló la API
      container.innerHTML = `
        <div class="error-container">
          <h2>Error al cargar la receta</h2>
          <p>${error.message}</p>
          <a href="index.html" class="btn btn-primary">Volver al inicio</a>
        </div>
      `;
    }
  }

  function renderRecipe(container, recipe) {

    // Esta función recibe los datos ya procesados
    // y genera todo el HTML del detalle de la receta.
    container.innerHTML = `
      <article class="recipe-detail">
        <a href="index.html" class="back-btn">← Volver a la búsqueda</a>
        <h1>${recipe.title}</h1>
        <img src="${recipe.image}" alt="${recipe.title}" class="recipe-image">
        
        <div class="recipe-content">
          <section>
            <h2>Ingredientes</h2>
            <ul>
              ${recipe.ingredients.map(ing => `<li>${ing}</li>`).join('')}
            </ul>
          </section>
          
          <section>
            <h2>Instrucciones</h2>
            <ol>
              ${recipe.steps.map(step => `<li>${step}</li>`).join('')}
            </ol>
          </section>
          
          <section>
            <h2>Información Nutricional</h2>
            <p>Calorías: ${recipe.nutrition.calories} kcal</p>
            <p>Proteínas: ${recipe.nutrition.protein_g} g</p>
            <p>Grasas: ${recipe.nutrition.fat_g} g</p>
          </section>
        </div>
      </article>
    `;
  }

  // Exponemos solo la función necesaria para iniciar el detalle.
  window.RecipeController = { initFromQuery };
})();
