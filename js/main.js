import { getRecipes, getRecipesByTag, getTags, searchRecipes } from "./api.js";
import { renderRecipes, renderTags, renderDifficultyFilter, updateCardFavoriteButton, updateFavoriteBadge } from "./render.js";
import { toggleFavorite, saveCatologFilters, getCatalogFilters } from "./storage.js";

const searchInput = document.getElementById("search-input");
const tagsList = document.getElementById("tags-list");
const difficultyList = document.getElementById("difficulty-list");
const emptyBox = document.getElementById("empty-box");
const resetBtn = document.getElementById("reset-btn");

const loader = document.getElementById("loader");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const retryBtn = document.getElementById("retry-btn");
const recipesGrid = document.getElementById("recipes-grid");

const pagination = document.getElementById("pagination");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const pageInfo = document.getElementById("page-info");

const savedFilters = getCatalogFilters();

const state = {
    query: savedFilters.query || "",
    tag: savedFilters.tag || "",
    difficulty: savedFilters.difficulty || "",
    limit: 9,
    skip: 0,
    total: 0,
};

function syncFiltersToStorage() {
    saveCatologFilters({
        query: state.query,
        tag: state.tag,
        difficulty: state.difficulty,
    });
}

let availableTags = [];
let currentRecipes = [];

function debounce(fn, delay = 400) {
    let timerId = null;
    return (...args) => {
        clearTimeout(timerId);
        timerId = setTimeout(() => {
            fn(...args);
        }, delay);
    };
}

async function loadTags() {
    try {
        console.log("Загрузка тегов...");
        const tags = await getTags();
        availableTags = tags.slice(0, 10);
        renderTags(tagsList, availableTags, state.tag);
        console.log("[Main] Теги загружены");
    } catch (error) {
        console.warn("Не удалось загрузить список тегов:", error);
    }
}

function getFilteredRecipes(recipes) {
    if (!state.difficulty) return recipes;
    return recipes.filter((recipe) => recipe.difficulty === state.difficulty);
}

function renderCurrentRecipes() {
    const filtered = getFilteredRecipes(currentRecipes);
    recipesGrid.replaceChildren();

    if (filtered.length === 0) {
        recipesGrid.hidden = true;
        emptyBox.hidden = false;
        return;
    }

    console.log("[Main] Рендер карточек, количество:", filtered.length);
    renderRecipes(recipesGrid, filtered);
    emptyBox.hidden = true;
    recipesGrid.hidden = false;
}

function renderPagination() {
    const totalPages = Math.max(1, Math.ceil(state.total / state.limit)); //расчет страниц
    const currentPage = Math.floor(state.skip / state.limit) + 1; //текущая страница

    pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;
    prevBtn.disabled = state.skip <= 0; //назад
    nextBtn.disabled = state.skip + state.limit >= state.total; //вперед
    pagination.hidden = state.total === 0 || totalPages <= 1;
}

async function loadRecipes() {
    console.log("[Main] Начало загрузки рецептов...");
    loader.hidden = false;
    errorBox.hidden = true;
    emptyBox.hidden = true;
    recipesGrid.hidden = true;

    try {
        let data;
        if (state.query) {
            data = await searchRecipes(state.query, state.limit, state.skip, {});
        } else if (state.tag) {
            data = await getRecipesByTag(state.tag, state.limit, state.skip, {});
        } else {
            data = await getRecipes(state.limit, state.skip, {});
        }

        console.log("Данные от сервера:", data);

        currentRecipes = data.recipes || [];
        state.total = data.total ?? 0;

        renderCurrentRecipes();
        renderPagination();
    } catch (error) {
        console.error("Ошибка при загрузке рецептов:", error);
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

const handleSearch = debounce(() => {
    state.query = searchInput.value.trim();
    state.tag = "";
    state.difficulty = "";
    state.skip = 0;

    syncFiltersToStorage();
    renderTags(tagsList, availableTags, state.tag);
    renderDifficultyFilter(difficultyList, state.difficulty);
    loadRecipes();
}, 400);

searchInput.addEventListener("input", handleSearch);

tagsList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tag]");
    if (!button) return;

    state.tag = button.dataset.tag;
    state.query = "";
    state.difficulty = "";
    state.skip = 0;
    searchInput.value = "";

    syncFiltersToStorage();
    renderTags(tagsList, availableTags, state.tag);
    renderDifficultyFilter(difficultyList, state.difficulty);
    loadRecipes();
});

difficultyList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-difficulty]");
    if (!button) return;

    state.difficulty = button.dataset.difficulty;
    
    syncFiltersToStorage();
    renderDifficultyFilter(difficultyList, state.difficulty);
    renderCurrentRecipes();
});

prevBtn.addEventListener("click", () => {
    if (state.skip <= 0) return;
    state.skip = Math.max(0, state.skip - state.limit);
    loadRecipes();
    window.scrollTo({top: 0, behavior: "smooth"});
});

nextBtn.addEventListener("click", () => {
    if (state.skip + state.limit >= state.total) return;
    state.skip += state.limit;
    loadRecipes();
    window.scrollTo({top: 0, behavior: "smooth"});
});

resetBtn.addEventListener("click", () => {
    state.query = "";
    state.tag = "";
    state.difficulty = "";
    state.skip = 0;
    searchInput.value = "";

    syncFiltersToStorage();
    renderTags(tagsList, availableTags, state.tag);
    renderDifficultyFilter(difficultyList, state.difficulty);
    loadRecipes();
});

retryBtn.addEventListener("click", loadRecipes);

recipesGrid.addEventListener("click", (event) => {
    const favBtn = event.target.closest("[data-favorite-id]");
    if (!favBtn) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    const id = Number(favBtn.dataset.favoriteId);
    const isNowFavorite = toggleFavorite(id);
    updateCardFavoriteButton(favBtn, isNowFavorite);
    updateFavoriteBadge(); 
});

window.addEventListener("storage", (event) => {
    if (event.key === "favoriteRecipes" || event.key === null) {
        renderCurrentRecipes();
        updateFavoriteBadge();
    }
});

retryBtn.addEventListener("click", loadRecipes);

searchInput.value = state.query;
try {
    renderDifficultyFilter(difficultyList, state.difficulty);
} catch (e) {
    console.error("Ошибка при инициализации фильтра сложности: ", e);
}

updateFavoriteBadge();
loadTags();
loadRecipes();