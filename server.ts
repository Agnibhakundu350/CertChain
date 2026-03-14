import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Simulated Blockchain Ledger (In-memory for demo)
const ledger = new Map<string, {
  studentName: string;
  university: string;
  course: string;
  issueDate: string;
  expiryDate: string;
  ipfsHash: string;
  txId: string;
}>();

// Seed data
const seedHash = crypto.createHash('sha256').update('seed-certificate').digest('hex');
ledger.set(seedHash, {
  studentName: "Agnibha Kundu",
  university: "IEM Kolkata",
  course: "B.Tech in Computer Science",
  issueDate: new Date().toISOString(),
  expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 4)).toISOString(),
  ipfsHash: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
  txId: "0x7d1afa504244301829321479274820de3047928347293847293847"
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  console.log('Starting CertChain server...');
  console.log('NODE_ENV:', process.env.NODE_ENV);

  // Request logger
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  app.use(express.json());

  const upload = multer({ storage: multer.memoryStorage() });

  // API Routes
  app.post("/api/issue", upload.single("file"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    
    const studentName = req.body.studentName || "Unknown Student";
    const university = req.body.university || "IEM Kolkata";
    const course = req.body.course || "General Certification";
    const expiryDate = req.body.expiryDate || new Date(new Date().setFullYear(new Date().getFullYear() + 10)).toISOString();
    
    // Generate SHA-256 Hash
    const hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
    
    // Check for duplicates
    if (ledger.has(hash)) {
      const existing = ledger.get(hash)!;
      return res.status(409).json({ 
        error: "Duplicate Certificate", 
        message: `This certificate was already issued to ${existing.studentName} for ${existing.course} on ${new Date(existing.issueDate).toLocaleDateString()}.` 
      });
    }
    
    // Simulate IPFS and Blockchain Tx
    const ipfsHash = `Qm${crypto.randomBytes(21).toString('hex')}`;
    const txId = `0x${crypto.randomBytes(32).toString('hex')}`;
    
    const certData = {
      studentName,
      university,
      course,
      issueDate: new Date().toISOString(),
      expiryDate,
      ipfsHash,
      txId
    };
    
    ledger.set(hash, certData);
    
    res.json({ 
      success: true, 
      hash,
      ...certData
    });
  });

  app.post("/api/verify", upload.single("file"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    
    const hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
    const cert = ledger.get(hash);
    
    if (cert) {
      res.json({ verified: true, cert, hash });
    } else {
      res.json({ verified: false, hash });
    }
  });

  app.get("/api/certs", (req, res) => {
    res.json(Array.from(ledger.entries()).map(([hash, data]) => ({ hash, ...data })));
  });

  // API 404 handler - prevent falling through to Vite for /api routes
  app.use("/api", (req, res) => {
    console.log(`404 API: ${req.method} ${req.url}`);
    res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CertChain Server running on http://localhost:${PORT}`);
  });
}

startServer();
