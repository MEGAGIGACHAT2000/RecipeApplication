const BASE_URL = "https://dummyjson.com";

//функция запроса к API
export async function request(endpoint, options = {}) {
    console.log(`Отправка запроса: ${BASE_URL}${endpoint}`);
    const signal = options.signal ?? AbortSignal.timeout(5000);
    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        signal,
    });
    console.log(`Ответ получен, статус: ${response.status}`);
    if (!response.ok) {
        const error = new Error(`Ошибка HTTP: ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return await response.json();
}

//получение списка рецептов с пагинацией
export async function getRecipes(limit = 9, skip = 0, options = {}) {
    const params = new URLSearchParams({ limit, skip });
    return await request(`/recipes?${params}`, options);
}

//поиск рецептов по строке
export async function searchRecipes(query, limit = 9, skip = 0, options = {}) {
    const params = new URLSearchParams({q: query, limit, skip});
    return await request(`/recipes/search?${params}`, options);
}

//получение рецептов по тегу
export async function getRecipesByTag(tag, limit = 9, skip = 0, options = {}) {
    const params = new URLSearchParams({limit, skip});
    return await request(`/recipes/tag/${encodeURIComponent(tag)}?${params}`, options);
}

//получение списка тегов
export async function getTags(options = {}) {
    return await request("/recipes/tags", options);
}

//получение одного рецепта по id
export async function getRecipeById(id, options = {}) {
    return await request(`/recipes/${encodeURIComponent(id)}`, options);
}

//создание рецепта
export async function createRecipe(recipeData, options = {}) {
    return await request("/recipes/add", {
        ...options,
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
        body: JSON.stringify(recipeData),
    });
}