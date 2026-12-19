import { isFavorite, getFavoriteIds } from "./storage.js";

function getDifficultClasses(difficulty) {
    switch (difficulty) {
        case "Easy":
            return "bg-soft text-primary-dark border-accent/60";
        case "Medium":
            return "bg-accent/35 text-text border-accent";
        case "Hard":
            return "bg-danger/12 text-danger border-danger/30";
        default:
            return "bg-soft text-text border-border";
    }
}

function formatDifficulty(difficulty) {
    const labels = {
        Easy: "Легко",
        Medium: "Среднее",
        Hard: "Сложно",
    };
    return labels[difficulty] ?? difficulty;
}

function createMetricItem(value, label) {
    const item = document.createElement("div");
    item.className = "flex flex-col items-center text-center";

    const valEl = document.createElement("span");
    valEl.className = "font-bold font-bold text-text";
    valEl.textContent = value;

    const labelEl = document.createElement("span");
    labelEl.className = "text-xs text-muted";
    labelEl.textContent = label;

    item.append(valEl, labelEl);
    return item;
}

//создание карточки рецепта
export function createRecipeCard(recipe) {
    const article = document.createElement("article");
    article.className =
        "group relative bg-surface border border-border rounded-3xl p-4 flex flex-col justify-between gap-4 transition-all hover:border-accent hover:shadow-sm";
    
    const topBlock = document.createElement("div");

    const imageWrap = document.createElement("div");
    imageWrap.className = "relative aspect-4/3 mb-4 overflow-hidden rounded-2xl bg-soft";

    const img = document.createElement("img");
    img.src = recipe.image;
    img.alt = recipe.name;
    img.loading = "lazy";
    img.className =
        "w-full h-full object-cover transition-transform duration-300 group-hover:scale-103";
    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.dataset.favoriteId = String(recipe.id);
    favBtn.setAttribute("aria-label", `Добавить "${recipe.name}" в избранное`);
    updateCardFavoriteButton(favBtn, isFavorite(recipe.id));

    imageWrap.append(img, favBtn);

    const title = document.createElement("h2");
    title.className = "text-lg font-bold leading-snug text-text group-hover:text-primary-dark transition-colors";

    const link = document.createElement("a");
    link.href = `recipe.html?id=${recipe.id}`;
    link.className = "after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-lg";
    link.textContent = recipe.name;
    title.append(link);

    topBlock.append(imageWrap, title);

    const bottonBlock = document.createElement("div");
    bottonBlock.className = "flex flex-col gap-4";

    const metrics = document.createElement("div");
    metrics.className = "grid grid-cols-3 gap-2 py-1";

    const totalMinutes = (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0);
    
    metrics.append(
        createMetricItem(`${totalMinutes}`, "минут"),
        createMetricItem(`${recipe.caloriesPerServing || 0}`, "ккал"),
        createMetricItem(
            `★ ${(recipe.rating || 5.0).toFixed(1)}`,
            `рейтинг (${recipe.reviewCount ?? 0})`
        )
    );

    const tagsRow = document.createElement("div");
    tagsRow.className = "flex flex-wrap items-center gap-2";

    const cuisinePill = document.createElement("span");
    cuisinePill.className = "px-3 py-1 rounded-full text-xs font-semibold border border-border text-muted";
    cuisinePill.textContent = recipe.cuisine || "Разное"; 

    const difficultyPill = document.createElement("span");
    difficultyPill.className = `px-3 py-1 rounded-full text-xs font-semibold border ${getDifficultClasses(recipe.difficulty)}`;
    difficultyPill.textContent = formatDifficulty(recipe.difficulty);

    tagsRow.append(cuisinePill, difficultyPill);

    if (recipe.mealType && Array.isArray(recipe.mealType)) {
        recipe.mealType.forEach((type) => {
            const mealPill = document.createElement("span");
            mealPill.className = "px-3 py-1 rounded-full text-xs font-medium bg-soft text-primary-dark";
            mealPill.textContent = type;

            tagsRow.append(mealPill);
        });
    }

    bottonBlock.append(metrics, tagsRow);

    article.append(topBlock, bottonBlock);
    return article;
}

//отображение рецептов
export function renderRecipes(container, recipes) {
    container.replaceChildren();

    recipes.forEach((recipe) => {
        container.append(createRecipeCard(recipe));
    });
}

//отображение тегов
export function renderTags(container, tags, activeTag = "") {
    container.replaceChildren();

    const allItems = [{label: "Все", value: ""}, ...tags.map((tag) => ({label: tag, value: tag}))];

    allItems.forEach(({label, value}) => {
        const isActive = value === activeTag;

        const button = document.createElement("button");
        button.type = "button";
        button.dataset.tag = value;
        button.setAttribute("aria-pressed", String(isActive));
        button.textContent = label;

        button.className = isActive
            ? "px-4 py-1.5 rounded-full text-xs font-semibold bg-primary text-text border border-primary cursor-pointer transition-colors"
            : "px-4 py-1.5 rounded-full text-xs font-medium bg-surface text-muted border border-border hover:border-accent hover:text-text cursor-pointer transition-colors";

        container.append(button);
    });
}

//отрисовка фильтра сложности
export function renderDifficultyFilter(container, activeDifficulty) {
    const items = [
        { label: "Любая сложность", value: "" },
        { label: "Легко", value: "Easy" },
        { label: "Среднее", value: "Medium" },
        { label: "Сложно", value: "Hard" },
    ];

    container.replaceChildren();

    items.forEach(({ label, value }) => {
        const isActive = value === activeDifficulty;

        const button = document.createElement("button");
        button.type = "button";
        button.dataset.difficulty = value;
        button.setAttribute("aria-pressed", String(isActive));
        button.textContent = label;

        button.className = isActive
            ? "px-4 py-1.5 rounded-full text-xs font-semibold bg-primary text-text border border-primary cursor-pointer transition-colors"
            : "px-4 py-1.5 rounded-full text-xs font-medium bg-surface text-muted border border-border hover:border-accent hover:text-text cursor-pointer transition-colors";

            container.append(button);
    });
}

//детали рецепта
export function renderRecipeDetails(recipe) {
    document.title = `${recipe.name} - Книга Рецептов`;

    const imageEl = document.getElementById("recipe-image");
    imageEl.src = recipe.image;
    imageEl.alt = recipe.name;

    document.getElementById("recipe-title").textContent = recipe.name;
    document.getElementById("recipe-rating").textContent =
        `★ ${(recipe.rating || 5.0).toFixed(1)} (${recipe.reviewCount || 0} отзывов)`;

    const metricsEl = document.getElementById("recipe-metrics");
    const totalMinutes = recipe.prepTimeMinutes + recipe.cookTimeMinutes;

    //расчет общей калорийности рецепта
    const totalCalories = (recipe.caloriesPerServing || 0) * (recipe.servings || 1);

    metricsEl.replaceChildren(
        createMetricItem(`${totalMinutes}`, "минут"),
        createMetricItem(
            `${recipe.caloriesPerServing}`,
            `ккал (${totalCalories} всего)`
        ),
        createMetricItem(`${recipe.servings}`, "порций"),
        createMetricItem(`${recipe.instructions.length}`, "шагов"),
    );

    const tagsEl = document.getElementById("recipe-tags");
    tagsEl.replaceChildren();

    const cuisinePill = document.createElement("span");
    cuisinePill.className =
        "px-3.5 py-1.5 rounded-full text-xs font-medium border border-border text-muted";
    cuisinePill.textContent = recipe.cuisine;

    const difficultyPill = document.createElement("span");
    difficultyPill.className =
        `px-3.5 py-1.5 rounded-full text-xs font-semibold border ${getDifficultClasses(recipe.difficulty)}`;
    difficultyPill.textContent = formatDifficulty(recipe.difficulty);

    tagsEl.append(cuisinePill, difficultyPill);

    if (recipe.mealType && Array.isArray(recipe.mealType)) {
        recipe.mealType.forEach((meal) => {
            const mealPill = document.createElement("span");
            mealPill.className =
                "px-3.5 py-1.5 rounded-full text-xs font-medium bg-soft text-primary-dark";
            mealPill.textContent = meal;
            tagsEl.append(mealPill);
        });
    }

    if (recipe.tags && Array.isArray(recipe.tags)) {
        recipe.tags.forEach((tag) => {
            const tagPill = document.createElement("span");
            tagPill.className = "px-3.5 py-1.5 rounded-full text-xs font-medium border border-border text-text/80";
            tagPill.textContent = `#${tag}`;
            tagsEl.append(tagPill);
        });
    }

    const ingredientsList = document.getElementById("ingredients-list");
    ingredientsList.replaceChildren();

    recipe.ingredients.forEach((ingredient) => {
        const li = document.createElement("li");
        li.className = "flex items-start gap-2.5";

        const dot = document.createElement("span");
        dot.className = "text-primary-dark font-bold select-none";
        dot.setAttribute("aria-hidden", "true");
        dot.textContent = "•";

        const text = document.createElement("span");
        text.textContent = ingredient;

        li.append(dot, text);
        ingredientsList.append(li);
    });

    const instructionsList = document.getElementById("instructions-list");
    instructionsList.replaceChildren();
    recipe.instructions.forEach((step, index) => {
        const li = document.createElement("li");
        li.className = "flex items-start gap-3";

        const stepNum = document.createElement("span");
        stepNum.className = 
            "size-6 shrink-0 rounded-full bg-soft text-primary-dark text-xs font-bold flex items-center justify-center mt-0.5";
        stepNum.textContent = String(index + 1);

        const stepText = document.createElement("span");
        stepText.className = "leading-relaxed";
        stepText.textContent = step;

        li.append(stepNum, stepText);
        instructionsList.append(li);
    });
}

//обновление карточки избранного рецепта
export function updateCardFavoriteButton(button, active) {
    button.setAttribute("aria-pressed", String(active));
    button.textContent = active ? "★" : "☆";
    const cardName = button.closest("article")?.querySelector("h2")?.textContent || "рецепт";
    button.setAttribute(
        "aria-label",
        active ? `Удалить "${cardName}" из избранного` : `Добавить "${cardName}" в избранное`
    );
    button.className = active
        ? "absolute top-2 right-2 z-10 flex items-center justify-center size-9 rounded-full text-lg border border-primary bg-primary text-text transition-colors cursor-pointer"
        : "absolute top-2 right-2 z-10 flex items-center justify-center size-9 rounded-full text-lg border border-border bg-surface text-text hover:border-accent transition-colors cursor-pointer";
}

//обновление счетчика избранного
export function updateFavoriteBadge() {
    const badge = document.getElementById("favorites-count");
    if (!badge) return;
    const count = getFavoriteIds().length;
    badge.textContent = count;
    badge.hidden = count === 0;
}