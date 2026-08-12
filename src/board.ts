type Priority = "low" | "medium" | "high";
type ColumnKey = "todo" | "progress" | "done";
type IconKey = "clipboard" | "spinner" | "check";

interface Task {
  id: number;
  text: string;
  priority: Priority;
  due: string;
  description: string;
  createdAt: number;
}

interface Column {
  title: string;
  icon: IconKey;
  color: string;
  dot: string;
  tasks: Task[];
}

const columns: Record<ColumnKey, Column> = {
  todo:     { title: "To Do",       icon: "clipboard", color: "bg-indigo-50 text-indigo-500",   dot: "bg-indigo-400",  tasks: [] },
  progress: { title: "In Progress", icon: "spinner",   color: "bg-amber-50 text-amber-500",     dot: "bg-amber-400",   tasks: [] },
  done:     { title: "Completed",   icon: "check",     color: "bg-emerald-50 text-emerald-500", dot: "bg-emerald-400", tasks: [] },
};

const columnOrder: ColumnKey[] = ["todo", "progress", "done"];

const icons: Record<IconKey, string> = {
  clipboard: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="9" y="3" width="6" height="4" rx="1" stroke="currentColor" stroke-width="1.8"/></svg>`,
  spinner: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  check: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="currentColor" fill-opacity="0.15"/><path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

const calendarIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M3 9h18M8 2v4M16 2v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const clockIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const playIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
const checkIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const xIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const revertIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M3 12a9 9 0 1 1 3 6.7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 7v6h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const pencilIcon = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M12 20h9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const STORAGE_KEY = "kanban-board-state";

interface StoredState {
  columns: Record<ColumnKey, Task[]>;
  counter: number;
}

function saveState(): void {
  try {
    const data: StoredState = {
      columns: {
        todo: columns.todo.tasks,
        progress: columns.progress.tasks,
        done: columns.done.tasks,
      },
      counter: taskCounter,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to save board to localStorage:", err);
  }
}

function loadState(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw) as Partial<StoredState>;
    if (!data.columns) return;
    columnOrder.forEach((key) => {
      const tasks = data.columns && data.columns[key];
      if (Array.isArray(tasks)) columns[key].tasks = tasks;
    });
    taskCounter = typeof data.counter === "number" ? data.counter : 0;
  } catch (err) {
    console.error("Failed to load board from localStorage:", err);
  }
}

interface EditState {
  id: number;
  col: ColumnKey;
}

let editingTask: EditState | null = null;
let taskCounter = 0;

function nextId(): number {
  taskCounter += 1;
  return taskCounter;
}

function formatId(id: number): string {
  return "#" + String(id).padStart(3, "0");
}

function relativeTime(ts: number): string {
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + "m ago";
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + "h ago";
  const days = Math.floor(hrs / 24);
  return days + "d ago";
}

function formatDue(due: string): string {
  return new Date(due + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const badgeStyles: Record<Priority, string> = {
  low: "bg-emerald-50 text-emerald-600",
  medium: "bg-amber-50 text-amber-600",
  high: "bg-rose-50 text-rose-600",
};

// Returns the action buttons appropriate for the column a task currently sits in.
function actionButtonsHtml(key: ColumnKey): string {
  if (key === "todo") {
    return `
      <button class="start-btn flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition">${playIcon}Start</button>
      <button class="complete-btn flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition">${checkIcon}Complete</button>`;
  }
  if (key === "progress") {
    return `
      <button class="todo-btn flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition">${revertIcon}To Do</button>
      <button class="complete-btn flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition">${checkIcon}Complete</button>`;
  }
  return `
    <button class="todo-btn flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition">${revertIcon}To Do</button>
    <button class="start-btn flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition">${playIcon}Start</button>`;
}

function render(): void {
  saveState();
  const board = document.getElementById("board") as HTMLElement | null;
  if (!board) return;
  board.innerHTML = "";


  const allTasks: Task[] = columnOrder.flatMap((k) => columns[k].tasks);
  allTasks.sort((a, b) => a.createdAt - b.createdAt);
  const displayNumber = new Map<number, number>();
  allTasks.forEach((t, i) => displayNumber.set(t.id, i + 1));

  columnOrder.forEach((key) => {
    const col = columns[key];
    const wrapper = document.createElement("div");
    wrapper.className = "bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col min-h-[420px]";

    const header = document.createElement("div");
    header.className = "flex items-center justify-between mb-4";
    header.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl ${col.color} flex items-center justify-center">${icons[col.icon]}</div>
        <div>
          <div class="font-semibold text-slate-800">${col.title}</div>
          <div class="text-xs text-slate-400">${col.tasks.length} task${col.tasks.length === 1 ? "" : "s"}</div>
        </div>
      </div>
      <button class="col-add-btn w-7 h-7 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition flex items-center justify-center text-lg leading-none">+</button>`;
    const addBtnEl = header.querySelector(".col-add-btn") as HTMLButtonElement | null;
    if (addBtnEl) addBtnEl.onclick = () => openCreateModal(key);
    wrapper.appendChild(header);

    const list = document.createElement("div");
    list.className = "flex-1 flex flex-col gap-3";

    if (col.tasks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "flex-1 flex flex-col items-center justify-center text-center py-10 cursor-pointer group/empty";
      empty.innerHTML = `
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" class="text-slate-200 group-hover/empty:text-violet-300 transition mb-3">
            <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" stroke="currentColor" stroke-width="1.5"/>
          </svg>
          <p class="text-slate-400 font-medium text-sm">No tasks yet</p>
          <p class="text-slate-300 text-xs mt-1">Click + to add one</p>`;
      empty.onclick = () => openCreateModal(key);
      list.appendChild(empty);
    } else {
      col.tasks.forEach((task) => {
        const card = document.createElement("div");
        card.className = "card-pop group bg-white hover:shadow-md border border-slate-100 rounded-xl px-4 py-3.5 text-sm text-slate-700 transition";

        const badgeClass = badgeStyles[task.priority] || badgeStyles.medium;
        const pLabel = (task.priority || "medium").toUpperCase() + " PRIORITY";
        const dueHtml = task.due
          ? `<span class="flex items-center gap-1 text-slate-400">${calendarIcon}${formatDue(task.due)}</span>`
          : "";
        const doneBadge = key === "done"
          ? `<span class="flex items-center gap-1 font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600">${checkIcon}DONE</span>`
          : "";
        const titleClass = key === "done" ? "font-semibold text-slate-400 line-through" : "font-semibold text-slate-800";

        card.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="flex items-center gap-1.5 text-xs text-slate-400">
              <span class="w-1.5 h-1.5 rounded-full ${col.dot}"></span>
              ${formatId(displayNumber.get(task.id) || 0)}
            </span>
            <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
              <button class="edit-btn text-slate-300 hover:text-violet-500 transition p-0.5">${pencilIcon}</button>
              <button class="del-btn text-slate-300 hover:text-rose-500 transition p-0.5">${xIcon}</button>
            </div>
          </div>
          <div class="${titleClass} mt-2">${task.text}</div>
          ${task.description ? `<p class="text-slate-500 text-sm mt-1 line-clamp-2">${task.description}</p>` : ""}
          <div class="flex items-center flex-wrap gap-2 mt-3 text-xs">
            <span class="font-semibold px-2.5 py-1 rounded-full ${badgeClass}">${pLabel}</span>
            ${doneBadge}
            ${dueHtml}
            <span class="flex items-center gap-1 text-slate-400">${clockIcon}${relativeTime(task.createdAt)}</span>
          </div>
          <div class="flex items-center gap-2 mt-3 pt-3 border-t border-slate-50">
            ${actionButtonsHtml(key)}
          </div>`;

        const delBtn = card.querySelector(".del-btn") as HTMLButtonElement | null;
        if (delBtn) {
          delBtn.onclick = (e) => {
            e.stopPropagation();
            col.tasks = col.tasks.filter((t) => t.id !== task.id);
            render();
          };
        }
        const editBtn = card.querySelector(".edit-btn") as HTMLButtonElement | null;
        if (editBtn) {
          editBtn.onclick = (e) => {
            e.stopPropagation();
            openEditModal(task, key);
          };
        }
        const startBtn = card.querySelector(".start-btn") as HTMLButtonElement | null;
        if (startBtn) {
          startBtn.onclick = (e) => {
            e.stopPropagation();
            moveTask(task.id, key, "progress");
          };
        }
        const completeBtn = card.querySelector(".complete-btn") as HTMLButtonElement | null;
        if (completeBtn) {
          completeBtn.onclick = (e) => {
            e.stopPropagation();
            moveTask(task.id, key, "done");
          };
        }
        const todoBtn = card.querySelector(".todo-btn") as HTMLButtonElement | null;
        if (todoBtn) {
          todoBtn.onclick = (e) => {
            e.stopPropagation();
            moveTask(task.id, key, "todo");
          };
        }
        list.appendChild(card);
      });
    }
    wrapper.appendChild(list);
    board.appendChild(wrapper);
  });
}

function moveTask(id: number, fromKey: ColumnKey, toKey: ColumnKey): void {
  if (fromKey === toKey) return;
  const sourceCol = columns[fromKey];
  const idx = sourceCol.tasks.findIndex((t) => t.id === id);
  if (idx !== -1) {
    const [task] = sourceCol.tasks.splice(idx, 1);
    columns[toKey].tasks.push(task);
    render();
  }
}

// Modal logic
const overlay = document.getElementById("modalOverlay") as HTMLElement;
const modalTitle = document.getElementById("modalTitle") as HTMLElement;
const input = document.getElementById("taskInput") as HTMLInputElement;
const titleError = document.getElementById("titleError") as HTMLElement;
const prioritySelect = document.getElementById("prioritySelect") as HTMLSelectElement;
const dueDate = document.getElementById("dueDate") as HTMLInputElement;
const descInput = document.getElementById("descInput") as HTMLTextAreaElement;
const descCount = document.getElementById("descCount") as HTMLElement;
const confirmBtn = document.getElementById("confirmBtn") as HTMLButtonElement;
const toast = document.getElementById("toast") as HTMLElement;
const toastMessage = document.getElementById("toastMessage") as HTMLElement;

let toastTimer: number | undefined;

function showToast(message: string): void {
  toastMessage.textContent = message;
  toast.classList.remove("hidden");
  toast.classList.add("flex");
  toast.classList.remove("toast-pop");
  void toast.offsetWidth; // restart animation on rapid successive toasts
  toast.classList.add("toast-pop");
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.add("hidden");
    toast.classList.remove("flex");
  }, 2500);
}

let targetColumn: ColumnKey = "todo";

function resetModalFields(): void {
  input.value = "";
  prioritySelect.value = "medium";
  dueDate.value = "";
  descInput.value = "";
  descCount.textContent = "0";
  clearError();
}

function openCreateModal(colKey?: ColumnKey): void {
  editingTask = null;
  targetColumn = colKey || "todo";
  modalTitle.textContent = "Create New Task";
  confirmBtn.innerHTML = `<span class="text-base leading-none">+</span> Add Task`;
  resetModalFields();
  overlay.classList.remove("hidden");
  overlay.classList.add("flex");
  setTimeout(() => input.focus(), 0);
}

function openEditModal(task: Task, colKey: ColumnKey): void {
  editingTask = { id: task.id, col: colKey };
  targetColumn = colKey;
  modalTitle.textContent = "Edit Task";
  confirmBtn.innerHTML = `${pencilIcon} Save Changes`;
  input.value = task.text;
  prioritySelect.value = task.priority;
  dueDate.value = task.due;
  descInput.value = task.description;
  descCount.textContent = String(task.description.length);
  clearError();
  overlay.classList.remove("hidden");
  overlay.classList.add("flex");
  setTimeout(() => input.focus(), 0);
}

function closeModal(): void {
  overlay.classList.add("hidden");
  overlay.classList.remove("flex");
  editingTask = null;
}

const MIN_TITLE_LENGTH = 3;

function showError(message: string): void {
  input.classList.remove("border-slate-200", "focus:ring-violet-400");
  input.classList.add("border-rose-400", "focus:ring-rose-300");
  titleError.textContent = message;
  titleError.classList.remove("hidden");
}

function clearError(): void {
  input.classList.add("border-slate-200", "focus:ring-violet-400");
  input.classList.remove("border-rose-400", "focus:ring-rose-300");
  titleError.classList.add("hidden");
}

(document.getElementById("addBtn") as HTMLButtonElement).onclick = () => openCreateModal("todo");
(document.getElementById("cancelBtn") as HTMLButtonElement).onclick = closeModal;
(document.getElementById("closeBtn") as HTMLButtonElement).onclick = closeModal;

overlay.onclick = (e: MouseEvent) => {
  if (e.target === overlay) closeModal();
};

document.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Escape" && !overlay.classList.contains("hidden")) closeModal();
});

input.addEventListener("input", () => {
  if (input.value.trim().length >= MIN_TITLE_LENGTH) clearError();
});

descInput.addEventListener("input", () => {
  descCount.textContent = String(descInput.value.length);
});

function saveTask(): void {
  const text = input.value.trim();
  if (!text) {
    showError("Task title is required");
    return;
  }
  if (text.length < MIN_TITLE_LENGTH) {
    showError(`Task title must be at least ${MIN_TITLE_LENGTH} characters`);
    return;
  }

  const isEditing = !!editingTask;

  if (editingTask) {
    const col = columns[editingTask.col];
    const task = col.tasks.find((t) => t.id === editingTask!.id);
    if (task) {
      task.text = text;
      task.priority = prioritySelect.value as Priority;
      task.due = dueDate.value;
      task.description = descInput.value.trim();
    }
  } else {
    columns[targetColumn].tasks.push({
      id: nextId(),
      text,
      priority: prioritySelect.value as Priority,
      due: dueDate.value,
      description: descInput.value.trim(),
      createdAt: Date.now(),
    });
  }

  closeModal();
  render();
  showToast(isEditing ? "Task updated successfully" : "Task added successfully");
}

confirmBtn.onclick = saveTask;
input.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Enter") saveTask();
});

loadState();
render();