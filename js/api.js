const BASE_URL = "https://dummyjson.com";

export async function request(endpoint, options = {}) {
    console.log(`Отправка запроса: ${BASE_URL}${endpoint}`);
    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    console.log(`Ответ получен, статус: ${response.status}`);

    if (!response.ok) {
        const error = new Error(`Ошибка HTTP: ${response.status}`);
        error.status = response.status;
        throw error;
    }

    return await response.json();
}

export async function getRecipes(limit = 9, skip = 0, options = {}) {
    const params = new URLSearchParams({ limit, skip });
    return await request(`/recipes?${params}`, options);
}

export async function searchRecipes(query, limit = 9, skip = 0, options = {}) {
    const params = new URLSearchParams({q: query, limit, skip});
    return await request(`/recipes/search?${params}`, options);
}

export async function getRecipesByTag(tag, limit = 9, skip = 0, options = {}) {
    const params = new URLSearchParams({limit, skip});
    return await request(`/recipes/tag/${encodeURIComponent(tag)}?${params}`, options);
}

export async function getTags(options = {}) {
    return await request("/recipes/tags", options);
}

export async function getRecipeById(id, options = {}) {
    return await request(`/recipes/${encodeURIComponent(id)}`, options);
}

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