const input = document.getElementById('ingredientInput');
const searchBtn = document.getElementById('searchBtn');
const tagsContainer = document.getElementById('tagsContainer');
const recipeGrid = document.getElementById('recipeGrid');
const paginationContainer = document.getElementById('pagination');
const loader = document.getElementById('loader');
const messageBox = document.getElementById('messageBox');
const modal = document.getElementById('recipeModal');
const modalBody = document.getElementById('modalBody');
const closeBtn = document.querySelector('.close-btn');

let tags = [];
let allRecipes = []; // Store all fetched recipes here
const itemsPerPage = 9;
let currentPage = 1;

// --- Tag System ---

input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const val = input.value.trim().toLowerCase();
        if (val && !tags.includes(val)) {
            tags.push(val);
            renderTags();
            input.value = '';
            triggerSearch(); // Auto-search on tag add
        }
    }
});

searchBtn.addEventListener('click', triggerSearch);

function renderTags() {
    tagsContainer.innerHTML = '';
    tags.forEach(tag => {
        const tagEl = document.createElement('div');
        tagEl.classList.add('tag');
        tagEl.innerHTML = `${tag} <span onclick="removeTag('${tag}')">&times;</span>`;
        tagsContainer.appendChild(tagEl);
    });
}

window.removeTag = function(tagToRemove) {
    tags = tags.filter(t => t !== tagToRemove);
    renderTags();
    if (tags.length > 0) {
        triggerSearch();
    } else {
        // Reset if no tags
        recipeGrid.innerHTML = '';
        paginationContainer.innerHTML = '';
        messageBox.textContent = '';
    }
}

// --- Search Logic ---

async function triggerSearch() {
    if (tags.length === 0) return;
    
    loader.classList.remove('hidden');
    recipeGrid.innerHTML = '';
    paginationContainer.innerHTML = '';
    messageBox.textContent = '';
    
    // API Strategy: TheMealDB only supports filtering by ONE ingredient via API.
    // We search for the first tag, then we could client-side filter for others.
    // For this demo, we search by the Main Tag (first one).
    const mainTag = tags[0];

    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${mainTag}`);
        const data = await response.json();

        loader.classList.add('hidden');

        if (data.meals) {
            allRecipes = data.meals;
            // Optional: Client-side filter can go here if we want strict multi-tag match
            // allRecipes = allRecipes.filter(...) 
            
            currentPage = 1;
            renderPage(currentPage);
            renderPagination();
        } else {
            messageBox.textContent = `Hmm. Nothing found for "${mainTag}". Try a basic ingredient like "chicken" or "eggs".`;
        }
    } catch (error) {
        loader.classList.add('hidden');
        messageBox.textContent = "Something went wrong. Maybe the fridge is locked?";
    }
}

// --- Pagination ---

function renderPage(page) {
    recipeGrid.innerHTML = '';
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const recipesSlice = allRecipes.slice(start, end);

    recipesSlice.forEach((meal, index) => {
        setTimeout(() => {
            createRecipeCard(meal);
        }, index * 50); // Staggered animation
    });
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
    updatePaginationButtons(page);
}

function renderPagination() {
    paginationContainer.innerHTML = '';
    const pageCount = Math.ceil(allRecipes.length / itemsPerPage);
    if (pageCount <= 1) return;

    // Limit to max 5 pages for aesthetics
    const maxPages = Math.min(pageCount, 5);

    for (let i = 1; i <= maxPages; i++) {
        const btn = document.createElement('button');
        btn.classList.add('page-btn');
        btn.textContent = i;
        btn.dataset.page = i;
        btn.onclick = () => {
            currentPage = i;
            renderPage(i);
        };
        paginationContainer.appendChild(btn);
    }
    updatePaginationButtons(currentPage);
}

function updatePaginationButtons(activePage) {
    const btns = document.querySelectorAll('.page-btn');
    btns.forEach(btn => {
        btn.classList.remove('active');
        if (parseInt(btn.dataset.page) === activePage) btn.classList.add('active');
    });
}

// --- Cards & Modal ---

function createRecipeCard(meal) {
    // Fake "Time" and "Difficulty" for the vibe
    const time = Math.floor(Math.random() * 40) + 20; 
    const difficulty = ['Easy', 'Medium', 'Hard'][Math.floor(Math.random() * 3)];

    const card = document.createElement('div');
    card.classList.add('recipe-card');
    card.innerHTML = `
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
        <div class="card-info">
            <h3>${meal.strMeal}</h3>
            <div class="meta-info">
                <span>⏱ ${time} min</span>
                <span>👨‍🍳 ${difficulty}</span>
            </div>
        </div>
    `;
    card.addEventListener('click', () => openRecipeDetails(meal.idMeal));
    recipeGrid.appendChild(card);
}

async function openRecipeDetails(id) {
    modal.classList.remove('hidden');
    // Simple loader inside modal
    modalBody.innerHTML = '<div class="breathing-circle" style="margin: 100px auto;"></div>';

    try {
        const res = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
        const data = await res.json();
        const meal = data.meals[0];

        // Format Ingredients
        let ingredientsHTML = '<ul>';
        for (let i = 1; i <= 20; i++) {
            const ingredient = meal[`strIngredient${i}`];
            const measure = meal[`strMeasure${i}`];
            if (ingredient && ingredient.trim() !== "") {
                ingredientsHTML += `<li><strong>${ingredient}</strong> - ${measure}</li>`;
            }
        }
        ingredientsHTML += '</ul>';

        modalBody.innerHTML = `
            <img src="${meal.strMealThumb}" class="modal-hero">
            <div class="modal-padding">
                <h2>${meal.strMeal}</h2>
                <div class="ingredients-list">
                    <h4>Ingredients</h4>
                    ${ingredientsHTML}
                </div>
                <h4>Instructions</h4>
                <p class="instructions">${meal.strInstructions}</p>
            </div>
        `;

    } catch (e) {
        modalBody.innerHTML = '<p style="text-align:center; padding:20px;">Failed to load recipe details.</p>';
    }
}

closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
window.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
});