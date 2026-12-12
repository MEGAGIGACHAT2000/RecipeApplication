import { getRecipeById } from "./api.js";
import { createRecipeCard } from "./render.js";

const FAVORITE_KEY = "fovoriteRecipes";

const loader = document.getElementById("loader");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const emptyBox = document.getElementById("empty-box");
const favoritesGrid = document.getElementById("favorites-grid");
const retryBtn = document.getElementById("retry-btn");

function getFavoriteIds() {
    const raw = localStorage.getItem(FAVORITE_KEY);
    return raw ? JSON.parse(raw) : [];
}

async function loadFavorities() {
    const ids = getFavoriteIds();

    if (ids.length === 0) {
        loader.hidden = true;
        errorBox.hidden = true;
        favoritesGrid.hidden = true;
        emptyBox.hidden = false;
        return;
    }

    loader.hidden = false;
    errorBox.hidden = true;
    emptyBox.hidden = true;
    favoritesGrid.hidden = true;

    try {
        const promises = ids.map(id => getRecipeById(id));
        const results = await Promise.allSettled(promises);
        
        const validRecipes = [];
        const validIds = [];

        results.forEach((result, index) => {
            if (result.status === "fulfilled") {
                validRecipes.push(result.value);
                validIds.push(ids[index]);
            } else {
                console.warn(`Рецепт с ID ${ids[index]} не найден или удален. Удаляем из избранного.`);
            }
        });

        if (validIds.length !== ids.length) {
            localStorage.setItem(FAVORITE_KEY, JSON.stringify(validIds));
        }

        if (validRecipes.length === 0) {
            emptyBox.hidden = false;
            return;
        }

        //отрисовка карточек с кнопкой удаления
        favoritesGrid.replaceChildren();
        validRecipes.forEach(recipe => {
            const card = createRecipeCard(recipe);
            
            //создаем кнопку удаления
            const removeBtn = document.createElement("button");
            removeBtn.textContent = "✕";
            removeBtn.className = "absolute top-4 right-4 z-10 size-8 rounded-full bg-white/90 text-danger border border-border flex items-center justify-center hover:bg-white hover:border-danger transition-colors";
            removeBtn.title = "Удалить из избранного";
            removeBtn.setAttribute("aria-label", "Удалить из избранного");
            
            removeBtn.addEventListener("click", (e) => {
                e.preventDefault();
                
                const currentIds = getFavoriteIds();
                const updatedIds = currentIds.filter(id => id !== recipe.id);
                localStorage.setItem(FAVORITE_KEY, JSON.stringify(updatedIds));
                
                //перезагружаем список
                loadFavorities();
            });
            
            card.classList.add("relative");
            card.append(removeBtn);
            
            favoritesGrid.append(card);
        });

        favoritesGrid.hidden = false;
    } catch (error) {
        console.error("Ошибка при загрузке избранного:", error);
        errorText.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        loader.hidden = true;
    }
}

retryBtn.addEventListener("click", loadFavorities);

loadFavorities();