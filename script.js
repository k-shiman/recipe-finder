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

// Элементы декора
const leftDecor = document.getElementById('leftDecor');
const rightDecor = document.getElementById('rightDecor');

// Продукты для инвентаря
const commonIngredients = [
    "Chicken", "Beef", "Pork", "Rice", "Potato", 
    "Cheese", "Eggs", "Tomato", "Carrot", "Bread", "Fish", "Milk"
];

// Еда для столов (Эмодзи)
const tableFoodItems = ["🍗", "🥩", "🍞", "🧀", "🥧", "🥣", "🥗", "🥘", "🍺", "🍷", "🍰", "🍎"];

let tags = [];
let allRecipes = [];
const itemsPerPage = 8;
let currentPage = 1;

// --- 1. ЛОГИКА БЕСКОНЕЧНЫХ СТОЛОВ ---
function createTableSection(isRightSide) {
    const section = document.createElement('div');
    section.classList.add('table-section');

    // Шанс 40% что будет еда
    if (Math.random() > 0.6) {
        const food = document.createElement('div');
        food.classList.add('pixel-food');
        food.textContent = tableFoodItems[Math.floor(Math.random() * tableFoodItems.length)];
        section.appendChild(food);
    }

    // Стулья (чередуем или рандомно)
    if (Math.random() > 0.3) {
        const chair = document.createElement('div');
        chair.classList.add(isRightSide ? 'chair-right' : 'chair-left');
        section.appendChild(chair);
    }

    // Факелы (каждые 3 секции, например)
    // Мы просто добавим их рандомно, но редко
    if (Math.random() > 0.85) {
        const torch = document.createElement('div');
        torch.classList.add('wall-torch');
        torch.innerHTML = '<div class="torch-flame"></div><div class="torch-base"></div>';
        section.appendChild(torch);
    }

    return section;
}

function updateTableDecor() {
    // Высота документа
    const docHeight = Math.max(document.body.scrollHeight, document.body.offsetHeight, document.documentElement.clientHeight, document.documentElement.scrollHeight, document.documentElement.offsetHeight);
    
    // Высота одной секции стола (в CSS 120px)
    const sectionHeight = 120;
    
    // Сколько секций нужно, чтобы закрыть высоту
    const neededSections = Math.ceil(docHeight / sectionHeight);

    // Текущее количество секций
    const currentLeft = leftDecor.children.length;
    const currentRight = rightDecor.children.length;

    // Добавляем недостающие
    for (let i = currentLeft; i < neededSections; i++) {
        leftDecor.appendChild(createTableSection(false));
    }
    for (let i = currentRight; i < neededSections; i++) {
        rightDecor.appendChild(createTableSection(true));
    }
}

// Обновляем столы при загрузке, ресайзе и скролле (на всякий случай)
window.addEventListener('load', updateTableDecor);
window.addEventListener('resize', updateTableDecor);
// Вызываем обновление столов каждый раз после рендера рецептов (так как страница удлиняется)

// --- 2. ЛОГИКА САЙТА (Стандартная) ---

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
        messageBox.textContent = "Start cooking by adding ingredients.";
        paginationContainer.innerHTML = '';
        // Обновляем высоту столов (если контент уменьшился)
        setTimeout(updateTableDecor, 100); 
    }
}

async function triggerSearch() {
    if (tags.length === 0) return;
    
    recipeGrid.innerHTML = '<div style="width:100%; text-align:center;">Looking into cookbook...</div>';
    messageBox.textContent = '';
    paginationContainer.innerHTML = '';
    
    const mainTag = tags[0];

    try {
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${mainTag}`);
        const data = await response.json();

        if (data.meals) {
            allRecipes = data.meals;
            currentPage = 1;
            renderPage(currentPage);
            renderPagination();
        } else {
            recipeGrid.innerHTML = '';
            messageBox.textContent = `Nothing found for "${mainTag}".`;
        }
    } catch (error) {
        recipeGrid.innerHTML = '';
        messageBox.textContent = "Error fetching recipes.";
    }
    // ВАЖНО: После поиска страница могла удлиниться, обновляем столы
    setTimeout(updateTableDecor, 200);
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
    
    // Обновляем столы
    setTimeout(updateTableDecor, 100);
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
    modalBody.innerHTML = 'Turning pages...';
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