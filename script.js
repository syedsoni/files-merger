/* ============================================
   ColorFi Merge - File Merger JavaScript
   User-Selected Output Format
   ============================================ */

// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const fileCount = document.getElementById('fileCount');
const emptyState = document.getElementById('emptyState');
const mergeBtn = document.getElementById('mergeBtn');
const resetBtn = document.getElementById('resetBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const toastContainer = document.getElementById('toastContainer');
const particlesContainer = document.getElementById('particles');

// State
let sessionId = generateSessionId();
let uploadedFiles = [];

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    initEventListeners();
    loadSessionFiles();
});

function generateSessionId() {
    return 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

// Create floating particles
function initParticles() {
    for (let i = 0; i < 20; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.animationDelay = `${Math.random() * 15}s`;
        particle.style.animationDuration = `${15 + Math.random() * 10}s`;
        
        // Random colors from palette
        const colors = ['#FF6B6B', '#4ECDC4', '#A8E6CF', '#FFD93D', '#FF8C42', '#6C5CE7', '#00CEC9'];
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        
        particlesContainer.appendChild(particle);
    }
}

// ============================================
// Event Listeners
// ============================================

function initEventListeners() {
    // Drop zone events
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('drop', handleDrop);
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Action buttons
    mergeBtn.addEventListener('click', mergeFiles);
    resetBtn.addEventListener('click', resetAll);
    clearAllBtn.addEventListener('click', clearAll);
}

// ============================================
// Drag and Drop Handlers
// ============================================

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('drag-over');
    
    const files = Array.from(e.dataTransfer.files);
    uploadFiles(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    uploadFiles(files);
    // Reset input to allow selecting same files again
    fileInput.value = '';
}

// ============================================
// API Functions
// ============================================

async function loadSessionFiles() {
    try {
        const response = await fetch(`/api/files/${sessionId}`);
        const data = await response.json();
        
        if (data.success) {
            uploadedFiles = data.files;
            renderFileList();
            updateMergeButton();
        }
    } catch (error) {
        console.error('Error loading session files:', error);
    }
}

async function uploadFiles(files) {
    if (files.length === 0) return;
    
    // Show loading
    loadingOverlay.classList.add('active');
    loadingText.textContent = 'Uploading files...';
    
    try {
        const formData = new FormData();
        formData.append('session_id', sessionId);
        
        files.forEach(file => {
            formData.append('files', file);
        });
        
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Append new files to existing list
            if (data.files && data.files.length > 0) {
                uploadedFiles = [...uploadedFiles, ...data.files];
            }
            renderFileList();
            updateMergeButton();
            showToast(`${files.length} file(s) uploaded successfully!`, 'success');
        } else {
            showToast(data.error || 'Upload failed', 'error');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showToast('Error uploading files: ' + error.message, 'error');
    } finally {
        loadingOverlay.classList.remove('active');
    }
}

async function removeFile(fileId) {
    try {
        const response = await fetch(`/api/files/${sessionId}/${fileId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            const index = uploadedFiles.findIndex(f => f.id === fileId);
            if (index !== -1) {
                uploadedFiles.splice(index, 1);
            }
            renderFileList();
            updateMergeButton();
            showToast('File removed', 'success');
        }
    } catch (error) {
        console.error('Remove error:', error);
        showToast('Error removing file', 'error');
    }
}

async function clearAll() {
    try {
        const response = await fetch(`/api/files/${sessionId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            uploadedFiles = [];
            renderFileList();
            updateMergeButton();
            showToast('All files cleared', 'success');
        }
    } catch (error) {
        console.error('Clear error:', error);
        showToast('Error clearing files', 'error');
    }
}

async function resetAll() {
    await clearAll();
    showToast('Reset complete', 'success');
}

// ============================================
// Render Functions
// ============================================

function renderFileList() {
    // Update file count
    fileCount.textContent = uploadedFiles.length;
    
    // Show/hide empty state
    if (uploadedFiles.length === 0) {
        emptyState.style.display = 'flex';
        fileList.innerHTML = '';
        fileList.appendChild(emptyState);
    } else {
        emptyState.style.display = 'none';
        
        // Clear and rebuild file list
        fileList.innerHTML = '';
        
        uploadedFiles.forEach((file, index) => {
            const fileCard = createFileCard(file, index);
            fileList.appendChild(fileCard);
        });
    }
}

function createFileCard(file, index) {
    const card = document.createElement('div');
    card.className = 'file-card';
    card.dataset.index = index;
    
    const fileType = getFileType(file.name);
    const icon = getFileIcon(fileType);
    const size = formatFileSize(file.size);
    
    card.innerHTML = `
        <div class="file-icon ${fileType}">${icon}</div>
        <div class="file-info">
            <div class="file-name" title="${file.name}">${file.name}</div>
            <div class="file-size">${size}</div>
        </div>
        <button class="file-remove" onclick="removeFileById('${file.id}')" title="Remove file">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        </button>
    `;
    
    return card;
}

function getFileType(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    
    const types = {
        image: ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'],
        pdf: ['pdf'],
        doc: ['doc', 'docx', 'txt', 'rtf', 'odt'],
        video: ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv', 'webm'],
        audio: ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'],
        archive: ['zip', 'rar', '7z', 'tar', 'gz', 'iso'],
        code: ['js', 'ts', 'py', 'java', 'c', 'cpp', 'html', 'css', 'json', 'xml', 'php', 'rb', 'go', 'rs'],
        csv: ['csv']
    };
    
    for (const [type, extensions] of Object.entries(types)) {
        if (extensions.includes(ext)) {
            return type;
        }
    }
    
    return 'default';
}

function getFileIcon(type) {
    const icons = {
        image: '🖼️',
        pdf: '📄',
        doc: '📝',
        video: '🎬',
        audio: '🎵',
        archive: '📦',
        code: '💻',
        csv: '📊',
        default: '📁'
    };
    
    return icons[type] || icons.default;
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ============================================
// Merge Functionality
// ============================================

function updateMergeButton() {
    mergeBtn.disabled = uploadedFiles.length === 0;
}

async function mergeFiles() {
    if (uploadedFiles.length === 0) {
        showToast('No files to merge', 'error');
        return;
    }
    
    // Get selected output format
    const outputFormat = document.querySelector('input[name="outputFormat"]:checked').value;
    
    // Show loading
    loadingOverlay.classList.add('active');
    
    const formatNames = {
        'zip': 'ZIP archive',
        'pdf': 'PDF',
        'txt': 'Text file',
        'csv': 'CSV file',
        'json': 'JSON file',
        'html': 'HTML page',
        'docx': 'Word document',
        'iso': 'ISO file'
    };
    
    loadingText.textContent = `Creating ${formatNames[outputFormat]}...`;
    
    try {
        const response = await fetch('/api/merge', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                session_id: sessionId,
                output_format: outputFormat
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Trigger download
            window.location.href = data.download_url;
            
            // Clear files after successful merge
            uploadedFiles = [];
            renderFileList();
            updateMergeButton();
            
            // Create new session for next uploads
            sessionId = generateSessionId();
            
            showToast(`Files merged into .${outputFormat.toUpperCase()} successfully!`, 'success');
        } else {
            showToast(data.error || 'Error merging files', 'error');
        }
    } catch (error) {
        console.error('Merge error:', error);
        showToast('Error merging files: ' + error.message, 'error');
    } finally {
        loadingOverlay.classList.remove('active');
    }
}

// ============================================
// Toast Notifications
// ============================================

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<p>${message}</p>`;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, 4000);
}

// Make functions globally accessible
window.removeFileById = removeFile;

