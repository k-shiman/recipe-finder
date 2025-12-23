const input = document.getElementById('ingredientInput');
const searchBtn = document.getElementById('searchBtn');
const quickAddContainer = document.getElementById('quickAddContainer');
const tagsContainer = document.getElementById('tagsContainer');
const recipeGrid = document.getElementById('recipeGrid');
const paginationContainer = document.getElementById('pagination');
const messageBox = document.getElementById('messageBox');
const modal = document.getElementById('recipeModal');
const modalBody = document.getElementById('modalBody');
const closeBtn = document.querySelector('.close-btn');
const bookContainer = document.getElementById('bookContainer');
const leftDecor = document.getElementById('leftDecor');
const rightDecor = document.getElementById('rightDecor');

const commonIngredients = ["Chicken", "Beef", "Rice", "Potato", "Cheese", "Eggs", "Tomato", "Carrot", "Bread", "Fish", "Milk", "Onion"];

// IMAGES
const tableFoodItems = [
    "img/bread.png",
    "img/meat.png",
    "img/cheese.png"
];

let tags = [];
let allRecipes = [];
const itemsPerPage = 6; 
let currentPage = 1;

// --- TABLE LOGIC ---
function createBanquetTable(config) {
    const table = document.createElement('div');
    table.classList.add('banquet-table');

    if (config.hasFood && tableFoodItems.length > 0) {
        const food = document.createElement('img');
        food.classList.add('pixel-food-img');
        food.src = tableFoodItems[Math.floor(Math.random() * tableFoodItems.length)];
        food.onerror = function() { this.style.display = 'none'; };
        
        const topPos = 50 + Math.random() * 150;
        const leftPos = 20 + Math.random() * 60;
        
        food.style.top = `${topPos}px`;
        food.style.left = `${leftPos}px`;
        food.style.transform = `rotate(${Math.random() * 360}deg)`;
        
        table.appendChild(food);
    }

    const positions = [40, 120, 200];
    positions.forEach(pos => {
        if(Math.random() > 0.2) { 
            const cL = document.createElement('div');
            cL.classList.add('chair', 'left-side');
            cL.style.top = `${pos}px`;
            table.appendChild(cL);

            const cR = document.createElement('div');
            cR.classList.add('chair', 'right-side');
            cR.style.top = `${pos}px`;
            table.appendChild(cR);
        }
    });

    if(config.hasCandle) {
        const candle = document.createElement('div');
        candle.classList.add('table-candle');
        candle.style.top = '130px'; 
        candle.innerHTML = '<div class="candle-flame"></div>';
        table.appendChild(candle);
    }

    return table;
}

function updateDecor() {
    const bookHeight = bookContainer.offsetHeight;
    // We want tables to cover the full book length
    let targetHeight = bookHeight; 

    const neededTables = Math.ceil(targetHeight / 340);
    const currentCount = leftDecor.children.length;

    if (currentCount < neededTables) {
        for (let i = currentCount; i < neededTables; i++) {
            const rowConfig = {
                hasFood: Math.random() > 0.1, 
                hasCandle: Math.random() > 0.4 
            };
            leftDecor.appendChild(createBanquetTable(rowConfig));
            rightDecor.appendChild(createBanquetTable(rowConfig));
        }
    } else if (currentCount > neededTables) {
        while (leftDecor.children.length > neededTables) {
            leftDecor.removeChild(leftDecor.lastChild);
            rightDecor.removeChild(rightDecor.lastChild);
        }
    }
}

// --- STANDARD LOGIC ---
async function triggerSearch() {
    if (tags.length === 0) return;
    
    recipeGrid.innerHTML = '<div style="width:200%; text-align:center;">Checking pantry...</div>';
    messageBox.textContent = '';
    paginationContainer.innerHTML = '';

    try {
        const requests = tags.map(tag => 
            fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${tag}`)
            .then(res => res.json())
        );
        const results = await Promise.all(requests);

        if (results.some(r => !r.meals)) {
            allRecipes = [];
            handleNoResults();
            return;
        }

        let intersection = results[0].meals;
        for (let i = 1; i < results.length; i++) {
            const currentList = results[i].meals;
            intersection = intersection.filter(meal => 
                currentList.some(item => item.idMeal === meal.idMeal)
            );
        }

        allRecipes = intersection;

        if (allRecipes.length > 0) {
            currentPage = 1;
            renderPage(currentPage);
            renderPagination();
        } else {
            handleNoResults();
        }

    } catch (error) {
        recipeGrid.innerHTML = '';
        messageBox.textContent = "Network Error.";
    }
    setTimeout(updateDecor, 100);
}

function handleNoResults() {
    recipeGrid.innerHTML = '';
    messageBox.textContent = `No recipes matching ALL ingredients.`;
    setTimeout(updateDecor, 100);
}

function initQuickAdd() {
    quickAddContainer.innerHTML = '';
    commonIngredients.forEach(ing => {
        const btn = document.createElement('div');
        btn.classList.add('slot-btn');
        btn.textContent = ing;
        btn.onclick = () => addTag(ing.toLowerCase());
        quickAddContainer.appendChild(btn);
    });
}
initQuickAdd();

input.addEventListener('keypress', (e) => { if (e.key === 'Enter') { addTag(input.value.trim().toLowerCase()); input.value = ''; } });
searchBtn.addEventListener('click', () => { addTag(input.value.trim().toLowerCase()); input.value = ''; });

function addTag(val) {
    if (!val || tags.includes(val)) return;
    tags.push(val);
    renderTags();
    triggerSearch();
}

function renderTags() {
    tagsContainer.innerHTML = '';
    tags.forEach(tag => {
        const tagEl = document.createElement('div');
        tagEl.classList.add('tag');
        tagEl.innerHTML = `${tag} <span onclick="removeTag('${tag}')">x</span>`;
        tagsContainer.appendChild(tagEl);
    });
}

window.removeTag = function(tagToRemove) {
    tags = tags.filter(t => t !== tagToRemove);
    renderTags();
    if (tags.length > 0) triggerSearch();
    else {
        recipeGrid.innerHTML = '';
        messageBox.textContent = "Add ingredients!";
        paginationContainer.innerHTML = '';
        setTimeout(updateDecor, 100);
    }
}

function renderPage(page) {
    recipeGrid.innerHTML = '';
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const slice = allRecipes.slice(start, end);

    slice.forEach(meal => {
        const card = document.createElement('div');
        card.classList.add('recipe-card');
        card.innerHTML = `<img src="${meal.strMealThumb}"><h3>${meal.strMeal}</h3>`;
        card.onclick = () => openRecipeDetails(meal.idMeal);
        recipeGrid.appendChild(card);
    });
    setTimeout(updateDecor, 100);
}

function renderPagination() {
    paginationContainer.innerHTML = '';
    const pageCount = Math.ceil(allRecipes.length / itemsPerPage);
    if (pageCount <= 1) return;
    const maxPages = Math.min(pageCount, 5);
    for (let i = 1; i <= maxPages; i++) {
        const btn = document.createElement('button');
        btn.classList.add('page-btn');
        btn.textContent = i;
        if (i === currentPage) btn.classList.add('active');
        btn.onclick = () => { currentPage = i; renderPage(i); renderPagination(); };
        paginationContainer.appendChild(btn);
    }
}

async function openRecipeDetails(id) {
    modal.classList.remove('hidden');
    modalBody.innerHTML = 'Loading...';
    try {
        const res = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
        const data = await res.json();
        const meal = data.meals[0];
        
        let ingredients = '';
        for(let i=1; i<=20; i++) {
            if(meal[`strIngredient${i}`]) ingredients += `<li>${meal[`strIngredient${i}`]} - ${meal[`strMeasure${i}`]}</li>`;
        }
        
        modalBody.innerHTML = `
            <h2>${meal.strMeal}</h2>
            <img src="${meal.strMealThumb}" style="width:100%; border:3px solid #3e2723; margin:15px 0;">
            <h3>Ingredients:</h3>
            <ul style="margin-bottom:20px; padding-left:20px;">${ingredients}</ul>
            <h3>Instructions:</h3>
            <p style="white-space:pre-line;">${meal.strInstructions}</p>
        `;
    } catch(e) { modalBody.textContent = 'Error.'; }
}

closeBtn.onclick = () => modal.classList.add('hidden');
modal.querySelector('.modal-overlay').onclick = () => modal.classList.add('hidden');

// Note: We use #scrollable-content for scroll event now, not window
document.getElementById('scrollable-content').addEventListener('scroll', () => {
    // Only update if we are near the bottom
    // But since logic is based on book height, simple resize listener is enough usually
    // We add it just in case dynamic content changes height
    updateDecor();
});
window.addEventListener('load', updateDecor);
window.addEventListener('resize', updateDecor);