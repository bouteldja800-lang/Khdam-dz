import express from "express";
import { createServer as createViteServer } from "vite";
import { Server } from "socket.io";
import { createServer } from "http";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("khdam_dz.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    phone TEXT UNIQUE,
    name TEXT,
    dob TEXT,
    role TEXT,
    verified INTEGER DEFAULT 0,
    language TEXT DEFAULT 'fr',
    avatar TEXT,
    lat REAL,
    lng REAL,
    profession TEXT
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    client_id TEXT,
    pro_id TEXT,
    title TEXT,
    description TEXT,
    status TEXT DEFAULT 'pending',
    price REAL,
    lat REAL,
    lng REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    sender_id TEXT,
    receiver_id TEXT,
    content TEXT,
    type TEXT DEFAULT 'text',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS feed_posts (
    id TEXT PRIMARY KEY,
    pro_id TEXT,
    image_url TEXT,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Mock Data
  INSERT OR IGNORE INTO users (id, phone, name, role, verified, profession, avatar) VALUES 
  ('pro1', '0550112233', 'Karim Benali', 'pro', 1, 'Plumber', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Karim'),
  ('pro2', '0550445566', 'Sofiane Mansouri', 'pro', 1, 'Electrician', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sofiane'),
  ('pro3', '0550778899', 'Yasmine Kaci', 'pro', 1, 'Painter', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Yasmine');

  INSERT OR IGNORE INTO feed_posts (id, pro_id, image_url, description) VALUES
  ('f1', 'pro1', 'https://picsum.photos/seed/plumbing1/800/600', 'Fixed a complex leak in Hydra today. Client was very happy! #Plumbing #Algiers'),
  ('f2', 'pro2', 'https://picsum.photos/seed/electric1/800/600', 'New electrical installation for a modern villa in Zeralda. #Electrician #ModernHome'),
  ('f3', 'pro3', 'https://picsum.photos/seed/paint1/800/600', 'Refreshing the walls of a local cafe. Color choice is everything! #InteriorDesign');
`);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/users/:id", (req, res) => {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    res.json(user || null);
  });

  app.post("/api/users", (req, res) => {
    const { id, phone, name, dob, role, language, avatar, lat, lng, profession } = req.body;
    try {
      db.prepare(`
        INSERT INTO users (id, phone, name, dob, role, language, avatar, lat, lng, profession)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          dob=excluded.dob,
          role=excluded.role,
          language=excluded.language,
          avatar=excluded.avatar,
          lat=excluded.lat,
          lng=excluded.lng,
          profession=excluded.profession
      `).run(id, phone, name, dob, role, language, avatar, lat, lng, profession);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/pros", (req, res) => {
    const pros = db.prepare("SELECT * FROM users WHERE role = 'pro'").all();
    res.json(pros);
  });

  app.get("/api/feed", (req, res) => {
    const posts = db.prepare(`
      SELECT f.*, u.name as pro_name, u.avatar as pro_avatar 
      FROM feed_posts f 
      JOIN users u ON f.pro_id = u.id 
      ORDER BY created_at DESC
    `).all();
    res.json(posts);
  });

  // Socket.io Logic
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join", (userId) => {
      socket.join(userId);
    });

    socket.on("send_message", (data) => {
      const { id, sender_id, receiver_id, content, type } = data;
      db.prepare("INSERT INTO messages (id, sender_id, receiver_id, content, type) VALUES (?, ?, ?, ?, ?)")
        .run(id, sender_id, receiver_id, content, type);
      
      io.to(receiver_id).emit("receive_message", data);
    });

    socket.on("update_location", (data) => {
      const { userId, lat, lng } = data;
      db.prepare("UPDATE users SET lat = ?, lng = ? WHERE id = ?").run(lat, lng, userId);
      io.emit("location_updated", { userId, lat, lng });
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
