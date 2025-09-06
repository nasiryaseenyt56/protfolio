// Task Management App
class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentTaskId = null;
        this.draggedTask = null;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.renderTasks();
        this.updateStats();
        this.initializeTheme();
    }
    
    setupEventListeners() {
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // Add task button
        document.getElementById('addTaskBtn').addEventListener('click', () => this.openTaskModal());
        
        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('closeDetailModal').addEventListener('click', () => this.closeDetailModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Task detail actions
        document.getElementById('editTaskBtn').addEventListener('click', () => this.editCurrentTask());
        document.getElementById('deleteTaskBtn').addEventListener('click', () => this.deleteCurrentTask());
        
        // Modal overlay
        document.getElementById('modalOverlay').addEventListener('click', () => {
            this.closeModal();
            this.closeDetailModal();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
        
        // Drag and drop setup
        this.setupDragAndDrop();
    }
    
    setupDragAndDrop() {
        const columns = document.querySelectorAll('.tasks-container');
        
        columns.forEach(column => {
            column.addEventListener('dragover', (e) => this.handleDragOver(e));
            column.addEventListener('drop', (e) => this.handleDrop(e));
            column.addEventListener('dragenter', (e) => this.handleDragEnter(e));
            column.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        });
    }
    
    handleDragOver(e) {
        e.preventDefault();
    }
    
    handleDragEnter(e) {
        e.preventDefault();
        e.currentTarget.classList.add('drag-over');
    }
    
    handleDragLeave(e) {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            e.currentTarget.classList.remove('drag-over');
        }
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        
        if (this.draggedTask) {
            const newStatus = e.currentTarget.closest('.column').dataset.status;
            this.updateTaskStatus(this.draggedTask.id, newStatus);
            this.draggedTask = null;
        }
    }
    
    openTaskModal(task = null) {
        this.currentTaskId = task ? task.id : null;
        const modal = document.getElementById('taskModal');
        const overlay = document.getElementById('modalOverlay');
        const form = document.getElementById('taskForm');
        
        // Reset form
        form.reset();
        
        if (task) {
            document.getElementById('modalTitle').textContent = 'Edit Task';
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description || '';
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskDueDate').value = task.dueDate || '';
            document.getElementById('saveBtn').textContent = 'Update Task';
        } else {
            document.getElementById('modalTitle').textContent = 'Add New Task';
            document.getElementById('saveBtn').textContent = 'Save Task';
        }
        
        modal.classList.add('active');
        overlay.classList.add('active');
        document.getElementById('taskTitle').focus();
    }
    
    closeModal() {
        const modal = document.getElementById('taskModal');
        const overlay = document.getElementById('modalOverlay');
        
        modal.classList.remove('active');
        overlay.classList.remove('active');
        this.currentTaskId = null;
    }
    
    openTaskDetail(task) {
        this.currentTaskId = task.id;
        const modal = document.getElementById('taskDetailModal');
        const overlay = document.getElementById('modalOverlay');
        
        document.getElementById('detailTitle').textContent = task.title;
        document.getElementById('detailDescription').textContent = task.description || 'No description provided';
        document.getElementById('detailPriority').textContent = task.priority;
        document.getElementById('detailPriority').className = `priority-badge priority-${task.priority}`;
        document.getElementById('detailStatus').textContent = this.getStatusLabel(task.status);
        document.getElementById('detailStatus').className = `status-badge status-${task.status}`;
        document.getElementById('detailCreated').textContent = new Date(task.createdAt).toLocaleDateString();
        document.getElementById('detailDueDate').textContent = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date';
        
        modal.classList.add('active');
        overlay.classList.add('active');
    }
    
    closeDetailModal() {
        const modal = document.getElementById('taskDetailModal');
        const overlay = document.getElementById('modalOverlay');
        
        modal.classList.remove('active');
        overlay.classList.remove('active');
        this.currentTaskId = null;
    }
    
    handleFormSubmit(e) {
        e.preventDefault();
        
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const priority = document.getElementById('taskPriority').value;
        const dueDate = document.getElementById('taskDueDate').value;
        
        if (!title) return;
        
        if (this.currentTaskId) {
            this.updateTask(this.currentTaskId, { title, description, priority, dueDate });
            this.showToast('Task updated successfully!');
        } else {
            this.addTask({ title, description, priority, dueDate });
            this.showToast('Task added successfully!');
        }
        
        this.closeModal();
    }
    
    addTask(taskData) {
        const task = {
            id: Date.now().toString(),
            title: taskData.title,
            description: taskData.description,
            priority: taskData.priority,
            status: 'todo',
            dueDate: taskData.dueDate,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
    }
    
    updateTask(id, updates) {
        const taskIndex = this.tasks.findIndex(task => task.id === id);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = {
                ...this.tasks[taskIndex],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }
    
    updateTaskStatus(id, newStatus) {
        this.updateTask(id, { status: newStatus });
        this.showToast(`Task moved to ${this.getStatusLabel(newStatus)}!`);
    }
    
    deleteTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.showToast('Task deleted successfully!');
    }
    
    editCurrentTask() {
        const task = this.tasks.find(t => t.id === this.currentTaskId);
        if (task) {
            this.closeDetailModal();
            this.openTaskModal(task);
        }
    }
    
    deleteCurrentTask() {
        if (this.currentTaskId && confirm('Are you sure you want to delete this task?')) {
            this.deleteTask(this.currentTaskId);
            this.closeDetailModal();
        }
    }
    
    renderTasks() {
        const todoContainer = document.getElementById('todoTasks');
        const progressContainer = document.getElementById('progressTasks');
        const doneContainer = document.getElementById('doneTasks');
        
        // Clear containers
        [todoContainer, progressContainer, doneContainer].forEach(container => {
            container.innerHTML = '<div class="drop-zone">Drop tasks here</div>';
        });
        
        // Group tasks by status
        const tasksByStatus = {
            todo: this.tasks.filter(task => task.status === 'todo'),
            progress: this.tasks.filter(task => task.status === 'progress'),
            done: this.tasks.filter(task => task.status === 'done')
        };
        
        // Render tasks in each column
        Object.entries(tasksByStatus).forEach(([status, tasks]) => {
            const container = document.getElementById(`${status}Tasks`);
            
            tasks.forEach(task => {
                const taskElement = this.createTaskElement(task);
                container.appendChild(taskElement);
            });
            
            // Update column count
            const column = container.closest('.column');
            const countElement = column.querySelector('.task-count');
            countElement.textContent = tasks.length;
        });
    }
    
    createTaskElement(task) {
        const taskElement = document.createElement('div');
        taskElement.className = 'task-card';
        taskElement.draggable = true;
        taskElement.dataset.taskId = task.id;
        
        const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
        
        taskElement.innerHTML = `
            <div class="task-header">
                <div class="task-title">${task.title}</div>
                <button class="task-menu" onclick="taskManager.openTaskDetail(taskManager.getTask('${task.id}'))">
                    <i class="fas fa-ellipsis-h"></i>
                </button>
            </div>
            ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
            <div class="task-footer">
                <span class="priority-badge priority-${task.priority}">${task.priority}</span>
                ${task.dueDate ? `<div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                    <i class="fas fa-calendar"></i>
                    ${new Date(task.dueDate).toLocaleDateString()}
                </div>` : ''}
            </div>
        `;
        
        // Add drag event listeners
        taskElement.addEventListener('dragstart', (e) => {
            this.draggedTask = task;
            taskElement.classList.add('dragging');
        });
        
        taskElement.addEventListener('dragend', () => {
            taskElement.classList.remove('dragging');
        });
        
        return taskElement;
    }
    
    getTask(id) {
        return this.tasks.find(task => task.id === id);
    }
    
    getStatusLabel(status) {
        const labels = {
            todo: 'To Do',
            progress: 'In Progress',
            done: 'Done'
        };
        return labels[status] || status;
    }
    
    updateStats() {
        const stats = {
            todo: this.tasks.filter(task => task.status === 'todo').length,
            progress: this.tasks.filter(task => task.status === 'progress').length,
            done: this.tasks.filter(task => task.status === 'done').length
        };
        
        document.getElementById('todoCount').textContent = stats.todo;
        document.getElementById('progressCount').textContent = stats.progress;
        document.getElementById('doneCount').textContent = stats.done;
    }
    
    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }
    
    showToast(message) {
        const toast = document.getElementById('toast');
        const messageElement = document.getElementById('toastMessage');
        
        messageElement.textContent = message;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
    
    toggleTheme() {
        const currentTheme = document.body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const icon = document.querySelector('#themeToggle i');
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        
        this.showToast(`Switched to ${newTheme} mode`);
    }
    
    initializeTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.body.setAttribute('data-theme', savedTheme);
        
        const icon = document.querySelector('#themeToggle i');
        icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
    
    handleKeyboard(e) {
        // Escape key to close modals
        if (e.key === 'Escape') {
            this.closeModal();
            this.closeDetailModal();
        }
        
        // Ctrl/Cmd + N to add new task
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            this.openTaskModal();
        }
    }
}

// Initialize the app
const taskManager = new TaskManager();

// Add some sample tasks on first load
if (taskManager.tasks.length === 0) {
    const sampleTasks = [
        {
            title: 'Design new landing page',
            description: 'Create a modern and responsive landing page for the new product launch',
            priority: 'high',
            status: 'todo',
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        {
            title: 'Review code changes',
            description: 'Review and approve the latest pull requests from the development team',
            priority: 'medium',
            status: 'progress',
            dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        },
        {
            title: 'Update documentation',
            description: 'Update the API documentation with the latest changes',
            priority: 'low',
            status: 'done',
            dueDate: null
        }
    ];
    
    sampleTasks.forEach(taskData => {
        taskManager.addTask(taskData);
    });
}