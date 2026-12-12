import { createRecipe } from "./api.js";
import { createRecipeCard, renderRecipes } from "./render.js";

const form = document.getElementById("add-recipe-form");
const submitBtn = document.getElementById("submit-btn");
const previewBtn = document.getElementById("preview-btn");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const successBox = document.getElementById("success-box");
const createdPreview = document.getElementById("created-preview");

//элементы для управления заголовками в success-box
const successTitle = document.getElementById("success-title");
const successTag = document.getElementById("success-tag");
const successDesc = document.getElementById("success-desc");

//элементы для секции "добавлено за сеанс"
const sessionSection = document.getElementById("session-section");
const sessionGrid = document.getElementById("session-grid");
const sessionCount = document.getElementById("session-count");

const DEFAULT_IMAGE = "https://cdn.dummyjson.com/recipe-images/1.webp";

//массив для хранения добавленных за сеанс рецептов
let sessionRecipes = [];

//преобразование многострочного текста в массив
function parseLines(rawText) {
    return String(rawText)
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);   
}

//преобразование тегов (через запятую) в массив
function parseTags(rawText) {
    return String(rawText)
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
}

//сборка объекта рецепта
function buildRecipeFromForm() {
    const formData = new FormData(form);
    const imageURL = String(formData.get("image") || "").trim();

    const ingredients = parseLines(formData.get("ingredients"));
    const instructions = parseLines(formData.get("instructions"));

    //валидация непустых списков
    const ingredientsField = document.getElementById("ingredients");
    const instructionsField = document.getElementById("instructions");

    if (ingredients.length === 0) {
        ingredientsField.setCustomValidity("Добавьте хотя бы один ингредиент");
    } else {
        ingredientsField.setCustomValidity("");
    }

    if (instructions.length === 0) {
        instructionsField.setCustomValidity("Добавьте хотя бы один шаг приготовления");
    } else {
        instructionsField.setCustomValidity("");
    }

    return {
        name: String(formData.get("name")).trim(),
        cuisine: String(formData.get("cuisine")).trim(),
        difficulty: String(formData.get("difficulty")).trim(),
        prepTimeMinutes: Number(formData.get("prepTimeMinutes")), 
        cookTimeMinutes: Number(formData.get("cookTimeMinutes")),
        servings: Number(formData.get("servings")),
        caloriesPerServing: Number(formData.get("caloriesPerServing")),
        image: imageURL || DEFAULT_IMAGE,
        ingredients: ingredients,
        instructions: instructions,
        tags: parseTags(formData.get("tags")),
        mealType: formData.getAll("mealType")
    };
}

//сброс кастомной ошибки при вводе текста
document.getElementById("ingredients").addEventListener("input", (e) => e.target.setCustomValidity(""));
document.getElementById("instructions").addEventListener("input", (e) => e.target.setCustomValidity(""));

//предпросмотр
//предпросмотр
previewBtn.addEventListener("click", () => {
    //стандартная валидность формы и кастомная валидация
    if (!form.reportValidity()) return;

    const previewRecipe = buildRecipeFromForm();

    //добавление недостающих для отрисовки поля
    const previewCardData = {
        rating: 5.0,
        reviewCount: 0,
        ...previewRecipe,
    };

    //настраиваем тексты для режима предпросмотра
    successTag.textContent = "Предпросмотр";
    successTag.className = "inline-block px-3 py-1 rounded-full bg-accent text-text text-xs font-semibold mb-2";
    successTitle.textContent = "Предварительный просмотр карточки";
    successDesc.textContent = "Так карточка будет выглядеть в каталоге (ещё не отправлено).";

    // Очищаем предыдущий предпросмотр
    createdPreview.replaceChildren();
    
    // 1. Добавляем карточку
    const card = createRecipeCard(previewCardData);
    // Убираем ссылку с карточки, чтобы при клике не переходить на несуществующую страницу
    const link = card.querySelector('a');
    if (link) link.removeAttribute('href'); 
    
    createdPreview.append(card);

    // 2. Добавляем блок с ингредиентами и инструкциями (для наглядности)
    const detailsBlock = document.createElement("div");
    detailsBlock.className = "mt-6 bg-surface border border-border rounded-2xl p-6 flex flex-col gap-4";
    
    // Ингредиенты
    const ingTitle = document.createElement("h3");
    ingTitle.className = "font-bold text-primary-dark";
    ingTitle.textContent = "Ингредиенты:";
    
    const ingList = document.createElement("ul");
    ingList.className = "list-disc list-inside text-sm text-text flex flex-col gap-1";
    previewRecipe.ingredients.forEach(ing => {
        const li = document.createElement("li");
        li.textContent = ing;
        ingList.append(li);
    });

    // Инструкции
    const instTitle = document.createElement("h3");
    instTitle.className = "font-bold text-primary-dark mt-2";
    instTitle.textContent = "Шаги приготовления:";
    
    const instList = document.createElement("ol");
    instList.className = "list-decimal list-inside text-sm text-text flex flex-col gap-1";
    previewRecipe.instructions.forEach(inst => {
        const li = document.createElement("li");
        li.textContent = inst;
        instList.append(li);
    });

    detailsBlock.append(ingTitle, ingList, instTitle, instList);
    
    // Делаем контейнер предпросмотра чуть шире, чтобы влезло всё
    createdPreview.classList.remove("max-w-sm");
    createdPreview.classList.add("max-w-2xl", "w-full");

    createdPreview.append(detailsBlock);

    successBox.hidden = false;
    successBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

//обработчик отправки формы
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    errorBox.hidden = true;
    successBox.hidden = true;

    const newRecipe = buildRecipeFromForm();

    //повторная проверка перед отправкой (на случай если submit вызван программно)
    if (!form.reportValidity()) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Публикация...";

    try {
        const createdRecipe = await createRecipe(newRecipe); 

        //настраиваем тексты для режима успешной отправки
        successTag.textContent = "POST /recipes/add • 201 Created";
        successTag.className = "inline-block px-3 py-1 rounded-full bg-primary text-text text-xs font-semibold mb-2";
        successTitle.innerHTML = `Рецепт успешно добавлен (ID: <span id="created-id">${createdRecipe.id}</span>)`;
        successDesc.textContent = "Сервер DummyJSON вернул созданный объект с присвоенным номером. Так карточка будет выглядеть в каталоге:";

        const previewRecipe = {
            rating: 5.0,
            reviewCount: 0,
            mealType: [],
            ...createdRecipe,
        };
        
        createdPreview.replaceChildren(createRecipeCard(previewRecipe));

        sessionRecipes.unshift(previewRecipe);
        sessionCount.textContent = sessionRecipes.length;
        sessionSection.hidden = false;
        renderRecipes(sessionGrid, sessionRecipes);

        successBox.hidden = false;
        form.reset();
        successBox.scrollIntoView({behavior: "smooth", block: "nearest"});
    } catch (error) {
        console.error("Ошибка при создании рецепта: ", error);

        if (error.name === "TimeoutError") {
            errorText.textContent = "Сервер слишком долго не отвечает. Проверьте соединение и попробуйте снова.";
        } else {
            errorText.textContent = error.message;
        }

        errorBox.hidden = false;
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Опубликовать рецепт";
    }
});