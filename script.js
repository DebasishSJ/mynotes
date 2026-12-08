const titleInput = document.getElementById("noteTitle");
const contentInput = document.getElementById("noteContent");
const categorySelect = document.getElementById("noteCategory");
const addBtn = document.getElementById("addBtn");
const cancelBtn = document.getElementById("cancelBtn");
const notesContainer = document.getElementById("notesContainer");
const searchInput = document.getElementById("searchInput");
const categoryFilters = document.getElementById("categoryFilters");
const noteCount = document.getElementById("noteCount");
const themeBtn = document.getElementById("themeBtn");
const toast = document.getElementById("toast");

const CATEGORIES = ["Personal", "Study", "Work", "Ideas"];

// ===== 2. Notes load / save =====
function normalizeNote(note, i) {
  return {
    id: Number(note.id) || Date.now() + i,
    title: String(note.title || ""),
    content: String(note.content || ""),
    category: CATEGORIES.includes(note.category) ? note.category : "Personal",
    createdAt: note.createdAt || null,
    updatedAt: note.updatedAt || null,
    oldDate: note.oldDate || note.date || ""
  };
}

function loadNotes() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem("notes"));
  } catch (e) {
    data = null;
  }
  if (!Array.isArray(data)) return [];
  return data.map(normalizeNote);
}

let notes = loadNotes();
let editId = null;
let activeFilter = "All";

function saveNotes() {
  localStorage.setItem("notes", JSON.stringify(notes));
}

// ===== 3. Helpers =====
function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function getDateText(note) {
  let text = "";
  if (note.createdAt) {
    text = "Created: " + formatDateTime(note.createdAt);
  } else if (note.oldDate) {
    text = note.oldDate;
  }
  if (note.updatedAt) {
    text += " | Edited: " + formatDateTime(note.updatedAt);
  }
  return text;
}

function findNote(id) {
  return notes.find(function (n) {
    return n.id === id;
  });
}

// ===== 4. Toast (chhota notification) =====
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("show");
  }, 3000);
}

// ===== 5. Notes dikhao =====
function displayNotes() {
  notesContainer.innerHTML = "";

  const searchText = searchInput.value.trim().toLowerCase();

  const filtered = notes.filter(function (note) {
    const matchesSearch =
      note.title.toLowerCase().includes(searchText) ||
      note.content.toLowerCase().includes(searchText);

    const matchesFilter = activeFilter === "All" || note.category === activeFilter;

    return matchesSearch && matchesFilter;
  });

  const visibleNotes = filtered.reverse(); // newest note upar

  noteCount.textContent =
    "Showing " + visibleNotes.length + " of " + notes.length + (notes.length === 1 ? " note" : " notes");

  if (visibleNotes.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-msg";
    empty.textContent =
      notes.length === 0
        ? "NO NOTES YET."
        : "no match found.";
    notesContainer.appendChild(empty);
    return;
  }

  visibleNotes.forEach(function (note) {
    const noteDiv = document.createElement("div");
    noteDiv.classList.add("note");

    noteDiv.innerHTML = `
      <h3>${escapeHTML(note.title) || "Untitled"}</h3>
      <p>${escapeHTML(note.content)}</p>
      <div class="note-meta">
        <span class="badge cat-${note.category.toLowerCase()}">${note.category}</span>
        <small class="note-date">🕒 ${escapeHTML(getDateText(note))}</small>
      </div>
      <div class="note-actions">
        <button class="copy-btn" data-action="copy" data-id="${note.id}">Copy</button>
        <button class="edit-btn" data-action="edit" data-id="${note.id}">Edit</button>
        <button class="delete-btn" data-action="delete" data-id="${note.id}">Delete</button>
      </div>
    `;
    notesContainer.appendChild(noteDiv);
  });
}

// ===== 6. Note ke buttons (Copy / Edit / Delete) =====
notesContainer.addEventListener("click", function (e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;

  if (action === "delete") deleteNote(id);
  if (action === "edit") editNote(id);
  if (action === "copy") copyNote(id);
});

function deleteNote(id) {
  notes = notes.filter(function (n) {
    return n.id !== id;
  });

  if (editId === id) resetForm();

  saveNotes();
  displayNotes();
}

function editNote(id) {
  const note = findNote(id);
  if (!note) return;

  titleInput.value = note.title;
  contentInput.value = note.content;
  categorySelect.value = note.category;
  editId = id;
  addBtn.textContent = "Update Note";
  cancelBtn.hidden = false;
  titleInput.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function copyNote(id) {
  const note = findNote(id);
  if (!note) return;

  const text = note.title + "\n\n" + note.content;
  navigator.clipboard
    .writeText(text)
    .then(function () {
      showToast("Note copied 📋");
    })
    .catch(function () {
      showToast("Note not copied");
    });
}

// ===== 7. Form =====
function resetForm() {
  titleInput.value = "";
  contentInput.value = "";
  categorySelect.value = "Personal";
  editId = null;
  addBtn.textContent = "Add Note";
  cancelBtn.hidden = true;
}

function saveNote() {
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  const category = categorySelect.value;

  if (title === "" && content === "") {
    showToast("Pehle kuch likho!");
    titleInput.focus();
    return;
  }

  if (editId === null) {
    notes.push({
      id: Date.now(),
      title: title,
      content: content,
      category: category,
      createdAt: Date.now(),
      updatedAt: null,
      oldDate: ""
    });
  } else {
    const note = findNote(editId);
    if (note) {
      note.title = title;
      note.content = content;
      note.category = category;
      note.updatedAt = Date.now();
    }
  }

  saveNotes();
  resetForm();
  displayNotes();
}

addBtn.addEventListener("click", saveNote);
cancelBtn.addEventListener("click", resetForm);

// Shortcuts: Ctrl+Enter = save, Esc = edit cancel
document.addEventListener("keydown", function (e) {
  const inForm = e.target === titleInput || e.target === contentInput;
  if (e.ctrlKey && e.key === "Enter" && inForm) {
    e.preventDefault();
    saveNote();
  }
  if (e.key === "Escape" && editId !== null) {
    resetForm();
  }
});

// ===== 8. Search, filter =====
searchInput.addEventListener("input", displayNotes);

categoryFilters.addEventListener("click", function (e) {
  const chip = e.target.closest(".chip");
  if (!chip) return;

  activeFilter = chip.dataset.filter;
  categoryFilters.querySelectorAll(".chip").forEach(function (c) {
    c.classList.toggle("active", c === chip);
  });
  displayNotes();
});

// ===== 9. Dark mode =====
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeBtn.textContent = "☀️ Light Mode";
}

themeBtn.addEventListener("click", function () {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    localStorage.setItem("theme", "dark");
    themeBtn.textContent = "☀️ Light Mode";
  } else {
    localStorage.setItem("theme", "light");
    themeBtn.textContent = "🌙 Dark Mode";
  }
});

// ===== 10. Start =====
saveNotes();
displayNotes();
