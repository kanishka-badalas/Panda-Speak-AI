# 🐼 PandaSpeak AI

An AI-powered, gamified English communication learning platform designed for Indian learners, inspired by Duolingo's dark aesthetic and featuring **Bao**, an original cute animated panda mascot.

---

## 🌟 Key Features

### 1. 🎋 Hinglish-First Language & Voice Architecture
* **Roman Hindi Script by Default**: All Hindi words, prompts, and feedback are presented exclusively in **Roman Hindi script** (no Devanagari by default).
* **Standard English Spelling**: All English words, terms, and model sentences follow standard English spelling.
* **Natural Code-Switching**: Bao effortlessly switches between Roman Hindi for emotional connection, comfort, and grammar explanations, and crisp English for actual communication targets.
* **High-Quality Indian English & Hindi Neural Voices**: Built-in voice engine auto-selects native Indian English (`en-IN`) voices (Neerja, Ravi, Heera) to ensure accurate phonetics without robotic accents.
* **Karaoke-Style Text Synchronization**: While Bao speaks, the currently pronounced word glows on screen in real time.
* **3-Way Language Mode**: Seamlessly switch between **Hinglish (Default)**, **Pure English**, and **Hindi**.

### 2. 🤖 AI Conversation Practice & Roleplays
* **Scenarios**:
  * 💼 Software Developer Job Interview
  * ☕ Ordering at a Metro Café (The Bamboo Roast)
  * ✈️ Hotel Check-in & Travel Inquiries
  * 💬 Casual Chit-Chat & Daily Routine with Bao
* **Real-Time Coaching**:
  * **Grammar Slip Detection**: Identifies slips like *"I am agree"*, *"did not went"*, *"myself Rohan"* and provides constructive Roman Hindi explanations.
  * **"Better Way to Say This"**: Suggests native idiomatic alternatives.
  * **Vocabulary Spotlight**: Highlights useful words with Roman Hindi definitions and example sentences.
* **Dual Engine**: Connects to **Google Gemini Flash** via `GEMINI_API_KEY` in `.env`, and includes an **intelligent built-in conversational engine** so it functions seamlessly offline or without an API key!

### 3. 🎙️ Pronunciation Clinic & Phonetic Scorer
* **Indian English Specific Drills**:
  * `/w/` vs `/v/` lip shape mastery (*Water* vs *Very*)
  * `/th/` dental sound (*Think* vs *Tink*)
  * `/s/` vs `/sh/` separation (*She showed special skills*)
  * Silent letters (*Doubt, Receipt, Subtle*)
  * Executive Business Diction
* **Real-time Color Breakdown**:
  * 🟩 **Green**: Correctly pronounced
  * 🟨 **Yellow**: Minor nuance / accent drift
  * 🟥 **Red**: Needs practice or omitted
* Displays pronunciation accuracy percentage and awards bonus XP.

### 4. 🎮 Duolingo-Inspired Gamification
* **Bao The Panda**: Vector-animated mascot with responsive emotional states: `idle`, `happy`, `encouraging` (holding bamboo), `thinking`, `celebrating` (confetti sparkles), and `listening` (DJ headphones).
* **Tactile 3D Buttons**: Duolingo-style push-down buttons (`border-b-4`, spring physics).
* **Daily Streaks**: Flame counter 🔥 with streak protection.
* **XP & Player Levels**: Earn XP from lessons (+20 XP), pronunciation practice (+15 XP), and roleplays (+10 XP).
* **Hearts & Gems**: 5 max hearts; refill hearts using earned gems.
* **PandaSpeak Leagues**: Bronze, Silver, Gold, and Diamond tiers.

---

## 🚀 Quick Start

### Option 1: Double-Click Start (Windows)
Double-click `start.bat` in this folder. It will:
1. Load the self-contained portable Node.js runtime.
2. Launch the full-stack server on `http://localhost:3001`.
3. Open your browser directly to the app.

### Option 2: Running from Terminal
```powershell
# In PowerShell:
$env:PATH = "C:\Panda speak AI\.tools\node-v20.18.1-win-x64;" + $env:PATH

# Start the full-stack application:
npm start

# Or run in development mode with hot-reloading:
npm run dev
```

---

## 🔑 Gemini AI API Key (Optional)
To enable dynamic live Gemini AI conversation responses:
1. Open `.env` in the root folder.
2. Add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=AIzaSy...your_gemini_api_key...
   ```
3. Restart the server.

*(Note: Even without a key, PandaSpeak AI comes with a built-in intelligent contextual engine for all scenarios!)*

---

## 📂 Project Directory Structure

```text
Panda speak AI/
├── .tools/                     # Self-contained portable Node.js LTS runtime
├── server/
│   ├── data/
│   │   └── database.json       # Persistent database (Users, Streaks, Progress, Chat History)
│   ├── ai.ts                   # Gemini API client & intelligent Hinglish fallback engine
│   ├── curriculum.ts           # Units, lessons, and interactive exercises
│   ├── db.ts                   # Database manager with atomic persistence
│   ├── pronunciation.ts        # Levenshtein phoneme comparison engine
│   └── index.ts                # Express API server & static asset host
├── src/
│   ├── components/
│   │   ├── mascot/
│   │   │   └── PandaMascot.tsx # Animated SVG "Bao the Panda" with emotion states
│   │   ├── navigation/
│   │   │   ├── Sidebar.tsx     # Desktop & mobile navigation
│   │   │   └── TopNav.tsx      # Streaks, Gems, Hearts, Language Switcher
│   │   └── ui/
│   │       ├── Button.tsx      # Tactile 3D Duolingo buttons
│   │       └── ProgressBar.tsx # Glossy progress indicator
│   ├── lib/
│   │   └── voice.ts            # Indian English neural TTS & Speech Recognition
│   ├── pages/
│   │   ├── DashboardPage.tsx   # Duolingo-style curved learning trail
│   │   ├── LessonModal.tsx     # Interactive exercise runner with sound & confetti
│   │   ├── ConversationPage.tsx# AI voice & text roleplay room with karaoke sync
│   │   ├── PronunciationPage.tsx# Speech lab with color-coded feedback
│   │   ├── LeaderboardPage.tsx # Weekly leagues & global rankings
│   │   ├── ProfilePage.tsx     # Player stats & settings
│   │   └── AuthModal.tsx       # 1-click guest login & account registration
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── start.bat                   # One-click Windows launcher
└── package.json
```

