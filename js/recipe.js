import { getRecipeById } from "./api.js";
import { renderRecipeDetails } from "./render.js";

const loader = document.getElementById("loader");
const errorBox = document.getElementById("error-box");
const errorTitle = document.getElementById("error-title");
const errorText = document.getElementById("error-text");
const retryBtn = document.getElementById("retry-btn");
const recipeContent = document.getElementById("recipe-content");
//получение кнопки "В избранное"
const favoriteBtn = document.getElementById("favorite-btn");

const params = new URLSearchParams(window.location.search);
const recipeId = params.get("id");

function showError(title, message, canRetry = true) {
    errorTitle.textContent = title;
    errorText.textContent = message;
    retryBtn.hidden = !canRetry;
    errorBox.hidden = false;
}

//ключ для хранения массива id в localStorage
const FAVORITE_KEY = "fovoriteRecipes";

//функция для получения массива избранных id из хранилища
function getFavorites() {
    const raw = localStorage.getItem(FAVORITE_KEY);
    return raw ? JSON.parse(raw) : [];
}

//функцяи сохранения массива id в хранилище
function saveFavorites(ids) {
    localStorage.setItem(FAVORITE_KEY, JSON.stringify(ids));
}

//функция обновления внешнего вида кнопки
function updateFavoriteButton() {
    if(!favoriteBtn || !recipeId) return;
    
    const numericId = Number(recipeId);
    const favorites = getFavorites();
    const isFavorite = favorites.includes(numericId);

    if (isFavorite) {
        favoriteBtn.textContent = "★ В избранном";
        favoriteBtn.setAttribute("aria-pressed", "true");
        favoriteBtn.classList.remove("bg-surface", "border-border", "hover:border-accent");
        favoriteBtn.classList.add("bg-primary", "border-primary");
    } else {
        favoriteBtn.textContent = "☆ В избранное";
        favoriteBtn.setAttribute("aria-pressed", "false");
        favoriteBtn.classList.remove("bg-primary", "border-primary");
        favoriteBtn.classList.add("bg-surface", "border-border", "hover:border-accent");
    }
}

//обработчик клика по кнопке
if (favoriteBtn) {
    favoriteBtn.addEventListener("click", () => {
        const numericId = Number(recipeId);
        let favorites = getFavorites();

        if (favorites.includes(numericId)) {
            favorites = favorites.filter((id) => id !== numericId);
        } else {
            favorites.push(numericId);
        }
        saveFavorites(favorites);
        updateFavoriteButton();
    });
}

async function loadRecipe() {
    loader.hidden = false;
    errorBox.hidden = true;
    recipeContent.hidden = true;

    if (!recipeId || !/^\d+$/.test(recipeId)) {
        loader.hidden = true;
        showError(
            "Некорректный адрес рецепта",
            "В адресе страницы не указан числовой идентификатор блюда. Вернитесь в каталог и выберите рецепт.",
            false,
        )
        return;
    }

    try {
        const recipe = await getRecipeById(recipeId);
        renderRecipeDetails(recipe);
        recipeContent.hidden = false;
    } catch (error) {
        console.error("Ошибка при загрузке рецепта: ", error);

        if (error.status === 404) {
            showError(
                "Рецепт не найден",
                `Блюдо с номером ${recipeId} отсутствует в базе данных. Возможно, ссылка устарела`,
                false,
            );
        } else {
            showError("Не удалось загрузить рецепт", error.message, true);
        }
    } finally {
        loader.hidden = true;
    }
}

retryBtn.addEventListener("click", loadRecipe);

loadRecipe();
updateFavoriteButton();

//интерактивный список
const ingredientsList = document.getElementById("ingredients-list");

if (ingredientsList) {
    ingredientsList.addEventListener("click", (event) => {
        const item = event.target.closest("li");
        if (!item) return;

        const marker = item.firstElementChild;
        const text = item.lastElementChild;

        const isActive = text.classList.toggle("line-through");

        if (isActive) {
            text.classList.add("text-muted");
            marker.textContent = "✓";
        } else {
            text.classList.remove("text-muted");
            marker.textContent = "•";
        }
    });
}