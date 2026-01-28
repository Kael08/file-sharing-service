const API_BASE = '/api';

let currentToken = localStorage.getItem('token');
let currentUser = localStorage.getItem('username');

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    if (currentToken && currentUser) {
        showMainSection();
    } else {
        showAuthSection();
    }

    setupEventListeners();
    if (currentToken) {
        loadStats();
    }
});

function setupEventListeners() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('uploadForm').addEventListener('submit', handleUpload);
    document.getElementById('fileInput').addEventListener('change', handleFileSelect);
    document.getElementById('copyBtn').addEventListener('click', copyLink);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('refreshStatsBtn').addEventListener('click', loadStats);
}

function showAuthSection() {
    document.getElementById('authSection').style.display = 'block';
    document.getElementById('mainSection').style.display = 'none';
}

function showMainSection() {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('mainSection').style.display = 'block';
    document.getElementById('currentUser').textContent = currentUser || 'Unknown';
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('authError');

    errorDiv.textContent = '';
    errorDiv.classList.remove('show');

    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
            currentToken = data.token;
            currentUser = data.username;
            localStorage.setItem('token', currentToken);
            localStorage.setItem('username', currentUser);
            showMainSection();
            loadStats();
        } else {
            errorDiv.textContent = data.error || 'Ошибка авторизации';
            errorDiv.classList.add('show');
        }
    } catch (error) {
        errorDiv.textContent = 'Ошибка подключения к серверу';
        errorDiv.classList.add('show');
        console.error('Login error:', error);
    }
}

function handleLogout() {
    currentToken = null;
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    showAuthSection();
    document.getElementById('uploadForm').reset();
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('uploadStatus').classList.remove('show');
    document.getElementById('uploadError').classList.remove('show');
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    const fileNameDiv = document.getElementById('fileName');
    if (file) {
        fileNameDiv.textContent = `Выбран файл: ${file.name} (${formatFileSize(file.size)})`;
    } else {
        fileNameDiv.textContent = '';
    }
}

async function handleUpload(e) {
    e.preventDefault();
    const fileInput = document.getElementById('fileInput');
    const file = fileInput.files[0];
    const statusDiv = document.getElementById('uploadStatus');
    const errorDiv = document.getElementById('uploadError');
    const uploadBtn = document.getElementById('uploadBtn');
    const resultSection = document.getElementById('resultSection');

    if (!file) {
        errorDiv.textContent = 'Пожалуйста, выберите файл';
        errorDiv.classList.add('show');
        return;
    }

    // Скрываем предыдущие результаты
    resultSection.style.display = 'none';
    errorDiv.classList.remove('show');
    statusDiv.classList.add('show');
    statusDiv.textContent = 'Загрузка файла...';
    uploadBtn.disabled = true;

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch(`${API_BASE}/files/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${currentToken}`,
            },
            body: formData,
        });

        const data = await response.json();

        if (response.ok) {
            statusDiv.textContent = 'Файл успешно загружен!';
            statusDiv.classList.add('show');

            // Показываем результат
            document.getElementById('resultFileName').textContent = data.fileName;
            document.getElementById('resultFileSize').textContent = formatFileSize(data.size);
            document.getElementById('downloadLink').value = data.downloadLink;
            document.getElementById('downloadBtn').href = data.downloadLink;
            resultSection.style.display = 'block';

            // Очищаем форму
            fileInput.value = '';
            document.getElementById('fileName').textContent = '';

            // Обновляем статистику
            loadStats();
        } else {
            errorDiv.textContent = data.error || 'Ошибка загрузки файла';
            errorDiv.classList.add('show');
            statusDiv.classList.remove('show');
        }
    } catch (error) {
        errorDiv.textContent = 'Ошибка подключения к серверу';
        errorDiv.classList.add('show');
        statusDiv.classList.remove('show');
        console.error('Upload error:', error);
    } finally {
        uploadBtn.disabled = false;
    }
}

function copyLink() {
    const linkInput = document.getElementById('downloadLink');
    linkInput.select();
    document.execCommand('copy');

    const copyBtn = document.getElementById('copyBtn');
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Скопировано!';
    copyBtn.style.background = '#28a745';

    setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.style.background = '';
    }, 2000);
}

async function loadStats() {
    const statsContent = document.getElementById('statsContent');
    statsContent.innerHTML = '<p>Загрузка статистики...</p>';

    try {
        const response = await fetch(`${API_BASE}/files/stats`);
        const stats = await response.json();

        let html = `
            <div class="stat-item">
                <strong>Всего файлов:</strong> ${stats.totalFiles}
            </div>
            <div class="stat-item">
                <strong>Общий размер:</strong> ${formatFileSize(stats.totalSize)}
            </div>
        `;

        if (Object.keys(stats.filesByType).length > 0) {
            html += '<div class="stat-item"><strong>Файлы по типам:</strong><ul class="stat-list">';
            for (const [type, count] of Object.entries(stats.filesByType)) {
                html += `<li>${type || 'без расширения'}: ${count}</li>`;
            }
            html += '</ul></div>';
        }

        if (stats.mostDownloaded && stats.mostDownloaded.length > 0) {
            html += '<div class="stat-item"><strong>Самые скачиваемые файлы:</strong><ul class="stat-list">';
            stats.mostDownloaded.forEach(file => {
                html += `<li>${file.fileName}: ${file.downloadCount} скачиваний</li>`;
            });
            html += '</ul></div>';
        }

        statsContent.innerHTML = html;
    } catch (error) {
        statsContent.innerHTML = '<p style="color: red;">Ошибка загрузки статистики</p>';
        console.error('Stats error:', error);
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
