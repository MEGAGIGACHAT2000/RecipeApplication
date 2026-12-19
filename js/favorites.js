import {getRecipeById} from "./api.js";
import {renderRecipes, updateFavoriteBadge} from "./render.js";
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

const statsPanel = document.getElementById("favorites-stats");
const statTotal = document.getElementById("stat-total");
const statAvgTime = document.getElementById("stat-avg-time");
const statAvgCalories = document.getElementById("stat-avg-calories");

const difficultyList = document.getElementById("difficulty-list");
const filterEmptyBox = document.getElementById("filter-empty-box");
const resetFilterBtn = document.getElementById("reset-filter-btn");

let favoriteRecipes = [];
let activeDifficulty = "";

async function loadFavorites() {
    const ids = getFavoriteIds();
    loader.hidden = true;
    errorBox.hidden = true;
    emptyBox.hidden = true;
    filterEmptyBox.hidden = true;
    recipesGrid.hidden = true;
    controls.hidden = true;
    statsPanel.hidden = true;
    difficultyList.hidden = true;

    if (ids.length === 0) {
        favoriteRecipes = [];
        activeDifficulty = "";
        renderFavoritesView();
        return;
    }

    loader.hidden = false;

    try {
        const results = await Promise.allSettled(
            ids.map((id) => getRecipeById(id)),
        );

        const loadedRecipes = [];
        let removedStaleCount = 0;

        results.forEach((result, index) => {
            if (result.status === "fulfilled") {
                loadedRecipes.push(result.value);
            } else if (result.reason?.status === 404) {
                toggleFavorite(ids[index]);
                removedStaleCount += 1;
            }
        });

        if (removedStaleCount > 0) {
            updateFavoriteBadge();
        }

        favoriteRecipes = loadedRecipes;

        if (favoriteRecipes.length === 0) {
            const firstRejected = results.find(
                (result) => result.status === "rejected",
            );

            if (removedStaleCount === ids.length && firstRejected?.reason?.status === 404) {
                renderFavoritesView();
                return;
            }

            throw firstRejected?.reason || new Error("Не удалось загрузить рецепты");
        }

        renderFavoritesView();
    } catch (error) {
        console.error("Ошибка при загрузке избранных рецептов: ", error);

        if (error.name === "TimeoutError") {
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

//расчет и отрисовка сводной статистики по подборке
function renderfavoritesStats(recipes) {
    if (!statsPanel) return;

    if (recipes.length === 0) {
        statsPanel.hidden = true;
        return;
    }

    const totals = recipes.reduce(
        (accumulator, recipe) => {
            const totalTime =
                (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);
            accumulator.totalTime += totalTime;
            accumulator.totalCalories += recipe.caloriesPerServing || 0;
            return accumulator;
        },
        {totalTime: 0, totalCalories: 0},
    );

    statTotal.textContent = String(recipes.length);
    statAvgTime.textContent = String(Math.round(totals.totalTime / recipes.length));
    statAvgCalories.textContent = String(
        Math.round(totals.totalCalories / recipes.length),
    );

    statsPanel.hidden = false;
}

//обновление активного состояния кнопок фильтра по сложности
function updateDifficultyButtons() {
    if (!difficultyList) return;

    const buttons = difficultyList.querySelectorAll("[data-difficulty]");
    buttons.forEach((button) => {
        const isActive = button.dataset.difficulty === activeDifficulty;
        button.setAttribute("aria-pressed", String(isActive));
        button.className = isActive
            ? "px-4 py-1.5 rounded-full text-xs font-semibold bg-primary text-text border border-primary cursor-pointer transition-colors"
            : "px-4 py-1.5 rounded-full text-xs font-medium bg-surface text-muted border border-border hover:border-accent hover:text-text cursor-pointer transition-colors";
    });
}

//фильтрация избранных рецептов по выбранной сложности
function getFilteredByDifficulty(recipes, difficulty) {
    if (!difficulty) return recipes;
    return recipes.filter((recipe) => recipe.difficulty === difficulty);
}

function renderFavoritesView() {
    if (favoriteRecipes.length === 0) {
        subtitle.textContent = "Сохраненные блюда из вашей личной подборки";
        controls.hidden = true;
        statsPanel.hidden = true;
        difficultyList.hidden = true;
        recipesGrid.hidden = true;
        filterEmptyBox.hidden = true;
        emptyBox.hidden = false;
        return;
    }

    renderfavoritesStats(favoriteRecipes);

    controls.hidden = false;
    difficultyList.hidden = false;
    emptyBox.hidden = true;

    const filteredRecipes = getFilteredByDifficulty(
        favoriteRecipes,
        activeDifficulty,
    );

    subtitle.textContent = activeDifficulty
        ? `Сохранено рецептов: ${favoriteRecipes.length} (показано: ${filteredRecipes.length})`
        : `Сохранено рецептов: ${favoriteRecipes.length}`;

    if (filteredRecipes.length === 0) {
        recipesGrid.hidden = true;
        filterEmptyBox.hidden = false;
        return;
    }

    filterEmptyBox.hidden = true;
    const sorted = getSortedRecipes(filteredRecipes, sortSelect.value);
    renderRecipes(recipesGrid, sorted);
    recipesGrid.hidden = false;
}

sortSelect.addEventListener("change", renderFavoritesView);

recipesGrid.addEventListener("click", (event) => {
    const favBtn = event.target.closest("[data-favorite-id]");
    if (!favBtn) {
        return;
    }

    event.preventDefault();
    event.stopPropagation();

    const id = Number(favBtn.dataset.favoriteId);
    toggleFavorite(id);
    favoriteRecipes = favoriteRecipes.filter((recipe) => recipe.id !== id);

    updateFavoriteBadge();
    renderFavoritesView();
});

//очистка избранного
clearBtn.addEventListener("click", () => {
    clearFavorites();
    favoriteRecipes = [];
    activeDifficulty = "";
    updateDifficultyButtons();
    updateFavoriteBadge();
    renderFavoritesView();
});

//клик по кнопкам фильтра сложности
difficultyList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-difficulty]");
    if (!button) return;

    activeDifficulty = button.dataset.difficulty;
    updateDifficultyButtons();
    renderFavoritesView();
});
//сброс фильтра сложности из заглушки
resetFilterBtn.addEventListener("click", () => {
    activeDifficulty = "";
    updateDifficultyButtons();
    renderFavoritesView();
});

window.addEventListener("storage", (event) => {
    if (event.key === "favoriteRecipes" || event.key === null) {
        updateFavoriteBadge();
        loadFavorites();
    }
});

retryBtn.addEventListener("click", loadFavorites);

updateDifficultyButtons();
updateFavoriteBadge();
loadFavorites();