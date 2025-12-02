# 📁 Google Drive File Upload API — Node.js + Express + OAuth2

This project enables secure file upload, view, and delete operations on **Google Drive** using OAuth2 authentication and the Google Drive API.

✔ Upload files to a specific Drive folder
✔ Private file access only to allowed users
✔ Token-based authentication with automatic renewal
✔ Supports Postman for API testing

---

## 🏗 Tech Stack

| Component         | Technology            |
| ----------------- | --------------------- |
| Backend           | Node.js + Express     |
| Upload Handling   | Multer                |
| Google API Client | googleapis            |
| Auth Storage      | Local JSON token      |
| Platform          | Google Cloud Platform |

---

## 🚀 Getting Started

### 1️⃣ Clone Repository

```sh
git clone https://github.com/your-repo/gdrive-api.git
cd gdrive-api
```

---

### 2️⃣ Install Dependencies

```sh
npm install
```

---

### 3️⃣ Google Cloud Setup

#### Step A — Create Project

Go to: [https://console.cloud.google.com](https://console.cloud.google.com)
➡ Create new project (Example: `drive-api-testing`)

#### Step B — Enable API

Menu → **APIs & Services → Library**
Search: **Google Drive API** → Enable

#### Step C — OAuth Consent Screen

Menu → **OAuth Consent Screen**

- User Type → **External**
- Add yourself to **Test Users**
- Save & continue

#### Step D — Create OAuth Credentials

Menu → **Credentials → Create Credentials → OAuth Client ID**

- Application Type: **Web Application**
- Authorized redirect URIs:

```
http://localhost:3000/oauth2callback
```

➡ Download file → rename to:

```
oauth-client.json
```

➡ Move to project root folder

---

### 4️⃣ Create Google Drive Folder

- Create folder → Right Click → Get link
- Copy folder ID → update `index.js`

```js
const DRIVE_FOLDER_ID = "YOUR_FOLDER_ID_HERE";
```

---

### 5️⃣ Run Server

```sh
npm start
```

or (for nodemon)

```sh
npm run dev
```

Server running:

```
http://localhost:3000
```

---

## 🔐 Authentication Workflow

1️⃣ Open browser:

```
http://localhost:3000/login
```

2️⃣ Sign in with Google → Approve access

3️⃣ Token saved → `oauth-token.json`

Now API is authorized ✔

---

## 📡 API Endpoints

### 📤 Upload File to Drive

**POST**

```
http://localhost:3000/upload
```

Postman:

- Body → form-data
- Key: `image`
- Type: `File` → choose file

Response:

```json
{
  "success": true,
  "file": {
    "id": "1abcxyz",
    "name": "example.png",
    "webViewLink": "...",
    "webContentLink": "..."
  }
}
```

---

### 🔎 Get File Metadata

**GET**

```
http://localhost:3000/file/:id
```

---

### 🗑 Delete File

**DELETE**

```
http://localhost:3000/file/:id
```

---

## 🔒 File Access Control

By default → Private Only
Allowed user example:

```js
await drive.permissions.create({
  fileId: uploadedFile.data.id,
  requestBody: {
    role: "reader",
    type: "user",
    emailAddress: "example@gmail.com",
  },
});
```

| User        | Can Access?       |
| ----------- | ----------------- |
| Added user  | ✔                 |
| Owner       | ✔                 |
| Anyone else | ❌ Request access |

---

## 🛠 Environment & Files

| File                | Purpose                      |
| ------------------- | ---------------------------- |
| `oauth-client.json` | OAuth App credentials        |
| `oauth-token.json`  | Saved access + refresh token |
| `uploads/`          | Temp file storage            |
| `index.js`          | Main API server              |

---

## ❌ Do Not Commit These Files!

Update `.gitignore`:

```
node_modules
oauth-client.json
oauth-token.json
uploads
```

---

## 🐞 Troubleshooting Guide

| Error Message             | Reason                     | Fix                           |
| ------------------------- | -------------------------- | ----------------------------- |
| Missing oauth-client.json | Credentials not downloaded | Download & place in root      |
| Not authenticated         | Token missing              | Visit `/login`                |
| 400 redirect_uri mismatch | Wrong redirect URL         | Update in GCP credentials     |
| Unauthorized file access  | Public perm removed        | Add specific user permissions |

---

## 📌 Future Improvements

✔ Admin panel to manage file permissions
✔ Deploy on Render / Vercel
