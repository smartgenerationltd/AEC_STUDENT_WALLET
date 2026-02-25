# EAC Student Pay MVP

A cross-border fintech application designed for students and parents in the East African Community (EAC).

## Core Features

- **Smart Savings**: Create and track education-focused savings goals.
- **AI Financial Coach**: Get advice on financial literacy and exam preparation using Google Gemini.
- **Cross-Border Transfers**: Send money between Rwanda, Kenya, Uganda, Tanzania, Burundi, and South Sudan.
- **Mobile Money Integration**: Mocked flows for regional providers like MTN, Airtel, and M-Pesa.
- **Real-time Activity**: Track all transactions and savings progress.

## Tech Stack

- **Frontend**: React, Tailwind CSS, Lucide Icons, Recharts, Motion.
- **Backend**: Node.js (Express), SQLite (Better-SQLite3).
- **AI**: Google Gemini API (@google/genai).

## Setup & Testing

1. The application starts automatically in the AI Studio environment.
2. The backend uses a local SQLite database (`eac_pay.db`).
3. Initial seed data is provided for a mock user "John Doe".
4. To test the AI Coach, navigate to the "AI Coach" tab and ask questions like "How can I save for my university tuition?" or "Give me exam prep tips for KCSE."
5. To test transfers, use the "Transfer" button on the dashboard.

## Note on Environment
This is a web-based MVP designed with a mobile-first approach. In a production scenario, this would be deployed as a PWA or wrapped in a native container (like Capacitor or Flutter) for mobile distribution.
