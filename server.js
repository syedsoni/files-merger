const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, 'uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 500 * 1024 * 1024 } // 500MB limit
});

// Ensure uploads and merged directories exist
const uploadsDir = path.join(__dirname, 'uploads');
const mergedDir = path.join(__dirname, 'merged');

if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(mergedDir)) {
    fs.mkdirSync(mergedDir, { recursive: true });
}

// Store for uploaded files (in-memory for demo)
const sessionFiles = {};

// API Routes

// Upload files
app.post('/api/upload', upload.array('files', 100), (req, res) => {
    try {
        const sessionId = req.body.sessionId || uuidv4();
        
        if (!sessionFiles[sessionId]) {
            sessionFiles[sessionId] = [];
        }
        
        const uploadedFiles = req.files.map(file => ({
            id: file.filename,
            originalName: file.originalname,
            size: file.size,
            path: file.path,
            mimetype: file.mimetype
        }));
        
        sessionFiles[sessionId].push(...uploadedFiles);
        
        res.json({
            success: true,
            sessionId: sessionId,
            files: sessionFiles[sessionId].map(f => ({
                id: f.id,
                name: f.originalName,
                size: f.size
            }))
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get files for a session
app.get('/api/files/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    const files = sessionFiles[sessionId] || [];
    
    res.json({
        success: true,
        files: files.map(f => ({
            id: f.id,
            name: f.originalName,
            size: f.size
        }))
    });
});

// Remove a file from session
app.delete('/api/files/:sessionId/:fileId', (req, res) => {
    const { sessionId, fileId } = req.params;
    
    if (!sessionFiles[sessionId]) {
        return res.status(404).json({ success: false, error: 'Session not found' });
    }
    
    const fileIndex = sessionFiles[sessionId].findIndex(f => f.id === fileId);
    if (fileIndex === -1) {
        return res.status(404).json({ success: false, error: 'File not found' });
    }
    
    // Delete the file from disk
    const file = sessionFiles[sessionId][fileIndex];
    if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
    }
    
    sessionFiles[sessionId].splice(fileIndex, 1);
    
    res.json({ success: true });
});

// Clear all files from session
app.delete('/api/files/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    
    if (sessionFiles[sessionId]) {
        // Delete all files from disk
        sessionFiles[sessionId].forEach(file => {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
        });
        delete sessionFiles[sessionId];
    }
    
    res.json({ success: true });
});

// Merge files and create ZIP
app.post('/api/merge', async (req, res) => {
    try {
        const { sessionId, createZip = true } = req.body;
        
        if (!sessionFiles[sessionId] || sessionFiles[sessionId].length === 0) {
            return res.status(400).json({ success: false, error: 'No files to merge' });
        }
        
        const zip = new JSZip();
        const files = sessionFiles[sessionId];
        
        // Add files to ZIP
        files.forEach(file => {
            if (fs.existsSync(file.path)) {
                const fileContent = fs.readFileSync(file.path);
                zip.file(file.originalName, fileContent);
            }
        });
        
        // Generate ZIP
        const zipContent = await zip.generateAsync({ type: 'nodebuffer' });
        
        // Save merged file
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const filename = `merged_files_${timestamp}.zip`;
        const filepath = path.join(mergedDir, filename);
        
        fs.writeFileSync(filepath, zipContent);
        
        // Clean up uploaded files
        files.forEach(file => {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
        });
        delete sessionFiles[sessionId];
        
        res.json({
            success: true,
            downloadUrl: `/merged/${filename}`,
            filename: filename
        });
    } catch (error) {
        console.error('Merge error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Serve merged files
app.use('/merged', express.static(mergedDir));

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`ColorFi Merge server running at http://localhost:${PORT}`);
});

