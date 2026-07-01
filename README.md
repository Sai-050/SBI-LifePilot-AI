# SBI LifePilot AI

## Project Type
**SBI LifePilot AI** is a modern, AI-powered financial wellness and proactive banking web application. It is built as a single-page application (SPA) with server-side capabilities using the following technologies:
- **Framework**: [Next.js](https://nextjs.org/) (version 15) with React (version 19) and TypeScript
- **Styling**: Tailwind CSS (version 4) for modular styling and responsive design
- **Database/Auth**: Firebase (Authentication and Firestore database)
- **AI Engine**: Google Gemini AI (`@google/generative-ai`) for agentic AI recommendations, pattern detection, and financial insights
- **Charts & Animations**: Recharts for interactive financial graphs and Framer Motion for smooth animations

The platform acts as an agentic advisor that monitors cash flows, tracks life event milestones (such as promotions or vacations), evaluates a granular Financial Wellness Index, and generates tailored wealth recommendations.

---

## How It Is Used

### 1. Prerequisites
Ensure you have the following installed on your machine:
- [Node.js](https://nodejs.org/) (v18.x or later recommended)
- `npm` or another package manager (e.g., `yarn`, `pnpm`)

### 2. Setup Environment Variables
Create a `.env.local` file in the root directory and add your Gemini API key (a default one is already set up in the workspace):
```env
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Installation
Install the project dependencies using `npm`:
```bash
npm install
```

### 4. Running Locally
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

### 5. Building for Production
To build the application:
```bash
npm run build
```
To run the built production application:
```bash
npm run start
```
