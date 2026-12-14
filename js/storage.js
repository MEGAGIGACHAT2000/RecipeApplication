const FAVORITES_KEY = "favoriteRecipes";

//получение массива с id избранными реуцептами
export function getFavoriteIds() {
    try {
        const raw = localStorage.getItem(FAVORITES_KEY);
        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(Number) : [];
    } catch (error) {
        console.warn("Не удалось прочитать избранное из localStorage: ", error);
        return [];
    }
}

//проверка, что рецепт находится в избранном
export function isFavorite(id) {
    return getFavoriteIds().includes(Number(id));
}

//переключатель избранного и возвращение нового состояния
export function toggleFavorite(id) {
    const numericId = Number(id);
    const ids = getFavoriteIds();
    const exists = ids.includes(numericId);

    const updateIds = exists
        ? ids.filter((item) => item !== numericId)
        : [...ids, numericId];

    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(updateIds));
    } catch (error) {
        console.error("Не удалось сохранить избранное в localStorage: ", error);
    }

    return !exists;
}

//очистка избранного
export function clearFavorites() {
    localStorage.removeItem(FAVORITES_KEY);
}

const FILTERS_KEY = "catalogFilters";

//сохранение текущих фильтров
export function saveCatologFilters(filters) {
    try {
        sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
    } catch (error) {
        console.error("Не удалось сохранить фильтры: ", error);
    }
}

//получение сохраненных фильтров
export function getCatalogFilters() {
    try {
        const raw = sessionStorage.getItem(FILTERS_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (error) {
        console.error("Не удалось прочитать фильтры: ", error);
        return {};
    }
}