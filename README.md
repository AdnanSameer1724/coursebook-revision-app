# CourseBook Revision App

A comprehensive web application designed to help school students revise from their coursebooks using AI-powered features. This app provides PDF management, quiz generation, AI chat assistance, and progress tracking in a single platform.

## 🚀 Features

### ✅ Must-Have Features (Completed)

1. **Source Selector**
   - Upload your own PDF coursebooks
   - Select from uploaded PDFs
   - Sample NCERT Physics textbooks included

2. **PDF Viewer**
   - Display PDFs alongside other features
   - Zoom controls and navigation
   - Download functionality

3. **Quiz Generator Engine**
   - Generate Multiple Choice Questions (MCQs)
   - Generate Short Answer Questions (SAQs) 
   - Generate Long Answer Questions (LAQs)
   - Automatic scoring and explanations
   - Option to generate new question sets

4. **Progress Tracking**
   - Track quiz scores and performance
   - Identify strengths and weaknesses
   - Dashboard with learning analytics
   - Recent activity tracking

### ✅ Nice-to-Have Features (Completed)

1. **Chat UI (ChatGPT-inspired)**
   - Left drawer with chat history
   - Main chat window with message threading
   - Clean, responsive design
   - Virtual teaching assistant

2. **RAG Answers with Citations**
   - PDF content ingestion and chunking
   - Context-aware responses
   - Page number citations
   - Source text quoting

3. **Responsive Design**
   - Mobile-friendly interface
   - Adaptive layout for all screen sizes
   - Modern, educational-themed UI

## 🛠️ Technology Stack

### Frontend
- **Framework**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **State Management**: React Hooks

### Backend
- **Runtime**: Node.js with Express
- **Database**: MongoDB with Mongoose
- **File Upload**: Multer
- **PDF Processing**: PDF-parse
- **AI Integration**: OpenAI API

### Development Tools
- **Package Manager**: npm
- **Process Manager**: Nodemon
- **API Testing**: Built-in health endpoints

## 📋 Prerequisites

Before running this application, ensure you have:

- Node.js (v18 or higher)
- MongoDB (Local installation or MongoDB Atlas account)
- OpenAI API key (optional, for enhanced AI features)

## 🚀 Installation & Setup

### Method 1: Quick Start (Recommended)

1. **Clone and Install**
   ```bash
   # Clone the repository
   git clone <repository-url>
   cd coursebook-revision-app

   # Install root dependencies
   npm install

   # Install client dependencies
   cd client && npm install && cd ..

   # Install server dependencies
   cd server && npm install && cd ..

   Environment Setup

Create server/.env:

env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/coursebook_revision
OPENAI_API_KEY=your_openai_api_key_here
NODE_ENV=development
Create client/.env.local:

env
NEXT_PUBLIC_API_URL=http://localhost:5000/api

Run the Application

bash
# Start both client and server
npm run dev

Access the Application

Frontend: http://localhost:3000

Backend API: http://localhost:5000/api

Health Check: http://localhost:5000/api/health

Development Setup
For development with separate terminals:

bash
# Terminal 1 - Backend Server
cd server
npm run dev

# Terminal 2 - Frontend Client  
cd client
npm run dev


🏗️ How We Built This Project
Development Approach
We followed an aggressive LLM-assisted development strategy to move quickly while maintaining code quality. The project was built in structured phases:

Phase 1: Foundation Setup
Project structure initialization

Next.js and Express setup

Basic routing and component structure

Development environment configuration

Phase 2: Core Features Implementation
PDF Management System

Multer for file uploads

PDF text extraction and chunking

MongoDB storage with proper schemas

Quiz Engine

OpenAI integration for question generation

Multiple question type support

Scoring system with explanations

Chat Interface

Real-time messaging system

Session management

RAG implementation for context-aware responses

Phase 3: UI/UX Enhancement
Tailwind CSS styling implementation

Responsive design patterns

Educational-themed color scheme

Interactive components with smooth animations

Phase 4: Integration & Polish
Client-server API integration

Error handling and validation

Performance optimization

Deployment preparation

📁 Project Structure
text
coursebook-revision-app/
├── client/                 # Next.js frontend
│   ├── src/app/           # App router pages
│   ├── src/components/    # React components
│   └── configuration files
├── server/                # Express backend
│   ├── routes/           # API endpoints
│   ├── services/         # Business logic
│   ├── models/           # MongoDB schemas
│   └── uploads/          # PDF storage
└── root configuration files
✅ What's Done
Frontend (100%)
Responsive tab-based navigation

PDF upload with drag & drop

PDF viewer with zoom controls

Quiz interface with multiple question types

Chat interface with message history

Progress dashboard with analytics

Modern UI with Tailwind CSS

TypeScript implementation

Backend (100%)
RESTful API architecture

PDF processing and text extraction

Quiz generation with OpenAI

Chat system with RAG

MongoDB integration

File upload management

Error handling and validation

Database (100%)
PDF document storage

Quiz attempt tracking

Chat session management

User progress analytics

⚠️ What's Missing / Future Enhancements
Core Features
User authentication system

Multi-user support with roles

Advanced PDF annotation tools

Export quiz results as PDF

AI Enhancements
Fine-tuned models for educational content

Advanced RAG with vector embeddings

Personalized learning recommendations

Speech-to-text for answers

Technical Improvements
Comprehensive test suite

API rate limiting

Advanced caching strategies

Production deployment configuration

Additional Features
YouTube video recommendations

Collaborative learning features

Mobile app version

Offline functionality

🤖 LLM Tools Usage
Development Assistance
We aggressively used LLM tools throughout development for:

Code Generation & Acceleration

Initial project structure setup

Component templates and boilerplate

API route implementations

Database model schemas

Problem Solving

Dependency conflict resolution

PDF.js configuration issues

MongoDB connection troubleshooting

TypeScript type definitions

Documentation

README.md creation and structuring

Code comments and explanations

API documentation outlines

UI/UX Design

Tailwind CSS class recommendations

Responsive design patterns

Color scheme suggestions

Component layout optimization

Specific LLM Contributions
Architecture Planning: Project structure and technology stack decisions

Code Review: Identifying potential issues and improvements

Debugging Assistance: Solving specific technical challenges

Documentation: Generating comprehensive project documentation

🎯 Key Learning Outcomes
This project demonstrates:

Full-stack development with modern technologies

AI integration in educational applications

Database design and management

Responsive web design principles

API development and integration

Project planning and execution

🤝 Contributing
We welcome contributions! Please feel free to:

Report bugs and issues

Suggest new features

Submit pull requests

Improve documentation

📄 License
This project is developed for educational purposes as part of an assignment.

Support
For technical support or questions:

Check the health endpoint: GET /api/health

Verify MongoDB connection

Ensure environment variables are set

Check browser console for frontend errors

Built with ❤️ for modern education