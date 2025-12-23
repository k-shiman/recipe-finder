const input = document.getElementById("ingredientsInput");
const button = document.getElementById("searchBtn");
const recipesContainer = document.getElementById("recipes");
const status = document.getElementById("status");

button.addEventListener("click", searchRecipes);

async function searchRecipes() {
  const ingredients = input.value.trim();

  if (!ingredients) {
    showStatus("Type at least one ingredient.");
    return;
  }

  recipesContainer.innerHTML = "";
  showStatus("Looking around your kitchen...");

  const firstIngredient = ingredients.split(",")[0].trim();

  try {
    const response = await fetch(
      `https://www.themealdb.com/api/json/v1/1/filter.php?i=${firstIngredient}`
    );

    const data = await response.json();

    if (!data.meals) {
      showStatus(
        "Hmm. Not much with that. Try removing something or adding basics like oil or eggs."
      );
      return;
    }

    status.classList.add("hidden");

    data.meals.slice(0, 12).forEach(meal => {
      createCard(meal);
    });

  } catch (error) {
    showStatus("Something went wrong. Kitchen chaos.");
  }
}

function createCard(meal) {
  const card = document.createElement("div");
  card.className = "card";

  card.innerHTML = `
    <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
    <div class="card-content">
      <h3>${meal.strMeal}</h3>
      <p>A simple idea you can build on. Click and improvise.</p>
    </div>
  `;

  recipesContainer.appendChild(card);
}

function showStatus(message) {
  status.textContent = message;
  status.classList.remove("hidden");
}
