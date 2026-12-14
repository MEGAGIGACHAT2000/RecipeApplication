import { getRecipeById } from "./api.js";
import { renderRecipeDetails, updateFavoriteBadge } from "./render.js";
import { isFavorite, toggleFavorite } from "./storage.js";

const loader = document.getElementById("loader");
const errorBox = document.getElementById("error-box");
const errorTitle = document.getElementById("error-title");
const errorText = document.getElementById("error-text");
const retryBtn = document.getElementById("retry-btn");
const recipeContent = document.getElementById("recipe-content");
const ingredientsList = document.getElementById("ingredients-list");
const favoriteBtn = document.getElementById("favorite-btn");

const params = new URLSearchParams(window.location.search);
const recipeId = params.get("id");

//показ ошибок
function showError(title, message, canRetry = true) {
    errorTitle.textContent = title;
    errorText.textContent = message;
    retryBtn.hidden = !canRetry;
    errorBox.hidden = false;
}

//функция обновления внешнего вида кнопки
function updateFavoriteButton() {
    const active = isFavorite(recipeId);
    favoriteBtn.setAttribute("aria-pressed", String(active));
    favoriteBtn.textContent = active ? "★ В избранном" : "☆ В избранное";
    favoriteBtn.className = active
        ? "px-4 py-2 rounded-full text-sm font-semibold border border-primary bg-primary text-text transition-colors cursor-pointer"
        : "px-4 py-2 rounded-full text-sm font-semibold border border-border bg-surface text-text hover:border-accent transition-colors cursor-pointer";
}

//обработчик клика по кнопке
if (favoriteBtn) {
    favoriteBtn.addEventListener("click", () => {
        if (!recipeId) return;
        toggleFavorite(recipeId);
        updateFavoriteButton();
        updateFavoriteBadge();
    });
}

//загрузка рецепта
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
        updateFavoriteButton();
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

//обработчик повтора
retryBtn.addEventListener("click", loadRecipe);

//отметка ингредиентов как выполненные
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

updateFavoriteButton();
updateFavoriteBadge();
loadRecipe();