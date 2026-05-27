const API_BASE = "https://jsonplaceholder.typicode.com";

let tasks = [];
let currentFilter = "all";
let searchQuery = "";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const addBtn = document.querySelector("#add-btn");
const taskList = document.querySelector(".task-list");
const loader = document.querySelector("#loader");
const errorMessage = document.querySelector("#error-message");
const userInfo = document.querySelector("#user-info");
const taskCounter = document.querySelector("#task-counter");
const searchInput = document.querySelector(".search-input");
const filtersContainer = document.querySelector(".filters");

function showLoader() {
  loader.hidden = false;
}

function hideLoader() {
  loader.hidden = true;
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function hideError() {
  errorMessage.hidden = true;
  errorMessage.textContent = "";
}

function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.classList.add("task-item");
  li.dataset.id = task.id;

  if (task.completed) {
    li.classList.add("completed");
  }

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.classList.add("task-checkbox");

  const span = document.createElement("span");
  span.textContent = task.title;
  span.classList.add("task-title");

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.textContent = "Видалити";
  deleteBtn.classList.add("task-delete");

  li.append(checkbox, span, deleteBtn);
  return li;
}

function getFilteredTasks() {
  return tasks.filter((task) => {
    const title = task.title.toLowerCase();
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = query === "" || title.includes(query);

    let matchesFilter = true;
    if (currentFilter === "active") {
      matchesFilter = !task.completed;
    } else if (currentFilter === "completed") {
      matchesFilter = task.completed;
    }

    return matchesFilter && matchesSearch;
  });
}

function updateCounter() {
  const activeCount = tasks.filter((task) => !task.completed).length;
  taskCounter.textContent = `${activeCount} активних завдань`;
}

function renderUserInfo(user) {
  userInfo.textContent = `Користувач: ${user.name} (${user.email})`;
}

function renderTasks() {
  const filtered = getFilteredTasks();
  taskList.textContent = "";

  if (filtered.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.classList.add("task-list__empty");
    emptyLi.textContent =
      searchQuery.trim() !== ""
        ? "Завдань за вашим запитом не знайдено."
        : "Немає завдань для відображення.";
    taskList.appendChild(emptyLi);
    return;
  }

  filtered.forEach((task) => {
    taskList.appendChild(createTaskElement(task));
  });
}

function setActiveFilterButton(filter) {
  const buttons = filtersContainer.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.classList.toggle("filter-btn--active", btn.dataset.filter === filter);
  });
}

function updateAddButtonState() {
  const hasText = taskInput.value.trim().length > 0;
  addBtn.disabled = !hasText;
}

async function loadInitialData() {
  showLoader();
  hideError();

  try {
    const [todosResponse, userResponse] = await Promise.all([
      fetch(`${API_BASE}/todos?_limit=20`),
      fetch(`${API_BASE}/users/1`),
    ]);

    if (!todosResponse.ok || !userResponse.ok) {
      throw new Error("Помилка завантаження даних");
    }

    const [todos, user] = await Promise.all([
      todosResponse.json(),
      userResponse.json(),
    ]);

    tasks = todos;
    renderUserInfo(user);
    renderTasks();
    updateCounter();
  } catch (error) {
    showError("Не вдалося завантажити дані. Спробуйте пізніше.");
    console.error("Помилка:", error);
  } finally {
    hideLoader();
  }
}

async function addTask(title) {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) return;

  showLoader();
  hideError();

  try {
    const response = await fetch(`${API_BASE}/todos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        title: trimmedTitle,
        completed: false,
        userId: 1,
      }),
    });

    if (!response.ok) {
      throw new Error(`Помилка HTTP: ${response.status}`);
    }

    const newTask = await response.json();
    tasks.unshift(newTask);
    taskInput.value = "";
    updateAddButtonState();
    renderTasks();
    updateCounter();
  } catch (error) {
    showError("Не вдалося створити завдання.");
    console.error("Помилка створення:", error);
  } finally {
    hideLoader();
  }
}

async function toggleTask(id, completed) {
  hideError();

  try {
    const response = await fetch(`${API_BASE}/todos/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({ completed }),
    });

    if (!response.ok) {
      throw new Error(`Помилка HTTP: ${response.status}`);
    }

    const task = tasks.find((item) => item.id === id);
    if (task) {
      task.completed = completed;
    }
    renderTasks();
    updateCounter();
  } catch (error) {
    showError("Не вдалося оновити завдання.");
    console.error("Помилка оновлення:", error);
    renderTasks();
  }
}

async function deleteTask(id) {
  hideError();

  try {
    const response = await fetch(`${API_BASE}/todos/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(`Помилка HTTP: ${response.status}`);
    }

    tasks = tasks.filter((task) => task.id !== id);
    renderTasks();
    updateCounter();
  } catch (error) {
    showError("Не вдалося видалити завдання.");
    console.error("Помилка видалення:", error);
  }
}

function handleTaskListClick(event) {
  const target = event.target;
  const taskItem = target.closest(".task-item");

  if (!taskItem || taskItem.classList.contains("task-list__empty")) {
    return;
  }

  const taskId = Number(taskItem.dataset.id);

  if (target.classList.contains("task-delete")) {
    deleteTask(taskId);
    return;
  }

  if (target.classList.contains("task-checkbox")) {
    toggleTask(taskId, target.checked);
  }
}

function handleFilterClick(event) {
  const button = event.target.closest(".filter-btn");
  if (!button) return;

  currentFilter = button.dataset.filter;
  setActiveFilterButton(currentFilter);
  renderTasks();
}

function handleSearchInput(event) {
  searchQuery = event.target.value;
  renderTasks();
}

const debouncedSearch = debounce(handleSearchInput, 300);

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskInput.value);
});

taskInput.addEventListener("input", updateAddButtonState);

taskInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    taskInput.value = "";
    updateAddButtonState();
    taskInput.blur();
  }
});

searchInput.addEventListener("input", debouncedSearch);

filtersContainer.addEventListener("click", handleFilterClick);

taskList.addEventListener("click", handleTaskListClick);

document.addEventListener("DOMContentLoaded", loadInitialData);
