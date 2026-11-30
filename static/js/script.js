
/* ==============================
   TOPICGENERATOR AI
   MAIN JAVASCRIPT
============================== */

// Get HTML elements

const topicForm = document.getElementById("topicForm");

const keywordInput = document.getElementById("keyword");
const categoryInput = document.getElementById("category");
const toneInput = document.getElementById("tone");
const countInput = document.getElementById("count");

const generateBtn = document.getElementById("generateBtn");
const regenerateBtn = document.getElementById("regenerateBtn");
const downloadBtn = document.getElementById("downloadBtn");

const loadingBox = document.getElementById("loadingBox");
const errorBox = document.getElementById("errorBox");

const resultsSection = document.getElementById("resultsSection");
const topicsContainer = document.getElementById("topicsContainer");

const favoritesContainer = document.getElementById(
    "favoritesContainer"
);

const historyContainer = document.getElementById(
    "historyContainer"
);

const favoriteCount = document.getElementById(
    "favoriteCount"
);

const resultInfo = document.getElementById("resultInfo");
const toast = document.getElementById("toast");


// Application data

let currentTopics = [];
let currentSettings = null;
let isGenerating = false;

let favorites = readStorage("topicFavorites");
let history = readStorage("topicHistory");

let toastTimer = null;


// Read local storage safely

function readStorage(key) {

    try {

        const value = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(value) ? value : [];

    } catch (error) {

        console.error("Storage error:", error);
        return [];

    }

}


// Save data to local storage

function saveStorage(key, value) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(value)
        );

    } catch (error) {

        console.error("Unable to save data:", error);
        showToast("Unable to save data in this browser.");

    }

}


// Display notification

function showToast(message) {

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}


// Show error message

function showError(message) {

    errorBox.textContent = message;
    errorBox.classList.remove("hidden");

}


// Hide error message

function hideError() {

    errorBox.textContent = "";
    errorBox.classList.add("hidden");

}


// Get user settings

function getSettings() {

    return {
        keyword: keywordInput.value.trim(),
        category: categoryInput.value,
        tone: toneInput.value,
        count: Number(countInput.value)
    };

}


// Create a unique ID

function createId() {

    if (
        window.crypto &&
        typeof window.crypto.randomUUID === "function"
    ) {

        return window.crypto.randomUUID();

    }

    return (
        Date.now().toString() +
        Math.random().toString(36).slice(2)
    );

}


// Validate topic data

function normalizeTopics(topics) {

    if (!Array.isArray(topics)) {
        throw new Error("Invalid response from AI server.");
    }

    const validTopics = topics
        .filter((topic) => {

            return (
                topic &&
                typeof topic.title === "string" &&
                topic.title.trim() !== ""
            );

        })
        .map((topic) => {

            return {
                id: createId(),
                title: topic.title.trim(),
                description: String(
                    topic.description || ""
                ).trim(),
                keywords: Array.isArray(topic.keywords)
                    ? topic.keywords.map(String)
                    : []
            };

        });

    if (validTopics.length === 0) {
        throw new Error("No valid topics were generated.");
    }

    return validTopics;

}


// Update loading state

function setLoading(loading) {

    isGenerating = loading;

    generateBtn.disabled = loading;
    regenerateBtn.disabled = loading;

    keywordInput.disabled = loading;
    categoryInput.disabled = loading;
    toneInput.disabled = loading;
    countInput.disabled = loading;

    if (loading) {

        loadingBox.classList.remove("hidden");

        generateBtn.textContent = "Generating...";
        regenerateBtn.textContent = "Regenerating...";

    } else {

        loadingBox.classList.add("hidden");

        generateBtn.textContent = "✨ Generate Topics";
        regenerateBtn.textContent = "↻ Regenerate Topics";

    }

}


// Generate topics using Gemini API

async function generateTopics(regenerate = false) {

    if (isGenerating) {
        return;
    }

    const settings = regenerate && currentSettings
        ? { ...currentSettings }
        : getSettings();

    if (!settings.keyword) {

        showError("Please enter a blog keyword.");
        keywordInput.focus();
        return;

    }

    hideError();

    setLoading(true);

    try {

        const response = await fetch("/api/generate", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(settings)

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Unable to generate topics."
            );

        }

        const newTopics = normalizeTopics(data.topics);

        currentTopics = newTopics;
        currentSettings = settings;

        displayTopics(currentTopics);

        saveGenerationHistory(
            settings,
            currentTopics
        );

        regenerateBtn.classList.remove("hidden");

        resultInfo.textContent =
            `${currentTopics.length} blog ideas generated for "${settings.keyword}".`;

        resultsSection.classList.remove("hidden");

        showToast(
            regenerate
                ? "New topics generated successfully!"
                : "Blog topics generated successfully!"
        );

    } catch (error) {

        console.error("Generation error:", error);

        showError(error.message);

    } finally {

        setLoading(false);

    }

}


// Escape HTML to prevent unsafe content

function escapeHTML(value) {

    return String(value).replace(
        /[&<>"']/g,
        (character) => {

            const replacements = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return replacements[character];

        }
    );

}


// Check whether a topic is saved

function isFavorite(topic) {

    return favorites.some((favorite) => {

        return favorite.title === topic.title;

    });

}


// Create HTML for topic card

function createTopicCard(topic, index) {

    const saved = isFavorite(topic);

    const keywordsHTML = topic.keywords
        .map((keyword) => {

            return `
                <span class="keyword-tag">
                    ${escapeHTML(keyword)}
                </span>
            `;

        })
        .join("");

    return `
        <article class="topic-card">

            <div class="topic-top">

                <span class="topic-number">
                    IDEA ${String(index + 1).padStart(2, "0")}
                </span>

                <button
                    class="favorite-btn ${saved ? "saved" : ""}"
                    data-action="favorite"
                    data-id="${escapeHTML(topic.id)}"
                    type="button"
                    aria-label="${saved ? "Remove favorite" : "Save favorite"}"
                >
                    ${saved ? "♥" : "♡"}
                </button>

            </div>

            <h3>
                ${escapeHTML(topic.title)}
            </h3>

            <p class="topic-description">
                ${escapeHTML(topic.description)}
            </p>

            <p class="keywords-label">
                SEO Keywords
            </p>

            <div class="keyword-list">
                ${keywordsHTML}
            </div>

            <div class="topic-actions">

                <button
                    class="btn btn-outline small-btn"
                    data-action="copy"
                    data-id="${escapeHTML(topic.id)}"
                    type="button"
                >
                    Copy Topic
                </button>

            </div>

        </article>
    `;

}


// Display generated topics

function displayTopics(topics) {

    topicsContainer.innerHTML = topics
        .map((topic, index) => {

            return createTopicCard(topic, index);

        })
        .join("");

}


// Get a topic by ID

function findTopic(id) {

    const allTopics = [
        ...currentTopics,
        ...favorites
    ];

    for (const entry of history) {

        if (Array.isArray(entry.topics)) {
            allTopics.push(...entry.topics);
        }

    }

    return allTopics.find((topic) => {

        return topic.id === id;

    });

}


// Copy topic to clipboard

async function copyTopic(topic) {

    const content = [
        topic.title,
        "",
        topic.description,
        "",
        "SEO Keywords:",
        topic.keywords.join(", ")
    ].join("\n");

    try {

        await navigator.clipboard.writeText(content);

        showToast("Topic copied to clipboard!");

    } catch (error) {

        console.error("Clipboard error:", error);

        showToast("Unable to copy topic.");

    }

}


// Save or remove favorite topic

function toggleFavorite(topic) {

    const existingIndex = favorites.findIndex(
        (favorite) => favorite.title === topic.title
    );

    if (existingIndex >= 0) {

        favorites.splice(existingIndex, 1);

        showToast("Removed from saved ideas.");

    } else {

        favorites.unshift({ ...topic });

        showToast("Added to saved ideas!");

    }

    saveStorage("topicFavorites", favorites);

    updateFavoriteCount();

    displayTopics(currentTopics);

    displayFavorites();

}


// Update favorite counter

function updateFavoriteCount() {

    favoriteCount.textContent = favorites.length;

}


// Display saved favorites

function displayFavorites() {

    if (favorites.length === 0) {

        favoritesContainer.innerHTML = `
            <div class="empty-state">

                <div class="empty-state-icon">♡</div>

                <h3>No saved ideas yet</h3>

                <p>
                    Generate blog topics and save your favorites.
                </p>

            </div>
        `;

        return;

    }

    favoritesContainer.innerHTML = favorites
        .map((topic, index) => {

            return createTopicCard(topic, index);

        })
        .join("");

}


// Save generation history

function saveGenerationHistory(settings, topics) {

    const historyEntry = {
        id: createId(),
        keyword: settings.keyword,
        category: settings.category,
        tone: settings.tone,
        count: topics.length,
        date: new Date().toLocaleString(),
        topics: topics.map((topic) => ({ ...topic }))
    };

    history.unshift(historyEntry);

    // Keep the latest 30 generations
    history = history.slice(0, 30);

    saveStorage("topicHistory", history);

    displayHistory();

}


// Display generation history

function displayHistory() {

    if (history.length === 0) {

        historyContainer.innerHTML = `
            <div class="empty-state">

                <div class="empty-state-icon">◷</div>

                <h3>No history available</h3>

                <p>
                    Your generated topics will appear here.
                </p>

            </div>
        `;

        return;

    }

    historyContainer.innerHTML = history
        .map((entry) => {

            return `
                <div class="history-item">

                    <h3>
                        ${escapeHTML(entry.keyword)}
                    </h3>

                    <p class="history-meta">
                        ${escapeHTML(entry.category)}
                        ·
                        ${escapeHTML(entry.tone)}
                        ·
                        ${escapeHTML(entry.count)} topics
                        ·
                        ${escapeHTML(entry.date)}
                    </p>

                    <div class="history-actions">

                        <button
                            class="btn btn-primary small-btn"
                            data-action="view-history"
                            data-id="${escapeHTML(entry.id)}"
                            type="button"
                        >
                            View Topics
                        </button>

                        <button
                            class="btn btn-outline small-btn"
                            data-action="delete-history"
                            data-id="${escapeHTML(entry.id)}"
                            type="button"
                        >
                            Delete
                        </button>

                    </div>

                </div>
            `;

        })
        .join("");

}


// Open a previous generation

function viewHistory(id) {

    const entry = history.find((item) => {

        return item.id === id;

    });

    if (!entry) {
        return;
    }

    currentTopics = entry.topics.map(
        (topic) => ({ ...topic })
    );

    currentSettings = {
        keyword: entry.keyword,
        category: entry.category,
        tone: entry.tone,
        count: Number(entry.count)
    };

    keywordInput.value = entry.keyword;
    categoryInput.value = entry.category;
    toneInput.value = entry.tone;
    countInput.value = String(entry.count);

    displayTopics(currentTopics);

    resultInfo.textContent =
        `Previous ideas for "${entry.keyword}".`;

    resultsSection.classList.remove("hidden");
    regenerateBtn.classList.remove("hidden");

    hideError();

    showPage("generator");

    resultsSection.scrollIntoView({
        behavior: "smooth"
    });

}


// Delete a history entry

function deleteHistory(id) {

    history = history.filter((entry) => {

        return entry.id !== id;

    });

    saveStorage("topicHistory", history);

    displayHistory();

    showToast("History entry deleted.");

}


// Clear all history

function clearHistory() {

    if (history.length === 0) {
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to clear all history?"
    );

    if (!confirmed) {
        return;
    }

    history = [];

    saveStorage("topicHistory", history);

    displayHistory();

    showToast("Generation history cleared.");

}


// Download topics as TXT

function downloadTopics() {

    if (currentTopics.length === 0) {

        showToast("Generate topics before downloading.");
        return;

    }

    const lines = [
        "TOPICGENERATOR AI",
        "Generated Blog Topic Ideas",
        "================================",
        ""
    ];

    currentTopics.forEach((topic, index) => {

        lines.push(
            `${index + 1}. ${topic.title}`
        );

        lines.push("");

        lines.push(topic.description);

        lines.push("");

        lines.push(
            `SEO Keywords: ${topic.keywords.join(", ")}`
        );

        lines.push("");
        lines.push("--------------------------------");
        lines.push("");

    });

    const fileContent = lines.join("\n");

    const blob = new Blob(
        [fileContent],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "TopicGenerator-AI-Topics.txt";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    showToast("Topics downloaded successfully!");

}


// Switch between pages

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(
        (page) => {

            page.classList.remove("active-page");

        }
    );

    document.querySelectorAll(".nav-item").forEach(
        (button) => {

            button.classList.remove("active");

        }
    );

    const selectedPage = document.getElementById(
        pageName + "Page"
    );

    if (selectedPage) {
        selectedPage.classList.add("active-page");
    }

    const selectedButton = document.querySelector(
        `[data-page="${pageName}"]`
    );

    if (selectedButton) {
        selectedButton.classList.add("active");
    }

    if (pageName === "favorites") {
        displayFavorites();
    }

    if (pageName === "history") {
        displayHistory();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// Handle topic card buttons

function handleTopicAction(event) {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const id = button.dataset.id;

    const topic = findTopic(id);

    if (!topic) {
        return;
    }

    if (action === "copy") {
        copyTopic(topic);
    }

    if (action === "favorite") {
        toggleFavorite(topic);
    }

}


// ==============================
// EVENT LISTENERS
// ==============================

// Generate topics

topicForm.addEventListener("submit", (event) => {

    event.preventDefault();

    generateTopics(false);

});


// Regenerate topics

regenerateBtn.addEventListener("click", () => {

    generateTopics(true);

});


// Download topics

downloadBtn.addEventListener("click", () => {

    downloadTopics();

});


// Topic card actions

topicsContainer.addEventListener(
    "click",
    handleTopicAction
);

favoritesContainer.addEventListener(
    "click",
    handleTopicAction
);


// Sidebar navigation

document.querySelectorAll(".nav-item").forEach(
    (button) => {

        button.addEventListener("click", () => {

            showPage(button.dataset.page);

        });

    }
);


// History actions

historyContainer.addEventListener("click", (event) => {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "view-history") {
        viewHistory(id);
    }

    if (action === "delete-history") {
        deleteHistory(id);
    }

});


// Clear history

document.getElementById(
    "clearHistoryBtn"
).addEventListener("click", clearHistory);


// ==============================
// INITIALIZE APPLICATION
// ==============================

function initializeApp() {

    updateFavoriteCount();

    displayFavorites();

    displayHistory();

    showPage("generator");

}

initializeApp();
