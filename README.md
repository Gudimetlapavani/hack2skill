# PulsePoint AI Emergency Platform

Real-time emergency workflow demo with premium UI, Firebase backend, and Gemini-powered severity analysis.

## Stack
- Frontend: React + TypeScript + Framer Motion + i18next
- Backend: Firebase Authentication, Firestore, Realtime DB, Cloud Functions
- AI: Gemini (`analyzeEmergency` cloud function)
- Notifications: Realtime alert broadcast (`broadcastIncident` in RTDB + logs)

## Process Flow (Implemented)
1. Guest presses SOS or submits text
2. Payload reaches cloud function + Firebase
3. Gemini classifies severity (low/medium/high) and actions
4. Priority score is calculated
5. Incident appears in admin dashboard in real-time
6. Staff accepts/escalates and status updates stream live

## Firestore Schema
- `incidents/{incidentId}`
  - `message: string`
  - `severity: low|medium|high`
  - `priorityScore: number`
  - `status: new|accepted|en-route|resolved`
  - `location: { lat, lng, label }`
  - `timeline: [{ at, title, by }]`
  - `recommendedActions: string[]`
  - `anomalyDetected: boolean`
  - `createdAt`, `updatedAt`
- `logs/{logId}`
  - `incidentId`, `event`, `severity`, `at`

## Architecture Diagram
```mermaid
flowchart LR
  A[Guest App UI] --> B[Firebase Firestore]
  A --> C[Cloud Function: analyzeEmergency]
  C --> D[Gemini API]
  C --> B
  B --> E[Admin Dashboard]
  C --> F[Cloud Function: broadcastIncident]
  F --> G[Firebase Realtime DB alerts]
  G --> E
  E --> B
```

## Setup
1. Install dependencies:
   - `npm install`
   - `cd functions && npm install`
2. Configure environment:
   - Copy `.env.example` to `.env` and fill Firebase web config
   - Copy `functions/.env.example` to `functions/.env` and set `GEMINI_API_KEY`
3. Set project id in `.firebaserc`
4. Authenticate + deploy services:
   - `firebase login`
   - `npm run build`
   - `cd functions && npm run build`

## Run Local Demo
- Frontend: `npm run dev`
- Functions emulator: `cd functions && npm run serve`

## Deploy
1. Build app: `npm run build`
2. Build functions: `cd functions && npm run build`
3. Deploy hosting + functions:
   - `firebase deploy --only hosting,functions,firestore,database`

## 3-minute Demo Script
1. Open Home -> hit SOS
2. Show AI-classified severity and recommended actions in dashboard
3. Accept incident and move to `en-route`
4. Open Notification panel to show live updates
5. Toggle language/theme and show offline queue mode

## Differentiators Included
- Smart priority ranking score
- Predictive suggestion text on home screen
- Offline emergency queue fallback
- English + Hindi toggle
- Incident timeline data model for visualization
- Glassmorphism/neumorphism-inspired UI
