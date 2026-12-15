import {getRecipeById} from "./api.js";
import {renderRecipes, updateFavoritesBadge} from "./render.js";
import { clearFavorites, getFavoriteIds, toggleFavorite } from "./storage.js";

const subtitle = document.getElementById("favorites-subtitle");
const controls = document.getElementById("favorites-controls");
const sortSelect = document.getElementById("sort-select");
const clearBtn = document.getElementById("clear-favorites-btn");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const retryBtn = document.getElementById("retry-btn");
const emptyBox = document.getElementById("empty-box");
const recipesGrid = document.getElementById("recipes-grid");

async function loadFavorites() {
    const ids = getFavoriteIds();
    loader.hidden = true;
    errorBox.hidden = true;
    emptyBox.hidden = true;
    recipesGrid.hidden = true;
    controls.hidden = true;

    if (ids.length === 0) {
        favoriteRecipes = [];
        renderFavoritesView();
        return;
    }

    loader.hidden = false;

    try {
        const results = await Promise.allSettled(
            ids.map((id) => getRecipeById(id)),
        );

        favoriteRecipes = results
            .filter((result) => result.status === "fulfilled")
            .map((result) => result.value);

        if (favoriteRecipes.length === 0) {
            const firstRejected = results.find(
                (result) => result.status === "rejected",
            );
            throw firstRejected?.reason || new Error("Не удалось загрузкить рецепты");
        }

        renderFavoritesView();
    } catch (error) {
        console.error("Ошибка при загрузке избранных рецептов: ", error);

        if (error.name === "Timeout") {
            errorText.textContent =
                "Сервер слишком долго не отвечает. Проверьте соединение и попробуйте снова.";
        } else {
            errorText.textContent = error.message;
        }

        errorBox.hidden = false;
    } finally {
        loader.hidden = true;
    }
}

let favoriteRecipes = [];

function getSortedRecipes(recipes, sortBy) {
    const copy = [...recipes];

    switch (sortBy) {
        case "time-asc":
            return copy.sort(
                (a, b) =>
                    a.prepTimeMinutes +
                    a.cookTimeMinutes -
                    (b.prepTimeMinutes + b.cookTimeMinutes),
            );
        case "calories-asc":
            return copy.sort((a, b) => a.caloriesPerServing - b.caloriesPerServing);
        case "rating-desc":
            return copy.sort((a, b) => b.rating - a.rating);
        default:
            return copy;
    }
}

function renderFavoritesView() {
    if (favoriteRecipes.length === 0) {
        subtitle.textContent = "Сохраненные блюда из вашей личной подборки";
        controls.hidden = true;
        recipesGrid.hidden = true;
        emptyBox.hidden = false;
        return;
    }

    subtitle.textContent = `Сохрвнено рецептов: ${favoriteRecipes.length}`;
    controls.hidden = false;
    emptyBox.hidden = true;

    const sorted = getSortedRecipes(favoriteRecipes, sortSelect.value);
    renderRecipes(recipesGrid, sorted);
    recipesGrid.hidden = false;
}

sortSelect.addEventListener("change", renderFavoritesView);

recipesGrid.addEventListener("click", (event) => {
    const favBtn = event.target.closest("[data-favorite-id]");
    if (!favBtn) {
        return;
    }

    const id = Number(favBtn.dataset.favoriteId);
    toggleFavorite(id);
    favoriteRecipes = favoriteRecipes.filter((recipe) => recipe.id !== id);

    updateFavoritesBadge();
    renderFavoritesView();
});

clearBtn.addEventListener("click", () => {
    clearFavorites();
    favoriteRecipes = [];
    updateFavoritesBadge();
    renderFavoritesView();
});

window.addEventListener("storage", (event) => {
    if (event.key === "favoriteRecipes" || event.key === null) {
        updateFavoritesBadge();
        loadFavorites();
    }
});

retryBtn.addEventListener("click", loadFavorites);

updateFavoritesBadge();
loadFavorites();