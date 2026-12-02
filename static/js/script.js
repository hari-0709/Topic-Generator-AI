// TOPICGENERATOR AI

const $ = (id) => document.getElementById(id);

let token = "";
let currentTopics = [];
let favorites = [];
let history = [];
let currentSettings = null;
let toastTimer;


// Display notification

function showToast(message) {

    $("toast").textContent = message;

    $("toast").classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        $("toast").classList.remove("show");

    }, 3000);

}


// Display error

function showError(message) {

    $("errorBox").textContent = message;

    $("errorBox").classList.remove("hidden");

}


// Hide error

function hideError() {

    $("errorBox").classList.add("hidden");

}


// Escape HTML

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        (character) => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"

        })[character]
    );

}


// API connection

async function api(url, method = "GET", body = null) {

    const options = {

        method: method,

        headers: {

            "Content-Type": "application/json",

            "Authorization": `Bearer ${token}`

        }

    };

    if (body !== null) {

        options.body = JSON.stringify(body);

    }

    const response = await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.error || "Request failed."
        );

    }

    return data;

}


// Automatic guest connection

async function connectGuest() {

    try {

        const refreshToken = sessionStorage.getItem(
            "topicGuestRefresh"
        );

        const response = await fetch("/api/guest", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                refresh_token: refreshToken

            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Connection failed."
            );

        }

        token = data.token;

        sessionStorage.setItem(
            "topicGuestRefresh",
            data.refresh_token
        );

        await refreshCloud();

        $("connectionStatus").textContent =
            "Supabase Connected";

        $("generateBtn").disabled = false;

        showToast("Database connected successfully!");

    } catch (error) {

        $("connectionStatus").textContent =
            "Connection Failed";

        showError(error.message);

    }

}


// Retrieve database records

async function refreshCloud() {

    const favoriteData = await api("/api/favorites");

    const historyData = await api("/api/history");

    favorites = favoriteData.topics || [];

    history = historyData.topics || [];

    $("favoriteCount").textContent = favorites.length;

    displayFavorites();

    displayHistory();

}


// Get form settings

function getSettings() {

    return {

        keyword: $("keyword").value.trim(),

        category: $("category").value,

        tone: $("tone").value,

        count: Number($("count").value)

    };

}


// Generate topics

async function generateTopics(regenerate = false) {

    if (!token) {

        showError("Database is not connected.");

        return;

    }

    const settings = regenerate && currentSettings
        ? currentSettings
        : getSettings();

    if (!settings.keyword) {

        showError("Please enter a keyword.");

        return;

    }

    hideError();

    $("loadingBox").classList.remove("hidden");

    $("generateBtn").disabled = true;

    $("regenerateBtn").disabled = true;

    try {

        const data = await api(

            "/api/generate",

            "POST",

            settings

        );

        currentTopics = data.topics;

        currentSettings = settings;

        displayTopics();

        $("resultsSection").classList.remove("hidden");

        $("regenerateBtn").classList.remove("hidden");

        $("resultInfo").textContent =

            `${currentTopics.length} topics generated for ${settings.keyword}`;

        await refreshCloud();

        showToast("Topics generated and saved!");

    } catch (error) {

        showError(error.message);

    } finally {

        $("loadingBox").classList.add("hidden");

        $("generateBtn").disabled = false;

        $("regenerateBtn").disabled = false;

    }

}


// Check favorite status

function isFavorite(topic) {

    return favorites.some(

        (item) => item.id === topic.id

    );

}


// Create topic card

function createTopicCard(topic, index) {

    const saved = isFavorite(topic);

    const keywords = (topic.keywords || [])

        .map((keyword) => `

            <span class="keyword-tag">

                ${escapeHTML(keyword)}

            </span>

        `).join("");

    return `

        <article class="topic-card">

            <div class="topic-top">

                <span class="topic-number">

                    IDEA ${index + 1}

                </span>

                <button

                    class="favorite-btn ${saved ? "saved" : ""}"

                    data-action="favorite"

                    data-id="${escapeHTML(topic.id)}"

                    type="button">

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

                ${keywords}

            </div>

            <div class="topic-actions">

                <button

                    class="btn btn-outline small-btn"

                    data-action="copy"

                    data-id="${escapeHTML(topic.id)}"

                    type="button">

                    Copy Topic

                </button>

            </div>

        </article>

    `;

}


// Display generated topics

function displayTopics() {

    $("topicsContainer").innerHTML = currentTopics

        .map(createTopicCard)

        .join("");

}


// Display favorites

function displayFavorites() {

    if (favorites.length === 0) {

        $("favoritesContainer").innerHTML = `

            <div class="empty-state">

                <h3>No saved ideas yet</h3>

                <p>Save your favorite blog topics.</p>

            </div>

        `;

        return;

    }

    $("favoritesContainer").innerHTML = favorites

        .map(createTopicCard)

        .join("");

}


// Find topic

function findTopic(id) {

    return [

        ...currentTopics,

        ...favorites,

        ...history

    ].find((topic) => topic.id === id);

}


// Toggle favorite

async function toggleFavorite(topic) {

    try {

        const status = !isFavorite(topic);

        await api("/api/favorite", "POST", {

            id: topic.id,

            status: status

        });

        await refreshCloud();

        displayTopics();

        showToast(

            status
                ? "Added to favorites!"
                : "Removed from favorites!"

        );

    } catch (error) {

        showToast(error.message);

    }

}


// Copy topic

async function copyTopic(topic) {

    const content = [

        topic.title,

        topic.description,

        "SEO Keywords: " +

        (topic.keywords || []).join(", ")

    ].join("\n\n");

    try {

        await navigator.clipboard.writeText(content);

        showToast("Topic copied!");

    } catch (error) {

        showToast("Unable to copy topic.");

    }

}


// Group history by generation

function groupHistory() {

    const groups = {};

    history.forEach((topic) => {

        const id = topic.generation_id || topic.id;

        if (!groups[id]) {

            groups[id] = {

                id: id,

                keyword: topic.keyword,

                category: topic.category,

                tone: topic.tone,

                date: topic.created_at,

                topics: []

            };

        }

        groups[id].topics.push(topic);

    });

    return Object.values(groups);

}


// Display history

function displayHistory() {

    const groups = groupHistory();

    if (groups.length === 0) {

        $("historyContainer").innerHTML = `

            <div class="empty-state">

                <h3>No history available</h3>

                <p>Generated topics will appear here.</p>

            </div>

        `;

        return;

    }

    $("historyContainer").innerHTML = groups

        .map((entry) => `

            <div class="history-item">

                <h3>

                    ${escapeHTML(entry.keyword)}

                </h3>

                <p class="history-meta">

                    ${escapeHTML(entry.category)} ·

                    ${escapeHTML(entry.tone)} ·

                    ${entry.topics.length} topics ·

                    ${escapeHTML(
                        new Date(entry.date).toLocaleString()
                    )}

                </p>

                <div class="history-actions">

                    <button

                        class="btn btn-primary small-btn"

                        data-action="view-history"

                        data-id="${escapeHTML(entry.id)}">

                        View Topics

                    </button>

                    <button

                        class="btn btn-outline small-btn"

                        data-action="delete-history"

                        data-id="${escapeHTML(entry.id)}">

                        Delete

                    </button>

                </div>

            </div>

        `).join("");

}


// View history

function viewHistory(id) {

    const entry = groupHistory().find(

        (item) => item.id === id

    );

    if (!entry) return;

    currentTopics = entry.topics;

    currentSettings = {

        keyword: entry.keyword,

        category: entry.category,

        tone: entry.tone,

        count: [3, 5, 10].includes(entry.topics.length)
            ? entry.topics.length
            : 5

    };

    $("keyword").value = entry.keyword;

    $("category").value = entry.category;

    $("tone").value = entry.tone;

    $("count").value = currentSettings.count;

    displayTopics();

    $("resultsSection").classList.remove("hidden");

    $("regenerateBtn").classList.remove("hidden");

    $("resultInfo").textContent =

        `Previous topics for ${entry.keyword}`;

    showPage("generator");

}


// Delete history

async function deleteHistory(id) {

    try {

        await api(

            `/api/history/${encodeURIComponent(id)}`,

            "DELETE"

        );

        await refreshCloud();

        showToast("History entry removed.");

    } catch (error) {

        showToast(error.message);

    }

}


// Clear history

async function clearHistory() {

    if (!confirm("Clear all generation history?")) {

        return;

    }

    try {

        await api("/api/history", "DELETE");

        await refreshCloud();

        showToast("History cleared.");

    } catch (error) {

        showToast(error.message);

    }

}


// Download topics

function downloadTopics() {

    if (!currentTopics.length) {

        showToast("Generate topics first.");

        return;

    }

    const content = currentTopics.map(

        (topic, index) =>

            `${index + 1}. ${topic.title}\n\n` +

            `${topic.description}\n\n` +

            `SEO Keywords: ${topic.keywords.join(", ")}\n`

    ).join("\n------------------------\n");

    const blob = new Blob(

        [content],

        { type: "text/plain;charset=utf-8" }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "TopicGenerator-Topics.txt";

    link.click();

    URL.revokeObjectURL(url);

    showToast("Topics downloaded!");

}


// Page navigation

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(

        (page) => page.classList.remove("active-page")

    );

    document.querySelectorAll(".nav-item").forEach(

        (button) => button.classList.remove("active")

    );

    $(pageName + "Page").classList.add("active-page");

    document.querySelector(

        `[data-page="${pageName}"]`

    ).classList.add("active");

    window.scrollTo(0, 0);

}


// Topic card events

function handleTopicAction(event) {

    const button = event.target.closest(

        "button[data-action]"

    );

    if (!button) return;

    const topic = findTopic(button.dataset.id);

    if (!topic) return;

    if (button.dataset.action === "favorite") {

        toggleFavorite(topic);

    }

    if (button.dataset.action === "copy") {

        copyTopic(topic);

    }

}


// Form submission

$("topicForm").addEventListener("submit", (event) => {

    event.preventDefault();

    generateTopics();

});


// Regenerate button

$("regenerateBtn").addEventListener("click", () => {

    generateTopics(true);

});


// Download button

$("downloadBtn").addEventListener(

    "click",

    downloadTopics

);


// Favorite and topic buttons

$("topicsContainer").addEventListener(

    "click",

    handleTopicAction

);

$("favoritesContainer").addEventListener(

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


// History buttons

$("historyContainer").addEventListener("click", (event) => {

    const button = event.target.closest(

        "button[data-action]"

    );

    if (!button) return;

    const id = button.dataset.id;

    if (button.dataset.action === "view-history") {

        viewHistory(id);

    }

    if (button.dataset.action === "delete-history") {

        deleteHistory(id);

    }

});


// Clear history button

$("clearHistoryBtn").addEventListener(

    "click",

    clearHistory

);


// Initialize application

displayFavorites();

displayHistory();

showPage("generator");

connectGuest();
