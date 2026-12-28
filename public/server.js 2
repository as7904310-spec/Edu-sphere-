require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { OAuth2Client } = require("google-auth-library");

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  console.error("Set JWT_SECRET in your .env file before starting.");
  process.exit(1);
}
const dataDir = path.resolve(__dirname, process.env.DATA_DIR || "data");
const uploadDir = path.resolve(__dirname, process.env.UPLOAD_DIR || "uploads");
fs.mkdirSync(dataDir, {recursive:true});
fs.mkdirSync(uploadDir, {recursive:true});

// Google Identity Services needs its script, frame and popup allowed.
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  contentSecurityPolicy: { directives: {
    "script-src": ["'self'", "https://accounts.google.com/gsi/client"],
    "frame-src": ["'self'", "https://accounts.google.com/gsi/"],
    "connect-src": ["'self'", "https://accounts.google.com/gsi/"],
    "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://accounts.google.com/gsi/style"]
  } }
}));
// Strict CORS in production (RFC 9700 / OAuth best practices: known origins only).
const allowedOrigin = process.env.APP_ORIGIN;
app.use(cors({
  origin: process.env.NODE_ENV === "production"
    ? (allowedOrigin || false)
    : (allowedOrigin || true),
  credentials: true
}));
app.use(express.json({limit:"2mb"}));
app.use(express.urlencoded({extended:true}));
const apiLimiter = rateLimit({windowMs:15*60*1000, max:300, standardHeaders:true, legacyHeaders:false});
const authLimiter = rateLimit({windowMs:15*60*1000, max:40, message:{error:"Too many authentication attempts. Please try again later."}, standardHeaders:true, legacyHeaders:false});
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);
app.use(express.static(path.join(__dirname,"public")));

const db = new Database(path.join(dataDir,"edusphere.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
 password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student', department TEXT DEFAULT '',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS courses(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, code TEXT NOT NULL,
 description TEXT DEFAULT '', lecturer_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS enrollments(
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, course_id INTEGER NOT NULL,
 UNIQUE(user_id,course_id)
);
CREATE TABLE IF NOT EXISTS materials(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, course_id INTEGER,
 description TEXT DEFAULT '', filename TEXT, original_name TEXT, uploader_id INTEGER,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS assignments(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, instructions TEXT DEFAULT '',
 course_id INTEGER, due_date TEXT, lecturer_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS submissions(
 id INTEGER PRIMARY KEY AUTOINCREMENT, assignment_id INTEGER NOT NULL, student_id INTEGER NOT NULL,
 filename TEXT, original_name TEXT, answer TEXT DEFAULT '', score REAL, feedback TEXT DEFAULT '',
 submitted_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(assignment_id,student_id)
);
CREATE TABLE IF NOT EXISTS projects(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, topic TEXT DEFAULT '',
 stage TEXT DEFAULT 'Topic selection', progress INTEGER DEFAULT 0, student_id INTEGER NOT NULL,
 supervisor_feedback TEXT DEFAULT '', updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS quizzes(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, course_id INTEGER,
 questions TEXT NOT NULL, lecturer_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS quiz_results(
 id INTEGER PRIMARY KEY AUTOINCREMENT, quiz_id INTEGER, student_id INTEGER,
 answers TEXT, score REAL, submitted_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS announcements(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL,
 author_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER, recipient_id INTEGER,
 body TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS bookmarks(
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, material_id INTEGER,
 UNIQUE(user_id,material_id)
);
CREATE TABLE IF NOT EXISTS password_resets(
 id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,token_hash TEXT NOT NULL,
 expires_at INTEGER NOT NULL,used INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notifications(
 id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,title TEXT NOT NULL,
 body TEXT NOT NULL,read_at TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS calendar_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,title TEXT NOT NULL,
 event_date TEXT NOT NULL,description TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS exams(
 id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,course_id INTEGER,questions TEXT NOT NULL,
 duration_minutes INTEGER NOT NULL DEFAULT 30,opens_at TEXT,closes_at TEXT,lecturer_id INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS exam_attempts(
 id INTEGER PRIMARY KEY AUTOINCREMENT,exam_id INTEGER NOT NULL,student_id INTEGER NOT NULL,
 started_at INTEGER NOT NULL,submitted_at INTEGER,answers TEXT DEFAULT '{}',objective_score REAL,
 theory_score REAL,theory_feedback TEXT DEFAULT '',status TEXT DEFAULT 'in_progress'
);
CREATE TABLE IF NOT EXISTS video_lessons(
 id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,description TEXT DEFAULT '',course_id INTEGER,
 video_url TEXT NOT NULL,duration_minutes INTEGER DEFAULT 0,lecturer_id INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS lesson_progress(
 id INTEGER PRIMARY KEY AUTOINCREMENT,lesson_id INTEGER NOT NULL,user_id INTEGER NOT NULL,completed INTEGER DEFAULT 0,
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(lesson_id,user_id)
);
CREATE TABLE IF NOT EXISTS project_supervisors(
 project_id INTEGER PRIMARY KEY,supervisor_id INTEGER NOT NULL,assigned_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS project_comments(
 id INTEGER PRIMARY KEY AUTOINCREMENT,project_id INTEGER NOT NULL,user_id INTEGER NOT NULL,body TEXT NOT NULL,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS certificates(
 id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,course_id INTEGER,title TEXT NOT NULL,
 certificate_code TEXT UNIQUE NOT NULL,issued_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS email_verifications(
 id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,token_hash TEXT NOT NULL,expires_at INTEGER NOT NULL,used INTEGER DEFAULT 0
);
`);
// Safe additive migrations for databases created by earlier EduSphere builds.
const columns = db.prepare("PRAGMA table_info(users)").all().map(c=>c.name);
for (const [name, definition] of [
  ["phone","TEXT DEFAULT ''"],["bio","TEXT DEFAULT ''"],["avatar_url","TEXT DEFAULT ''"],
  ["google_sub","TEXT"],["email_verified","INTEGER DEFAULT 0"],
  ["programme","TEXT DEFAULT ''"],["level","TEXT DEFAULT ''"],
  ["staff_id","TEXT DEFAULT ''"],["title","TEXT DEFAULT ''"]
]) {
  if (!columns.includes(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);
}
// Unique index on google_sub for stable account linking (ignore nulls / existing duplicates on first run).
try {
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL");
} catch (e) {
  console.warn("google_sub unique index:", e.message);
}
const messageColumns=db.prepare("PRAGMA table_info(messages)").all().map(c=>c.name);
if(!messageColumns.includes("read_at")) db.exec("ALTER TABLE messages ADD COLUMN read_at TEXT");
const count = db.prepare("SELECT COUNT(*) n FROM users").get().n;
if (!count && process.env.NODE_ENV !== "production" && process.env.SEED_DEMO_USERS !== "false") {
  const hash = bcrypt.hashSync("ChangeMe123!", 12);
  db.prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)")
    .run("EduSphere Administrator","admin@edusphere.local",hash,"admin");
  db.prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)")
    .run("Demo Lecturer","lecturer@edusphere.local",hash,"lecturer");
  db.prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)")
    .run("Demo Student","student@edusphere.local",hash,"student");
}

const auth = (req,res,next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i,"");
  try {
    const decoded=jwt.verify(token,SECRET), account=one("SELECT id,role,active FROM users WHERE id=?",decoded.id);
    if(!account || !account.active) return res.status(401).json({error:"This account is unavailable. Please contact support."});
    req.user={id:account.id,role:account.role}; next();
  } catch { res.status(401).json({error:"Please sign in to continue."}); }
};
const allow = (...roles) => (req,res,next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({error:"You do not have permission for this action."});
const safeUser = u => ({id:u.id,name:u.name,email:u.email,role:u.role,department:u.department||"",phone:u.phone||"",bio:u.bio||"",avatar_url:u.avatar_url||"",email_verified:!!u.email_verified,active:!!u.active,programme:u.programme||"",level:u.level||"",staff_id:u.staff_id||"",title:u.title||""});
const storage = multer.diskStorage({
  destination:(req,file,cb)=>cb(null,uploadDir),
  filename:(req,file,cb)=>cb(null,Date.now()+"-"+Math.random().toString(36).slice(2)+path.extname(file.originalname).toLowerCase())
});
const upload = multer({
  storage, limits:{fileSize:15*1024*1024},
  fileFilter:(req,file,cb)=>{
    const ext=path.extname(file.originalname).toLowerCase();
    const allowed=[".pdf",".doc",".docx",".ppt",".pptx",".txt",".png",".jpg",".jpeg"];
    cb(allowed.includes(ext)?null:new Error("File type not allowed."),allowed.includes(ext));
  }
});
const one = (sql,...args)=>db.prepare(sql).get(...args);
const many = (sql,...args)=>db.prepare(sql).all(...args);

// Public client configuration (never expose server secrets).
app.get("/api/config",(req,res)=>res.json({googleClientId:process.env.GOOGLE_CLIENT_ID||""}));

// Authentication
app.post("/api/auth/register", async (req,res)=>{
  const {
    name, email, password, role = "student",
    department = "", programme = "", level = "",
    staff_id = "", title = ""
  } = req.body;
  if (!name || !email || !password || password.length < 10)
    return res.status(400).json({ error: "Name, email and a password of at least 10 characters are required." });
  if (process.env.REQUIRE_EMAIL_VERIFICATION === "true" && (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS))
    return res.status(503).json({ error: "Email verification is required but SMTP is not configured. Please contact the administrator." });
  if (!["student", "lecturer"].includes(role))
    return res.status(400).json({ error: "Public registration is available for students and lecturers only." });
  if (role === "lecturer" && !String(department || "").trim())
    return res.status(400).json({ error: "Department is required when registering as a lecturer." });
  try {
    const hash = await bcrypt.hash(password, 12);
    const info = db.prepare(
      "INSERT INTO users(name,email,password,role,department,programme,level,staff_id,title) VALUES(?,?,?,?,?,?,?,?,?)"
    ).run(
      name.trim().slice(0, 120),
      email.toLowerCase().trim(),
      hash,
      role,
      String(department || "").trim().slice(0, 120),
      String(programme || "").trim().slice(0, 120),
      String(level || "").trim().slice(0, 40),
      String(staff_id || "").trim().slice(0, 60),
      String(title || "").trim().slice(0, 20)
    );
    const user = one("SELECT * FROM users WHERE id=?", info.lastInsertRowid);
    const verifyRaw=crypto.randomBytes(32).toString("hex"),verifyHash=crypto.createHash("sha256").update(verifyRaw).digest("hex");
    db.prepare("INSERT INTO email_verifications(user_id,token_hash,expires_at) VALUES(?,?,?)").run(user.id,verifyHash,Date.now()+24*60*60*1000);
    const verifyLink=`${process.env.APP_ORIGIN||`http://localhost:${PORT}`}/?verify=${verifyRaw}`;
    try{await sendMail({to:user.email,subject:"Verify your EduSphere email",text:`Hello ${user.name}, verify your email within 24 hours: ${verifyLink}`});}catch(mailError){console.error("Verification email delivery failed:",mailError.message);}
    const token=jwt.sign({id:user.id,role:user.role},SECRET,{expiresIn: process.env.JWT_EXPIRES_IN || "2h"});
    res.status(201).json({token,user:safeUser(user),verification_required:process.env.REQUIRE_EMAIL_VERIFICATION==="true"});
  } catch(e){res.status(409).json({error:"An account with this email may already exist."});}
});
app.post("/api/auth/login", async (req,res)=>{
  const {email,password}=req.body;
  const user=one("SELECT * FROM users WHERE email=? AND active=1",(email||"").toLowerCase().trim());
  if(!user || !(await bcrypt.compare(password||"",user.password))) return res.status(401).json({error:"Invalid email or password."});
  if(process.env.REQUIRE_EMAIL_VERIFICATION==="true"&&!user.email_verified)return res.status(403).json({error:"Please verify your email before signing in."});
  const token=jwt.sign({id:user.id,role:user.role},SECRET,{expiresIn: process.env.JWT_EXPIRES_IN || "2h"});
  res.json({token,user:safeUser(user)});
});
// Google Identity Services: send the Google ID token from the browser; verify it server-side.
// Google Identity Services (ID token) – server-side verification follows OAuth / OpenID security best practices
// (RFC 9700 principles: audience restriction, issuer validation, short-lived app tokens, verified email).
const googleClient = process.env.GOOGLE_CLIENT_ID ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID) : null;
const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

app.post("/api/auth/google", async (req, res) => {
  if (!googleClient || !process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ error: "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID to .env." });
  }
  const idToken = req.body?.credential;
  if (!idToken || typeof idToken !== "string") {
    return res.status(400).json({ error: "Missing Google credential." });
  }
  try {
    // verifyIdToken checks signature, expiry, and audience (client ID).
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    if (!payload) return res.status(401).json({ error: "Google sign-in could not be verified." });

    // Explicit issuer check (defense in depth).
    if (!GOOGLE_ISSUERS.has(payload.iss)) {
      return res.status(401).json({ error: "Invalid Google token issuer." });
    }
    // Require a verified email from Google.
    if (!payload.email || payload.email_verified !== true) {
      return res.status(401).json({ error: "Google email must be verified." });
    }
    if (!payload.sub) {
      return res.status(401).json({ error: "Google sign-in could not be verified." });
    }

    const email = payload.email.toLowerCase().trim();
    const sub = String(payload.sub);

    // Prefer stable Google subject for linking; fall back to email.
    let account = one("SELECT * FROM users WHERE google_sub = ?", sub);
    if (!account) {
      account = one("SELECT * FROM users WHERE email = ?", email);
    }

    if (!account) {
      // New Google user → student by default; random unusable password (no password login).
      const info = db.prepare(
        "INSERT INTO users(name,email,password,role,google_sub,email_verified) VALUES(?,?,?,?,?,1)"
      ).run(
        (payload.name || email.split("@")[0]).slice(0, 120),
        email,
        await bcrypt.hash(crypto.randomBytes(40).toString("hex"), 12),
        "student",
        sub
      );
      account = one("SELECT * FROM users WHERE id = ?", info.lastInsertRowid);
    } else {
      if (!account.active) {
        return res.status(403).json({ error: "This account has been suspended." });
      }
      // If an unverified local account existed, invalidate its password so only Google (or a future reset) can access it.
      if (!account.email_verified) {
        db.prepare("UPDATE users SET password = ? WHERE id = ?").run(
          await bcrypt.hash(crypto.randomBytes(40).toString("hex"), 12),
          account.id
        );
      }
      // Bind google_sub if missing and mark email verified.
      db.prepare(
        "UPDATE users SET google_sub = COALESCE(google_sub, ?), email_verified = 1, name = COALESCE(NULLIF(name,''), ?) WHERE id = ?"
      ).run(sub, (payload.name || "").slice(0, 120) || account.name, account.id);
      account = one("SELECT * FROM users WHERE id = ?", account.id);
    }

    const token = jwt.sign(
      { id: account.id, role: account.role },
      SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
    );
    res.json({ token, user: safeUser(account) });
  } catch (e) {
    console.error("Google token verification failed:", e.message);
    res.status(401).json({ error: "Google sign-in could not be verified." });
  }
});
// Password reset requests do not reveal whether an email exists. Configure SMTP to deliver the link.
app.post("/api/auth/forgot-password",async(req,res)=>{
  const email=(req.body.email||"").toLowerCase().trim(), account=one("SELECT * FROM users WHERE email=? AND active=1",email);
  if(account){
    const raw=crypto.randomBytes(32).toString("hex"), hash=crypto.createHash("sha256").update(raw).digest("hex"), expiry=Date.now()+30*60*1000;
    db.prepare("INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES(?,?,?)").run(account.id,hash,expiry);
    const link=`${process.env.APP_ORIGIN||`http://localhost:${PORT}`}/?reset=${raw}`;
    if(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS){
      const transporter=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_SECURE==="true",auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});
      try { await transporter.sendMail({from:process.env.SMTP_FROM||process.env.SMTP_USER,to:account.email,subject:"Reset your EduSphere password",text:`Use this link within 30 minutes to reset your password: ${link}`}); }
      catch(mailError){ console.error("Password reset email delivery failed:",mailError.message); }
    } else if(process.env.NODE_ENV!=="production") console.log("EduSphere password reset link (development only):",link);
  }
  res.json({message:"If an active account matches that email, password reset instructions will be sent."});
});
app.post("/api/auth/reset-password",async(req,res)=>{
  const {token,password}=req.body;
  if(!token||!password||password.length<10) return res.status(400).json({error:"A valid reset link and a password of at least 10 characters are required."});
  const hash=crypto.createHash("sha256").update(token).digest("hex"), reset=one("SELECT * FROM password_resets WHERE token_hash=? AND used=0 AND expires_at>?",hash,Date.now());
  if(!reset)return res.status(400).json({error:"This reset link is invalid or expired. Request a new one."});
  const tx=db.transaction(()=>{db.prepare("UPDATE users SET password=? WHERE id=?").run(bcrypt.hashSync(password,12),reset.user_id);db.prepare("UPDATE password_resets SET used=1 WHERE user_id=?").run(reset.user_id);});tx();
  res.json({message:"Password updated. You can now sign in."});
});
app.get("/api/me",auth,(req,res)=>res.json(safeUser(one("SELECT * FROM users WHERE id=?",req.user.id))));
app.patch("/api/me",auth,(req,res)=>{
  const {name,department,phone,bio,avatar_url}=req.body;
  if(!name?.trim())return res.status(400).json({error:"Your name is required."});
  db.prepare("UPDATE users SET name=?,department=?,phone=?,bio=?,avatar_url=? WHERE id=?")
    .run(name.trim(),department||"",phone||"",String(bio||"").slice(0,500),avatar_url||"",req.user.id);
  res.json(safeUser(one("SELECT * FROM users WHERE id=?",req.user.id)));
});
app.post("/api/me/change-password",auth,async(req,res)=>{
  const account=one("SELECT * FROM users WHERE id=?",req.user.id),{current_password,new_password}=req.body;
  if(!current_password||!new_password||new_password.length<10)return res.status(400).json({error:"Enter your current password and a new password of at least 10 characters."});
  if(!(await bcrypt.compare(current_password,account.password)))return res.status(400).json({error:"Your current password is incorrect."});
  db.prepare("UPDATE users SET password=? WHERE id=?").run(await bcrypt.hash(new_password,12),req.user.id);
  res.json({message:"Password changed successfully. Sign in again on other devices."});
});

app.get("/api/health",(req,res)=>res.json({ok:true,service:"EduSphere",time:new Date().toISOString()}));

// Dashboard summary
app.get("/api/dashboard",auth,(req,res)=>{
  const u=req.user;
  const courses = u.role==="student"
    ? many("SELECT c.* FROM courses c JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=? ORDER BY c.id DESC",u.id)
    : u.role==="lecturer" ? many("SELECT * FROM courses WHERE lecturer_id=?",u.id) : many("SELECT * FROM courses ORDER BY id DESC LIMIT 8");
  const assignments = u.role==="student"
    ? many(`SELECT a.*,c.title course_title,s.id submission_id,s.score FROM assignments a LEFT JOIN courses c ON c.id=a.course_id LEFT JOIN submissions s ON s.assignment_id=a.id AND s.student_id=? ORDER BY a.due_date`,u.id)
    : many("SELECT a.*,c.title course_title FROM assignments a LEFT JOIN courses c ON c.id=a.course_id ORDER BY a.due_date LIMIT 10");
  const projects = u.role==="student" ? many("SELECT * FROM projects WHERE student_id=? ORDER BY updated_at DESC",u.id) : [];
  const stats = {
    users:one("SELECT COUNT(*) n FROM users").n,
    students:one("SELECT COUNT(*) n FROM users WHERE role='student'").n,
    lecturers:one("SELECT COUNT(*) n FROM users WHERE role='lecturer'").n,
    courses:one("SELECT COUNT(*) n FROM courses").n,
    assignments:one("SELECT COUNT(*) n FROM assignments").n
  };
  res.json({courses,assignments,projects,announcements:many("SELECT a.*,u.name author FROM announcements a LEFT JOIN users u ON u.id=a.author_id ORDER BY a.id DESC LIMIT 5"),stats});
});

// Courses
app.get("/api/courses",auth,(req,res)=>res.json(many("SELECT c.*,u.name lecturer FROM courses c LEFT JOIN users u ON u.id=c.lecturer_id ORDER BY c.id DESC")));
app.post("/api/courses",auth,allow("lecturer","admin"),(req,res)=>{
  const {title,code,description=""}=req.body;
  if(!title||!code) return res.status(400).json({error:"Course title and code are required."});
  const info=db.prepare("INSERT INTO courses(title,code,description,lecturer_id) VALUES(?,?,?,?)").run(title,code,description,req.user.id);
  res.status(201).json(one("SELECT * FROM courses WHERE id=?",info.lastInsertRowid));
});
app.post("/api/courses/:id/enroll",auth,allow("student"),(req,res)=>{
  try{db.prepare("INSERT INTO enrollments(user_id,course_id) VALUES(?,?)").run(req.user.id,req.params.id);res.json({success:true});}
  catch{res.status(409).json({error:"Already enrolled or course not found."});}
});

// Digital library and bookmarks
app.get("/api/materials",auth,(req,res)=>{
  const q="%"+(req.query.q||"")+"%";
  res.json(many("SELECT m.*,c.title course_title FROM materials m LEFT JOIN courses c ON c.id=m.course_id WHERE m.title LIKE ? OR m.description LIKE ? ORDER BY m.id DESC",q,q));
});
app.post("/api/materials",auth,allow("lecturer","admin"),upload.single("file"),(req,res)=>{
  const {title,course_id,description=""}=req.body;
  if(!title) return res.status(400).json({error:"Material title is required."});
  const info=db.prepare("INSERT INTO materials(title,course_id,description,filename,original_name,uploader_id) VALUES(?,?,?,?,?,?)")
    .run(title,course_id||null,description,req.file?.filename||null,req.file?.originalname||null,req.user.id);
  res.status(201).json(one("SELECT * FROM materials WHERE id=?",info.lastInsertRowid));
});
app.get("/api/materials/:id/download",auth,(req,res)=>{
  const m=one("SELECT * FROM materials WHERE id=?",req.params.id);
  if(!m||!m.filename) return res.status(404).json({error:"File not found."});
  res.download(path.join(uploadDir,m.filename),m.original_name);
});
app.post("/api/materials/:id/bookmark",auth,(req,res)=>{
  try{db.prepare("INSERT INTO bookmarks(user_id,material_id) VALUES(?,?)").run(req.user.id,req.params.id);res.json({bookmarked:true});}
  catch{db.prepare("DELETE FROM bookmarks WHERE user_id=? AND material_id=?").run(req.user.id,req.params.id);res.json({bookmarked:false});}
});
app.get("/api/bookmarks",auth,(req,res)=>res.json(many("SELECT m.* FROM materials m JOIN bookmarks b ON b.material_id=m.id WHERE b.user_id=?",req.user.id)));

// Assignments and submissions
app.get("/api/assignments",auth,(req,res)=>{
  const sql=req.user.role==="student"
    ? `SELECT a.*,c.title course_title,s.id submission_id,s.score,s.feedback,s.submitted_at FROM assignments a LEFT JOIN courses c ON c.id=a.course_id LEFT JOIN submissions s ON s.assignment_id=a.id AND s.student_id=? ORDER BY a.due_date`
    : `SELECT a.*,c.title course_title FROM assignments a LEFT JOIN courses c ON c.id=a.course_id ORDER BY a.due_date`;
  res.json(req.user.role==="student"?many(sql,req.user.id):many(sql));
});
app.post("/api/assignments",auth,allow("lecturer","admin"),(req,res)=>{
  const {title,instructions="",course_id,due_date}=req.body;
  if(!title||!due_date) return res.status(400).json({error:"Title and deadline are required."});
  const info=db.prepare("INSERT INTO assignments(title,instructions,course_id,due_date,lecturer_id) VALUES(?,?,?,?,?)").run(title,instructions,course_id||null,due_date,req.user.id);
  res.status(201).json(one("SELECT * FROM assignments WHERE id=?",info.lastInsertRowid));
});
app.post("/api/assignments/:id/submit",auth,allow("student"),upload.single("file"),(req,res)=>{
  const {answer=""}=req.body;
  if(!req.file&&!answer.trim()) return res.status(400).json({error:"Add an answer or attach a document."});
  try{
    const info=db.prepare(`INSERT INTO submissions(assignment_id,student_id,filename,original_name,answer) VALUES(?,?,?,?,?)
      ON CONFLICT(assignment_id,student_id) DO UPDATE SET filename=excluded.filename,original_name=excluded.original_name,answer=excluded.answer,submitted_at=CURRENT_TIMESTAMP,score=NULL,feedback=''`)
      .run(req.params.id,req.user.id,req.file?.filename||null,req.file?.originalname||null,answer);
    res.status(201).json({success:true,id:info.lastInsertRowid});
  }catch{res.status(400).json({error:"Could not submit this assignment."});}
});
app.get("/api/submissions",auth,allow("lecturer","admin"),(req,res)=>res.json(many(`SELECT s.*,u.name student,a.title assignment FROM submissions s JOIN users u ON u.id=s.student_id JOIN assignments a ON a.id=s.assignment_id ORDER BY s.submitted_at DESC`)));
app.patch("/api/submissions/:id/grade",auth,allow("lecturer","admin"),(req,res)=>{
  const {score,feedback=""}=req.body;
  if(score===undefined||Number(score)<0||Number(score)>100) return res.status(400).json({error:"Score must be between 0 and 100."});
  db.prepare("UPDATE submissions SET score=?,feedback=? WHERE id=?").run(Number(score),feedback,req.params.id);
  res.json({success:true});
});

// Projects
app.get("/api/projects",auth,(req,res)=>res.json(req.user.role==="student"?many("SELECT * FROM projects WHERE student_id=? ORDER BY id DESC",req.user.id):many("SELECT p.*,u.name student FROM projects p JOIN users u ON u.id=p.student_id ORDER BY p.id DESC")));
app.post("/api/projects",auth,allow("student"),(req,res)=>{
  const {title,topic=""}=req.body;
  if(!title) return res.status(400).json({error:"Project title is required."});
  const info=db.prepare("INSERT INTO projects(title,topic,student_id) VALUES(?,?,?)").run(title,topic,req.user.id);
  res.status(201).json(one("SELECT * FROM projects WHERE id=?",info.lastInsertRowid));
});
app.patch("/api/projects/:id",auth,(req,res)=>{
  const p=one("SELECT * FROM projects WHERE id=?",req.params.id);
  if(!p || (req.user.role==="student"&&p.student_id!==req.user.id)) return res.status(404).json({error:"Project not found."});
  const stages=["Topic selection","Proposal development","Chapter One","Chapter Two","Chapter Three","Chapter Four","Chapter Five","Final submission"];
  const stage=stages.includes(req.body.stage)?req.body.stage:p.stage;
  const progress=Math.max(0,Math.min(100,Number(req.body.progress??p.progress)));
  db.prepare("UPDATE projects SET stage=?,progress=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(stage,progress,p.id);
  res.json(one("SELECT * FROM projects WHERE id=?",p.id));
});
app.post("/api/projects/:id/upload",auth,upload.single("file"),(req,res)=>{
  const p=one("SELECT * FROM projects WHERE id=?",req.params.id);
  if(!p || (req.user.role==="student"&&p.student_id!==req.user.id)) return res.status(404).json({error:"Project not found."});
  if(!req.file) return res.status(400).json({error:"Choose a document."});
  res.json({success:true,filename:req.file.filename,original_name:req.file.originalname});
});

// Quizzes
app.get("/api/quizzes",auth,(req,res)=>res.json(many("SELECT id,title,course_id,created_at FROM quizzes ORDER BY id DESC")));
app.post("/api/quizzes",auth,allow("lecturer","admin"),(req,res)=>{
  const {title,course_id,questions}=req.body;
  if(!title||!Array.isArray(questions)||!questions.length) return res.status(400).json({error:"Add a title and at least one question."});
  const info=db.prepare("INSERT INTO quizzes(title,course_id,questions,lecturer_id) VALUES(?,?,?,?)").run(title,course_id||null,JSON.stringify(questions),req.user.id);
  res.status(201).json({id:info.lastInsertRowid,title});
});
app.get("/api/quizzes/:id",auth,(req,res)=>{
  const q=one("SELECT * FROM quizzes WHERE id=?",req.params.id);
  if(!q)return res.status(404).json({error:"Quiz not found."});
  const questions=JSON.parse(q.questions).map(({answer,...safe})=>safe);
  res.json({id:q.id,title:q.title,questions});
});
app.post("/api/quizzes/:id/submit",auth,allow("student"),(req,res)=>{
  const q=one("SELECT * FROM quizzes WHERE id=?",req.params.id);
  if(!q)return res.status(404).json({error:"Quiz not found."});
  const questions=JSON.parse(q.questions), answers=req.body.answers||{};
  let correct=0;
  questions.forEach((item,i)=>{if(String(answers[i])===String(item.answer))correct++;});
  const score=Math.round(correct/questions.length*100);
  db.prepare("INSERT INTO quiz_results(quiz_id,student_id,answers,score) VALUES(?,?,?,?)").run(q.id,req.user.id,JSON.stringify(answers),score);
  res.json({score,correct,total:questions.length});
});

// Announcements, messages and admin
app.get("/api/announcements",auth,(req,res)=>res.json(many("SELECT a.*,u.name author FROM announcements a LEFT JOIN users u ON u.id=a.author_id ORDER BY a.id DESC")));
app.post("/api/announcements",auth,allow("lecturer","admin"),async(req,res)=>{
  const {title,body}=req.body;
  if(!title||!body)return res.status(400).json({error:"Title and announcement are required."});
  const info=db.prepare("INSERT INTO announcements(title,body,author_id) VALUES(?,?,?)").run(title,body,req.user.id);
  const notify=db.prepare("INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)");
  const recipients=db.prepare("SELECT id,email,name FROM users WHERE active=1 AND id<>?").all(req.user.id);recipients.forEach(u=>notify.run(u.id,title,body));
  if(process.env.SMTP_HOST)await Promise.allSettled(recipients.map(u=>sendMail({to:u.email,subject:`EduSphere announcement: ${title}`,text:`Hello ${u.name},\n\n${body}`})));
  res.status(201).json(one("SELECT * FROM announcements WHERE id=?",info.lastInsertRowid));
});
app.get("/api/messages",auth,(req,res)=>res.json(many(`SELECT m.*,u.name sender FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.sender_id=? OR m.recipient_id=? ORDER BY m.id DESC`,req.user.id,req.user.id)));
app.post("/api/messages",auth,async(req,res)=>{
  const {recipient_id,body}=req.body, recipient=one("SELECT id FROM users WHERE id=? AND active=1",recipient_id);
  if(!recipient||!body?.trim())return res.status(400).json({error:"Choose a valid recipient and enter a message."});
  db.prepare("INSERT INTO messages(sender_id,recipient_id,body) VALUES(?,?,?)").run(req.user.id,recipient_id,body.trim());
  const sender=one("SELECT name FROM users WHERE id=?",req.user.id);notifyUser(recipient_id,"New EduSphere message",`You have a new message from ${sender.name}.`);
  if(process.env.SMTP_HOST)try{await sendMail({to:one("SELECT email FROM users WHERE id=?",recipient_id).email,subject:"You have a new EduSphere message",text:`You received a new message from ${sender.name}. Sign in to EduSphere to read it.`})}catch(e){console.error("Message notification email failed:",e.message)}
  res.status(201).json({success:true});
});
app.get("/api/admin/users",auth,allow("admin"),(req,res)=>res.json(many("SELECT id,name,email,role,department,active,created_at FROM users ORDER BY id DESC")));
app.patch("/api/admin/users/:id",auth,allow("admin"),(req,res)=>{
  const {role,active}=req.body;
  if(role&&!["student","lecturer","admin"].includes(role))return res.status(400).json({error:"Invalid role."});
  db.prepare("UPDATE users SET role=COALESCE(?,role),active=COALESCE(?,active) WHERE id=?").run(role||null,active===undefined?null:(active?1:0),req.params.id);
  res.json({success:true});
});
app.get("/api/admin/stats",auth,allow("admin"),(req,res)=>res.json({
  users:one("SELECT COUNT(*) n FROM users").n,students:one("SELECT COUNT(*) n FROM users WHERE role='student'").n,
  lecturers:one("SELECT COUNT(*) n FROM users WHERE role='lecturer'").n,courses:one("SELECT COUNT(*) n FROM courses").n,
  materials:one("SELECT COUNT(*) n FROM materials").n,submissions:one("SELECT COUNT(*) n FROM submissions").n
}));

// Personal calendar and notification centre.
app.get("/api/calendar",auth,(req,res)=>res.json(many("SELECT * FROM calendar_events WHERE user_id=? ORDER BY event_date",req.user.id)));
app.post("/api/calendar",auth,(req,res)=>{const {title,event_date,description=""}=req.body;if(!title||!event_date)return res.status(400).json({error:"Event title and date are required."});const x=db.prepare("INSERT INTO calendar_events(user_id,title,event_date,description) VALUES(?,?,?,?)").run(req.user.id,title,event_date,description);res.status(201).json(one("SELECT * FROM calendar_events WHERE id=?",x.lastInsertRowid));});
app.delete("/api/calendar/:id",auth,(req,res)=>{db.prepare("DELETE FROM calendar_events WHERE id=? AND user_id=?").run(req.params.id,req.user.id);res.json({success:true});});
app.get("/api/notifications",auth,(req,res)=>res.json(many("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100",req.user.id)));
app.patch("/api/notifications/:id/read",auth,(req,res)=>{db.prepare("UPDATE notifications SET read_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?").run(req.params.id,req.user.id);res.json({success:true});});

// Phase 2: advanced exams, lessons, supervision, messaging, certificates and analytics.
const sendMail = async ({to,subject,text:body}) => {
  if(!process.env.SMTP_HOST||!process.env.SMTP_USER||!process.env.SMTP_PASS) {
    if(process.env.NODE_ENV!=="production") console.log(`[EduSphere mail preview] To: ${to} | ${subject}\n${body}`);
    return false;
  }
  const transporter=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_SECURE==="true",auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});
  await transporter.sendMail({from:process.env.SMTP_FROM||process.env.SMTP_USER,to,subject,text:body}); return true;
};
const notifyUser=(userId,title,body)=>db.prepare("INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)").run(userId,title,body);

app.post("/api/auth/send-verification",auth,async(req,res)=>{
 const u=one("SELECT * FROM users WHERE id=?",req.user.id); if(u.email_verified)return res.json({message:"Your email is already verified."});
 const raw=crypto.randomBytes(32).toString("hex"),hash=crypto.createHash("sha256").update(raw).digest("hex");
 db.prepare("INSERT INTO email_verifications(user_id,token_hash,expires_at) VALUES(?,?,?)").run(u.id,hash,Date.now()+24*60*60*1000);
 const link=`${process.env.APP_ORIGIN||`http://localhost:${PORT}`}/?verify=${raw}`;
 try{await sendMail({to:u.email,subject:"Verify your EduSphere email",text:`Hello ${u.name}, verify your email within 24 hours: ${link}`});}catch(e){console.error("Verification email failed",e.message);return res.status(502).json({error:"Email delivery failed. Check SMTP configuration."});}
 res.json({message:"Verification instructions have been sent if email delivery is configured."});
});
app.post("/api/auth/verify-email",(req,res)=>{
 const raw=req.body.token||"",hash=crypto.createHash("sha256").update(raw).digest("hex"),v=one("SELECT * FROM email_verifications WHERE token_hash=? AND used=0 AND expires_at>?",hash,Date.now());
 if(!v)return res.status(400).json({error:"This verification link is invalid or expired."});
 db.prepare("UPDATE users SET email_verified=1 WHERE id=?").run(v.user_id);db.prepare("UPDATE email_verifications SET used=1 WHERE user_id=?").run(v.user_id);res.json({message:"Email verified successfully."});
});

// Timed exams. Questions support {type:'mcq', options:[], answer:index} and {type:'theory'}.
app.get("/api/exams",auth,(req,res)=>res.json(many("SELECT id,title,course_id,duration_minutes,opens_at,closes_at,created_at FROM exams ORDER BY id DESC")));
app.post("/api/exams",auth,allow("lecturer","admin"),(req,res)=>{
 const {title,course_id,questions,duration_minutes=30,opens_at=null,closes_at=null}=req.body;
 if(!title||!Array.isArray(questions)||!questions.length||!Number.isInteger(Number(duration_minutes))||Number(duration_minutes)<1||Number(duration_minutes)>300)return res.status(400).json({error:"Provide a title, questions and a duration from 1 to 300 minutes."});
 const info=db.prepare("INSERT INTO exams(title,course_id,questions,duration_minutes,opens_at,closes_at,lecturer_id) VALUES(?,?,?,?,?,?,?)").run(title,course_id||null,JSON.stringify(questions),Number(duration_minutes),opens_at,closes_at,req.user.id);
 res.status(201).json({id:info.lastInsertRowid,title,duration_minutes:Number(duration_minutes)});
});
app.post("/api/exams/:id/start",auth,allow("student"),(req,res)=>{
 const exam=one("SELECT * FROM exams WHERE id=?",req.params.id);if(!exam)return res.status(404).json({error:"Exam not found."});
 const now=Date.now();if(exam.opens_at&&now<new Date(exam.opens_at).getTime())return res.status(403).json({error:"This exam has not opened yet."});if(exam.closes_at&&now>new Date(exam.closes_at).getTime())return res.status(403).json({error:"The exam submission window has closed."});
 let attempt=one("SELECT * FROM exam_attempts WHERE exam_id=? AND student_id=? AND status='in_progress' ORDER BY id DESC",exam.id,req.user.id);
 if(!attempt){const info=db.prepare("INSERT INTO exam_attempts(exam_id,student_id,started_at) VALUES(?,?,?)").run(exam.id,req.user.id,now);attempt=one("SELECT * FROM exam_attempts WHERE id=?",info.lastInsertRowid);}
 const questions=JSON.parse(exam.questions).map(({answer,...q})=>q);
 res.json({attempt_id:attempt.id,title:exam.title,duration_minutes:exam.duration_minutes,started_at:attempt.started_at,deadline:attempt.started_at+exam.duration_minutes*60000,questions});
});
app.post("/api/exams/:id/submit",auth,allow("student"),(req,res)=>{
 const attempt=one("SELECT * FROM exam_attempts WHERE id=? AND exam_id=? AND student_id=? AND status='in_progress'",req.body.attempt_id,req.params.id,req.user.id);if(!attempt)return res.status(404).json({error:"Active exam attempt not found."});
 const exam=one("SELECT * FROM exams WHERE id=?",req.params.id),questions=JSON.parse(exam.questions),answers=req.body.answers||{};
 if(Date.now()>attempt.started_at+exam.duration_minutes*60000+5000)return res.status(400).json({error:"The exam time has expired."});
 let correct=0,total=0,theory=0;questions.forEach((q,i)=>{if(q.type!="theory"){total++;if(String(answers[i])===String(q.answer))correct++;}else if(String(answers[i]||"").trim())theory++;});
 const score=total?Math.round(correct/total*100):null;db.prepare("UPDATE exam_attempts SET answers=?,objective_score=?,submitted_at=?,status='submitted' WHERE id=?").run(JSON.stringify(answers),score,Date.now(),attempt.id);
 const lecturer=one("SELECT lecturer_id FROM exams WHERE id=?",exam.id);if(lecturer?.lecturer_id)notifyUser(lecturer.lecturer_id,"Exam submitted",`A student has submitted ${exam.title}. Theory responses may require grading.`);
 res.json({message:"Exam submitted successfully.",objective_score:score,theory_pending:theory});
});
app.get("/api/exams/marking",auth,allow("lecturer","admin"),(req,res)=>res.json(req.user.role==="admin"?many(`SELECT a.id attempt_id,a.answers,a.objective_score,a.theory_score,a.theory_feedback,a.submitted_at,u.name student,e.title exam,e.questions FROM exam_attempts a JOIN users u ON u.id=a.student_id JOIN exams e ON e.id=a.exam_id WHERE a.status='submitted' ORDER BY a.submitted_at DESC`):many(`SELECT a.id attempt_id,a.answers,a.objective_score,a.theory_score,a.theory_feedback,a.submitted_at,u.name student,e.title exam,e.questions FROM exam_attempts a JOIN users u ON u.id=a.student_id JOIN exams e ON e.id=a.exam_id WHERE a.status='submitted' AND e.lecturer_id=? ORDER BY a.submitted_at DESC`,req.user.id)));
app.patch("/api/exams/marking/:id",auth,allow("lecturer","admin"),(req,res)=>{const {theory_score,theory_feedback=""}=req.body;if(theory_score===undefined||Number(theory_score)<0||Number(theory_score)>100)return res.status(400).json({error:"Theory score must be between 0 and 100."});db.prepare("UPDATE exam_attempts SET theory_score=?,theory_feedback=? WHERE id=? AND status='submitted'").run(Number(theory_score),theory_feedback,req.params.id);res.json({success:true});});

// Video lessons and student completion tracking.
app.get("/api/lessons",auth,(req,res)=>res.json(many("SELECT l.*,c.title course_title,u.name lecturer,COALESCE(p.completed,0) completed FROM video_lessons l LEFT JOIN courses c ON c.id=l.course_id LEFT JOIN users u ON u.id=l.lecturer_id LEFT JOIN lesson_progress p ON p.lesson_id=l.id AND p.user_id=? ORDER BY l.id DESC",req.user.id)));
app.post("/api/lessons",auth,allow("lecturer","admin"),(req,res)=>{const {title,description="",course_id,video_url,duration_minutes=0}=req.body;if(!title||!video_url||!/^https:\/\//i.test(video_url))return res.status(400).json({error:"A lesson title and secure HTTPS video URL are required."});const x=db.prepare("INSERT INTO video_lessons(title,description,course_id,video_url,duration_minutes,lecturer_id) VALUES(?,?,?,?,?,?)").run(title,description,course_id||null,video_url,Number(duration_minutes)||0,req.user.id);res.status(201).json(one("SELECT * FROM video_lessons WHERE id=?",x.lastInsertRowid));});
app.post("/api/lessons/:id/progress",auth,(req,res)=>{const completed=req.body.completed?1:0;db.prepare("INSERT INTO lesson_progress(lesson_id,user_id,completed) VALUES(?,?,?) ON CONFLICT(lesson_id,user_id) DO UPDATE SET completed=excluded.completed,updated_at=CURRENT_TIMESTAMP").run(req.params.id,req.user.id,completed);res.json({success:true,completed:!!completed});});

// Supervisor assignment and feedback for research projects.
app.post("/api/projects/:id/supervisor",auth,allow("lecturer","admin"),(req,res)=>{const project=one("SELECT * FROM projects WHERE id=?",req.params.id),supervisor=one("SELECT id FROM users WHERE id=? AND role='lecturer' AND active=1",req.body.supervisor_id);if(!project||!supervisor)return res.status(404).json({error:"Project or lecturer not found."});db.prepare("INSERT INTO project_supervisors(project_id,supervisor_id) VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET supervisor_id=excluded.supervisor_id").run(project.id,supervisor.id);notifyUser(project.student_id,"Supervisor assigned","A supervisor has been assigned to your research project.");res.json({success:true});});
app.get("/api/projects/:id/comments",auth,(req,res)=>{const p=one("SELECT * FROM projects WHERE id=?",req.params.id);if(!p)return res.status(404).json({error:"Project not found."});const assigned=one("SELECT supervisor_id FROM project_supervisors WHERE project_id=?",p.id);if(p.student_id!==req.user.id&&assigned?.supervisor_id!==req.user.id&&req.user.role!=="admin")return res.status(403).json({error:"You cannot access this project discussion."});res.json(many("SELECT c.*,u.name author,u.role FROM project_comments c JOIN users u ON u.id=c.user_id WHERE c.project_id=? ORDER BY c.id",p.id));});
app.post("/api/projects/:id/comments",auth,(req,res)=>{const p=one("SELECT * FROM projects WHERE id=?",req.params.id),assigned=one("SELECT supervisor_id FROM project_supervisors WHERE project_id=?",req.params.id);if(!p|| (p.student_id!==req.user.id&&assigned?.supervisor_id!==req.user.id&&req.user.role!=="admin"))return res.status(403).json({error:"You cannot comment on this project."});if(!req.body.body?.trim())return res.status(400).json({error:"Comment cannot be empty."});db.prepare("INSERT INTO project_comments(project_id,user_id,body) VALUES(?,?,?)").run(p.id,req.user.id,req.body.body.trim());notifyUser(req.user.id===p.student_id?(assigned?.supervisor_id||req.user.id):p.student_id,"Research feedback",req.body.body.trim().slice(0,180));res.status(201).json({success:true});});

// Messages: clients can poll this endpoint for near-real-time inbox updates.
app.get("/api/messages/inbox",auth,(req,res)=>res.json(many(`SELECT m.*,u.name sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.recipient_id=? ORDER BY m.id DESC LIMIT 100`,req.user.id)));
app.patch("/api/messages/:id/read",auth,(req,res)=>{db.prepare("UPDATE messages SET read_at=CURRENT_TIMESTAMP WHERE id=? AND recipient_id=?").run(req.params.id,req.user.id);res.json({success:true});});
app.get("/api/users/directory",auth,(req,res)=>res.json(many("SELECT id,name,email,role,department FROM users WHERE active=1 AND id<>? ORDER BY name",req.user.id)));

// Certificates and completion analytics.
app.post("/api/certificates",auth,allow("lecturer","admin"),(req,res)=>{const {user_id,course_id,title}=req.body;if(!user_id||!title)return res.status(400).json({error:"Student and certificate title are required."});const code="EDU-"+crypto.randomBytes(5).toString("hex").toUpperCase();db.prepare("INSERT INTO certificates(user_id,course_id,title,certificate_code) VALUES(?,?,?,?)").run(user_id,course_id||null,title,code);notifyUser(user_id,"Certificate issued",`Your certificate “${title}” is ready in your EduSphere profile.`);res.status(201).json({certificate_code:code});});
app.get("/api/certificates",auth,(req,res)=>res.json(req.user.role==="admin"?many("SELECT c.*,u.name student FROM certificates c JOIN users u ON u.id=c.user_id ORDER BY c.id DESC"):many("SELECT * FROM certificates WHERE user_id=? ORDER BY id DESC",req.user.id)));
app.get("/api/certificates/verify/:code",(req,res)=>{const c=one("SELECT c.*,u.name student FROM certificates c JOIN users u ON u.id=c.user_id WHERE certificate_code=?",req.params.code);if(!c)return res.status(404).json({valid:false});res.json({valid:true,certificate:c});});
app.get("/api/analytics",auth,(req,res)=>{if(req.user.role==="student")return res.json({lessons:one("SELECT COUNT(*) n FROM lesson_progress WHERE user_id=? AND completed=1",req.user.id).n,exam_attempts:one("SELECT COUNT(*) n FROM exam_attempts WHERE student_id=?",req.user.id).n,average_exam_score:one("SELECT ROUND(AVG(objective_score),1) n FROM exam_attempts WHERE student_id=? AND objective_score IS NOT NULL",req.user.id).n,submissions:one("SELECT COUNT(*) n FROM submissions WHERE student_id=?",req.user.id).n,certificates:one("SELECT COUNT(*) n FROM certificates WHERE user_id=?",req.user.id).n});if(!["lecturer","admin"].includes(req.user.role))return res.status(403).json({error:"You do not have permission for this report."});res.json({users:one("SELECT COUNT(*) n FROM users").n,students:one("SELECT COUNT(*) n FROM users WHERE role='student'").n,lecturers:one("SELECT COUNT(*) n FROM users WHERE role='lecturer'").n,courses:one("SELECT COUNT(*) n FROM courses").n,lessons:one("SELECT COUNT(*) n FROM video_lessons").n,exam_attempts:one("SELECT COUNT(*) n FROM exam_attempts").n,average_exam_score:one("SELECT ROUND(AVG(objective_score),1) n FROM exam_attempts WHERE objective_score IS NOT NULL").n,submissions:one("SELECT COUNT(*) n FROM submissions").n,certificates:one("SELECT COUNT(*) n FROM certificates").n,monthly_signups:many("SELECT strftime('%Y-%m',created_at) month,COUNT(*) count FROM users GROUP BY month ORDER BY month DESC LIMIT 6")})});

// AI adapter: configure AI_API_URL and AI_API_KEY for a compatible chat-completions endpoint.
app.post("/api/ai/chat",auth,async(req,res)=>{
  const {message,history=[]}=req.body;
  if(!message?.trim())return res.status(400).json({error:"Enter a question first."});
  if(!process.env.AI_API_URL||!process.env.AI_API_KEY)
    return res.json({reply:"The AI Study Assistant is ready to connect. Add AI_API_URL and AI_API_KEY to the server .env file to enable live AI responses. Meanwhile, try asking a lecturer or using the library and course resources. I can help you learn concepts, plan revision and practise—not complete graded work dishonestly."});
  try{
    const response=await fetch(process.env.AI_API_URL,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+process.env.AI_API_KEY},
      body:JSON.stringify({model:process.env.AI_MODEL||"gpt-4o-mini",messages:[{role:"system",content:"You are EduSphere Study Assistant. Teach concepts clearly, encourage academic integrity, and do not produce deceptive work for submission."},...history.slice(-8),{role:"user",content:message}]})});
    const data=await response.json();
    res.json({reply:data.choices?.[0]?.message?.content||"I couldn't generate a response. Please try again."});
  }catch(e){res.status(502).json({error:"AI service is temporarily unavailable."});}
});

app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.use((err,req,res,next)=>{
  console.error(err.message);
  res.status(400).json({error:err.message||"Request failed."});
});
app.listen(PORT,()=>console.log(`EduSphere running at http://localhost:${PORT}`));
