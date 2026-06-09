// State Management
let state = {
    currentDate: new Date(),
    selectedDate: new Date(),
    tasks: [],
    currentFilter: 'todos',
    currentSort: 'fecha',
    editingTaskId: null
};

// Localization
const months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const weekDays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadTasksFromStorage();
    initializeEventListeners();
    renderCalendar();
    renderTasks();
    setTodayDate();
    updateStats();
});

// Event Listeners
function initializeEventListeners() {
    // Calendar Navigation
    document.getElementById('prevMonth').addEventListener('click', () => {
        state.currentDate.setMonth(state.currentDate.getMonth() - 1);
        renderCalendar();
    });

    document.getElementById('nextMonth').addEventListener('click', () => {
        state.currentDate.setMonth(state.currentDate.getMonth() + 1);
        renderCalendar();
    });

    document.getElementById('todayBtn').addEventListener('click', () => {
        state.currentDate = new Date();
        state.selectedDate = new Date();
        renderCalendar();
        renderTasks();
    });

    // Task Form
    document.getElementById('taskForm').addEventListener('submit', handleAddTask);

    // Edit Form
    document.getElementById('editForm').addEventListener('submit', handleEditTask);

    // Modal Close
    document.querySelector('.close').addEventListener('click', closeModal);
    document.getElementById('closeModal').addEventListener('click', closeModal);

    // Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.currentFilter = e.target.dataset.filter;
            renderTasks();
        });
    });

    // Sort
    document.getElementById('sortBy').addEventListener('change', (e) => {
        state.currentSort = e.target.value;
        renderTasks();
    });
}

// Calendar Rendering
function renderCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    // Update header
    document.getElementById('monthYear').textContent = `${months[month]} ${year}`;

    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const calendarDays = document.getElementById('calendarDays');
    calendarDays.innerHTML = '';

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = document.createElement('div');
        day.className = 'day other-month';
        day.textContent = daysInPrevMonth - i;
        calendarDays.appendChild(day);
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const dayElement = document.createElement('div');
        const dayDate = new Date(year, month, day);
        
        dayElement.className = 'day';
        dayElement.textContent = day;
        
        // Check if today
        const today = new Date();
        if (dayDate.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }
        
        // Check if selected
        if (dayDate.toDateString() === state.selectedDate.toDateString()) {
            dayElement.classList.add('selected');
        }
        
        // Check if has tasks
        if (hasTasksOnDate(dayDate)) {
            dayElement.classList.add('has-tasks');
        }
        
        dayElement.addEventListener('click', () => {
            state.selectedDate = dayDate;
            renderCalendar();
            renderTasks();
        });
        
        calendarDays.appendChild(dayElement);
    }

    // Next month days
    const totalCells = calendarDays.children.length;
    const remainingCells = 42 - totalCells;
    for (let day = 1; day <= remainingCells; day++) {
        const dayElement = document.createElement('div');
        dayElement.className = 'day other-month';
        dayElement.textContent = day;
        calendarDays.appendChild(dayElement);
    }
}

// Task Management
function handleAddTask(e) {
    e.preventDefault();

    const task = {
        id: Date.now(),
        title: document.getElementById('taskTitle').value,
        description: document.getElementById('taskDescription').value,
        date: document.getElementById('taskDate').value,
        category: document.getElementById('taskCategory').value,
        priority: document.getElementById('taskPriority').value,
        completed: false,
        createdAt: new Date().toISOString()
    };

    state.tasks.push(task);
    saveTasksToStorage();
    document.getElementById('taskForm').reset();
    renderTasks();
    updateStats();
    showNotification('Tarea agregada exitosamente');
}

function handleEditTask(e) {
    e.preventDefault();

    const taskId = parseInt(document.getElementById('editTaskId').value);
    const task = state.tasks.find(t => t.id === taskId);

    if (task) {
        task.title = document.getElementById('editTaskTitle').value;
        task.description = document.getElementById('editTaskDescription').value;
        task.date = document.getElementById('editTaskDate').value;
        task.category = document.getElementById('editTaskCategory').value;
        task.priority = document.getElementById('editTaskPriority').value;

        saveTasksToStorage();
        renderTasks();
        updateStats();
        closeModal();
        showNotification('Tarea actualizada exitosamente');
    }
}

function deleteTask(taskId) {
    if (confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
        state.tasks = state.tasks.filter(t => t.id !== taskId);
        saveTasksToStorage();
        renderTasks();
        updateStats();
        showNotification('Tarea eliminada');
    }
}

function toggleTaskCompletion(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveTasksToStorage();
        renderTasks();
        updateStats();
    }
}

function openEditModal(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
        document.getElementById('editTaskId').value = task.id;
        document.getElementById('editTaskTitle').value = task.title;
        document.getElementById('editTaskDescription').value = task.description;
        document.getElementById('editTaskDate').value = task.date;
        document.getElementById('editTaskCategory').value = task.category;
        document.getElementById('editTaskPriority').value = task.priority;

        document.getElementById('editModal').classList.add('show');
    }
}

function closeModal() {
    document.getElementById('editModal').classList.remove('show');
    document.getElementById('editForm').reset();
}

// Rendering Tasks
function renderTasks() {
    const tasksList = document.getElementById('tasksList');
    tasksList.innerHTML = '';

    // Get tasks for selected date
    let tasksForDate = state.tasks.filter(task => task.date === formatDate(state.selectedDate));

    // Apply filters
    tasksForDate = applyFilters(tasksForDate);

    // Apply sorting
    tasksForDate = applySorting(tasksForDate);

    // Update selected date info
    updateSelectedDateInfo();

    if (tasksForDate.length === 0) {
        tasksList.innerHTML = '<p class="no-tasks">No hay tareas para esta fecha</p>';
        return;
    }

    tasksForDate.forEach(task => {
        const taskElement = createTaskElement(task);
        tasksList.appendChild(taskElement);
    });
}

function createTaskElement(task) {
    const taskItem = document.createElement('div');
    taskItem.className = `task-item priority-${task.priority}`;
    if (task.completed) {
        taskItem.classList.add('completed');
    }

    const categoryIcons = {
        trabajo: 'briefcase',
        personal: 'user',
        estudio: 'book',
        salud: 'heart',
        otro: 'tag'
    };

    const priorityLabels = {
        alta: 'Alta',
        media: 'Media',
        baja: 'Baja'
    };

    const categoryLabels = {
        trabajo: 'Trabajo',
        personal: 'Personal',
        estudio: 'Estudio',
        salud: 'Salud',
        otro: 'Otro'
    };

    taskItem.innerHTML = `
        <input 
            type="checkbox" 
            class="task-checkbox" 
            ${task.completed ? 'checked' : ''}
            onchange="toggleTaskCompletion(${task.id})"
        >
        <div class="task-content">
            <div class="task-header">
                <span class="task-title">${escapeHtml(task.title)}</span>
            </div>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="task-tag category">
                    <i class="fas fa-${categoryIcons[task.category]}"></i>
                    ${categoryLabels[task.category]}
                </span>
                <span class="task-tag priority-${task.priority}">
                    <i class="fas fa-exclamation-circle"></i>
                    ${priorityLabels[task.priority]}
                </span>
            </div>
        </div>
        <div class="task-actions">
            <button class="task-btn edit" onclick="openEditModal(${task.id})">
                <i class="fas fa-edit"></i>
            </button>
            <button class="task-btn delete" onclick="deleteTask(${task.id})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;

    return taskItem;
}

// Filtering and Sorting
function applyFilters(tasks) {
    const filter = state.currentFilter;

    switch (filter) {
        case 'pendiente':
            return tasks.filter(t => !t.completed);
        case 'completada':
            return tasks.filter(t => t.completed);
        case 'alta':
            return tasks.filter(t => t.priority === 'alta' && !t.completed);
        default:
            return tasks;
    }
}

function applySorting(tasks) {
    const sortBy = state.currentSort;
    const tasksCopy = [...tasks];

    switch (sortBy) {
        case 'prioridad':
            const priorityOrder = { alta: 1, media: 2, baja: 3 };
            return tasksCopy.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        case 'categoria':
            return tasksCopy.sort((a, b) => a.category.localeCompare(b.category));
        default: // fecha
            return tasksCopy;
    }
}

// Helper Functions
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function hasTasksOnDate(date) {
    return state.tasks.some(task => task.date === formatDate(date));
}

function updateStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const pending = total - completed;

    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('pendingTasks').textContent = pending;
}

function updateSelectedDateInfo() {
    const dateInfo = document.getElementById('selectedDateInfo');
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = state.selectedDate.toLocaleDateString('es-ES', options);
    
    const tasksCount = state.tasks.filter(t => t.date === formatDate(state.selectedDate)).length;
    
    dateInfo.innerHTML = `
        <i class="fas fa-calendar-day"></i> ${formattedDate} 
        <span style="margin-left: 10px; opacity: 0.9;">(${tasksCount} tarea${tasksCount !== 1 ? 's' : ''})</span>
    `;
}

function setTodayDate() {
    const today = new Date();
    document.getElementById('taskDate').valueAsDate = today;
    document.getElementById('editTaskDate').valueAsDate = today;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #48bb78, #38a169);
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 2000;
        animation: slideUp 0.3s ease-out;
        font-weight: 500;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideDown 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Storage Functions
function saveTasksToStorage() {
    localStorage.setItem('calendarTasks', JSON.stringify(state.tasks));
}

function loadTasksFromStorage() {
    const stored = localStorage.getItem('calendarTasks');
    if (stored) {
        state.tasks = JSON.parse(stored);
    }
}

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    const modal = document.getElementById('editModal');
    if (e.target === modal) {
        closeModal();
    }
});

// Prevent form submission on Enter in modal
document.getElementById('editModal').addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
    }
});
