import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Allow large HTML payloads for the PPT file and base64 images
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));
app.use(cors());

const pptFilePath = path.join(__dirname, '需要被编辑得ppt.html');
const backupFilePath = path.join(__dirname, '需要被编辑得ppt.html.bak');
const uploadsDir = path.join(__dirname, 'uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// API: Load HTML PPT file
app.get('/api/ppt', (req, res) => {
  try {
    if (!fs.existsSync(pptFilePath)) {
      return res.status(404).json({ error: 'HTML PPT file not found in workspace' });
    }
    const htmlContent = fs.readFileSync(pptFilePath, 'utf-8');
    res.json({ html: htmlContent });
  } catch (error) {
    res.status(500).json({ error: 'Failed to read HTML PPT file: ' + error.message });
  }
});

// API: Save HTML PPT file (creates backup first)
app.post('/api/save', (req, res) => {
  const { html } = req.body;
  if (!html) {
    return res.status(400).json({ error: 'No HTML content provided' });
  }

  try {
    // 1. Create a backup of the original file
    if (fs.existsSync(pptFilePath)) {
      fs.copyFileSync(pptFilePath, backupFilePath);
    }
    // 2. Overwrite the file with the new content
    fs.writeFileSync(pptFilePath, html, 'utf-8');
    res.json({ success: true, message: 'Saved successfully and backup created' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save HTML PPT file: ' + error.message });
  }
});

// API: Upload image (base64 or binary)
app.post('/api/upload', (req, res) => {
  const { imageName, base64Data } = req.body;
  if (!imageName || !base64Data) {
    return res.status(400).json({ error: 'Missing imageName or base64Data' });
  }

  try {
    // Remove headers if present (e.g. data:image/png;base64,)
    const base64Clean = base64Data.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Clean, 'base64');
    const safeName = Date.now() + '_' + imageName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const destPath = path.join(uploadsDir, safeName);
    
    fs.writeFileSync(destPath, buffer);
    const url = `/uploads/${safeName}`;
    res.json({ success: true, url });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save uploaded image: ' + error.message });
  }
});

// Serve frontend build static files in production
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(distPath, 'index.html'));
    }
  });
}

app.listen(PORT, () => {
  console.log(`PPT Editor backend listening on port ${PORT}`);
});
