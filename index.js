import express from "express";
import multer from "multer";
import { google } from "googleapis";
import fs from "fs";

const app = express();
const upload = multer({ dest: "uploads/" });

const PORT = 3000;

// --- FILE PATHS ---
const CREDENTIALS_PATH = "./oauth-client.json"; // Web application client JSON from GCP
const TOKEN_PATH = "./oauth-token.json"; // Will be created after login

// --- READ WEB CLIENT CREDENTIALS ---
if (!fs.existsSync(CREDENTIALS_PATH)) {
  console.error("❌ Missing oauth-client.json in project root.");
  console.error(
    "Download your Web application client JSON from Google Cloud and rename it to oauth-client.json."
  );
  process.exit(1);
}

const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, "utf-8"));
const { client_id, client_secret, redirect_uris } = credentials.web;

// This must match the redirect URI set in GCP
const REDIRECT_URI = "http://localhost:3000/oauth2callback";

const oauth2Client = new google.auth.OAuth2(
  client_id,
  client_secret,
  REDIRECT_URI
);

const SCOPES = ["https://www.googleapis.com/auth/drive.file"];

// Your Google Drive folder ID (where files will be uploaded)
const DRIVE_FOLDER_ID = "1c_jXam8NPVXxgf1np5unuAsRuz4JDU8C";

// Helper: get Drive client (after login)
function getDriveClient() {
  if (!fs.existsSync(TOKEN_PATH)) {
    throw new Error(
      "Not authenticated. Open http://localhost:3000/login first."
    );
  }
  const tokens = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf-8"));
  oauth2Client.setCredentials(tokens);
  return google.drive({ version: "v3", auth: oauth2Client });
}

// ---------- ROUTES ----------

// 1) Start OAuth login (open in browser)
app.get("/login", (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
  });
  res.redirect(url);
});

// 2) Google redirects here with ?code=...
app.get("/oauth2callback", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send("Missing 'code' query parameter");

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
    res.send(
      "✅ Google authentication successful. Now you can use POST /upload in Postman."
    );
  } catch (err) {
    console.error("Error exchanging code for token:", err.message);
    res.status(500).send("❌ Authentication failed: " + err.message);
  }
});

// 3) Upload file to Google Drive
//    POST /upload  (form-data: key=image, type=File)
// Bulk Image Upload - No Field Name Restriction
app.post("/upload", upload.any(), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files uploaded" });
    }

    const drive = getDriveClient();
    const uploadedFiles = [];

    for (const file of req.files) {
      const fileMetadata = {
        name: file.originalname,
        parents: [DRIVE_FOLDER_ID],
      };

      const media = {
        mimeType: file.mimetype,
        body: fs.createReadStream(file.path),
      };

      const uploadedFile = await drive.files.create({
        requestBody: fileMetadata,
        media,
        fields: "id, name, webViewLink, webContentLink",
      });

      // Permission only following email
      await drive.permissions.create({
        fileId: uploadedFile.data.id,
        requestBody: {
          role: "reader",
          type: "user",
          emailAddress: "cdo.jas.digicrafttek@gmail.com",
        },
      });

      // Push uploaded file data to list
      uploadedFiles.push(uploadedFile.data);

      fs.unlinkSync(file.path); // remove local file
    }

    res.json({
      success: true,
      count: uploadedFiles.length,
      files: uploadedFiles,
      message: "Bulk image upload successful ✔",
    });
  } catch (error) {
    console.error("Upload error:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// 4) Get file info
app.get("/file/:id", async (req, res) => {
  try {
    const drive = getDriveClient();
    const { data } = await drive.files.get({
      fileId: req.params.id,
      fields: "id, name, webViewLink, webContentLink",
    });
    res.json({ success: true, file: data });
  } catch (err) {
    console.error("Get file error:", err.message);
    res.status(404).json({ error: "File not found" });
  }
});

// 5) Delete file
app.delete("/file/:id", async (req, res) => {
  try {
    const drive = getDriveClient();
    await drive.files.delete({ fileId: req.params.id });
    res.json({ success: true, message: "File deleted successfully" });
  } catch (err) {
    console.error("Delete file error:", err.message);
    res.status(500).json({ error: "Delete failed" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running → http://localhost:${PORT}`);
  console.log("First time? Open http://localhost:3000/login in your browser.");
});
