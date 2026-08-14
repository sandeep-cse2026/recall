# AI Notes App

A minimal, aesthetically crafted Markdown note-taking web application with AI Copilot, RAG knowledge base search, Mermaid architecture diagrams, interactive Study Mode with flashcards and quizzes, live preview, Firebase Cloud sync, and **OpenAI-Compatible AI Provider Support (NVIDIA NIM, OpenRouter, Groq, Ollama, OpenAI)**.

---

## 🤖 AI Provider & Model Configuration

This app is built to work seamlessly with **any OpenAI-compatible API**, with native presets optimized for **NVIDIA NIM (Free Endpoints)**, **OpenRouter**, **Groq**, **Ollama**, and **OpenAI**.

### 1. In-App Settings UI (Preview & Local Testing)
You can configure your provider and test models directly in the app:
1. Click the **Settings** icon (or press `Cmd/Ctrl + ,`).
2. Go to the **AI & Models (NVIDIA NIM / OpenAI)** tab.
3. Select your provider preset (e.g. **NVIDIA NIM (Free Endpoints)**).
4. Paste your **API Key** (e.g., `nvapi-...`).
5. Click **Test Connection & Fetch Models** — it dynamically queries `/v1/models` to pull all available models into the dropdowns.
6. Choose your preferred models for **Chat/Copilot**, **Auto-Tagging/Metadata**, **Code Assistant**, and **Embeddings**.

*Note: Keys entered in the Settings UI are saved securely in your browser's local storage and take effect immediately without restarting the server.*

### 2. Environment Variables (.env)
You can also configure provider defaults via `.env`:
```env
# NVIDIA NIM (Default)
AI_BASE_URL=https://integrate.api.nvidia.com/v1
AI_API_KEY=nvapi-your_actual_nvidia_nim_key

# Optional Model Overrides
AI_MODEL_CHAT=meta/llama-3.3-70b-instruct
AI_MODEL_FAST=meta/llama-3.1-8b-instruct
AI_MODEL_CODE=qwen/qwen2.5-coder-32b-instruct
AI_MODEL_EMBEDDING=nvidia/nv-embedqa-e5-v5
```

---

## 🚀 Quick Start with Docker (Recommended)

### 1. Configure Environment
Create a `.env` file from the template:
```bash
cp .env.example .env
# Edit .env and set AI_API_KEY (or NVIDIA_API_KEY)
```

### 2. Run with Docker Compose
```bash
docker compose up --build
```
Your application will be live at **`http://localhost:3000`**.

To run in background mode:
```bash
docker compose up -d --build
```
To stop the container:
```bash
docker compose down
```

---

## 💻 Running Locally with Node.js

### 1. Installation
```bash
npm install
```

### 2. Start Dev Server
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 3. Production Build & Start
```bash
npm run build
npm start
```

---

## 🔒 Firebase & Cloud Sync Configuration

The client-side Firebase configuration is located in `firebase-applet-config.json`.
- Cloud Firestore and Firebase Auth work automatically across browsers.
- If you deploy to a custom domain (e.g., `https://mynotes.example.com`), make sure to add that domain to **Firebase Console → Authentication → Settings → Authorized domains**.
