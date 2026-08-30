document.addEventListener('DOMContentLoaded', () => {
  const taskInput = document.getElementById('taskInput');
  const descInput = document.getElementById('descInput');
  const priorityInput = document.getElementById('priorityInput');
  const filterPriority = document.getElementById('filterPriority');
  const addBtn = document.getElementById('addBtn');
  const cardContainer = document.getElementById('cardContainer');
  const taskCount = document.getElementById('taskCount');

  const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 };

  loadAndRender();

  addBtn.addEventListener('click', addTask);
  filterPriority.addEventListener('change', loadAndRender);

  function addTask() {
    const title = taskInput.value.trim();
    const desc = descInput.value.trim();
    const priority = priorityInput.value;

    if (!title) return;

    chrome.storage.sync.get(['tasks'], (result) => {
      const tasks = result.tasks || [];
      const newTask = {
        id: Date.now(),
        title,
        desc,
        priority
      };

      const updatedTasks = [newTask, ...tasks];

      chrome.storage.sync.set({ tasks: updatedTasks }, () => {
        taskInput.value = '';
        descInput.value = '';
        priorityInput.value = 'medium';
        loadAndRender();
      });
    });
  }

  function loadAndRender() {
    chrome.storage.sync.get(['tasks'], (result) => {
      let tasks = result.tasks || [];
      const currentFilter = filterPriority.value;

      // Filter tasks if specific priority is selected
      if (currentFilter !== 'all') {
        tasks = tasks.filter(t => (t.priority || 'medium') === currentFilter);
      }

      // Sort tasks by Priority (High -> Medium -> Low), then by newest ID
      tasks.sort((a, b) => {
        const pA = PRIORITY_ORDER[a.priority] || 2;
        const pB = PRIORITY_ORDER[b.priority] || 2;
        if (pA !== pB) return pB - pA;
        return b.id - a.id;
      });

      renderCards(tasks);
    });
  }

  function renderCards(tasks) {
    cardContainer.innerHTML = '';
    taskCount.textContent = `${tasks.length} task${tasks.length === 1 ? '' : 's'}`;

    if (tasks.length === 0) {
      cardContainer.innerHTML = `<div class="empty-state">No tasks to display</div>`;
      return;
    }

    tasks.forEach((task) => {
      const priority = task.priority || 'medium';
      const card = document.createElement('div');
      card.className = `card card-priority-${priority}`;

      card.innerHTML = `
        <div class="card-header">
          <span class="card-title">${escapeHtml(task.title)}</span>
          <button class="delete-btn" title="Delete task">&times;</button>
        </div>
        ${task.desc ? `<p class="card-desc">${escapeHtml(task.desc)}</p>` : ''}
        <div class="card-footer">
          <span class="badge badge-${priority}">${priority}</span>
        </div>
      `;

      card.querySelector('.delete-btn').addEventListener('click', () => {
        deleteTask(task.id);
      });

      cardContainer.appendChild(card);
    });
  }

  function deleteTask(id) {
    chrome.storage.sync.get(['tasks'], (result) => {
      const tasks = result.tasks || [];
      const updatedTasks = tasks.filter(t => t.id !== id);
      chrome.storage.sync.set({ tasks: updatedTasks }, () => {
        loadAndRender();
      });
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }
});