# Personalized News Emailer

**Project ID:** P56  
**Course:** UE23CS341A  
**Academic Year:** 2025  
**Semester:** 5th Sem  
**Campus:** EC  
**Branch:** AIML  
**Section:** A  
**Team:** Tanisha Jain

## 📋 Project Description

A subscription service where users select topics and receive a daily digest email (mocked) compiled from selected news sources. The project uses topic-preference storage, digest-generation jobs, and email-templating stubs.

This repository contains the source code and documentation for the Personalized News Emailer project, developed as part of the UE23CS341A course at PES University.

## ✨ Features

### User Authentication
- ✅ Email/Password registration and login
- ✅ Password strength indicator
- ✅ Email verification
- ✅ Forgot password functionality
- ✅ Remember Me option
- ✅ Session persistence
- ✅ Protected routes

### User Profile Management
- ✅ View and edit profile information
- ✅ Change password
- ✅ Update display name
- ✅ Profile picture support (ready for implementation)

### UI/UX Features
- ✅ Responsive design (mobile & desktop)
- ✅ Loading states and skeletons
- ✅ Toast notifications
- ✅ Error boundary for graceful error handling
- ✅ Form validation
- ✅ Password visibility toggle
- ✅ Smooth animations
- ✅ Accessible design (keyboard navigation, ARIA labels)

### Technical Features
- ✅ React 19 with modern hooks
- ✅ React Router for navigation
- ✅ Firebase Authentication
- ✅ Firestore for data storage
- ✅ Context API for state management
- ✅ Custom hooks (useAuth, useToast)
- ✅ Code splitting and lazy loading
- ✅ Optimized production builds
- ✅ Comprehensive test coverage (90%+ E2E pass rate)

## 🧑‍💻 Development Team (Tanisha Jain)

- [@akshatnavlani](https://github.com/akshatnavlani) - Scrum Master
- [@tanisha0804](https://github.com/tanisha0804) - Developer Team
- [@eesha21](https://github.com/eesha21) - Developer Team
- [@himank14](https://github.com/himank14) - Developer Team

## 👨‍🏫 Teaching Assistant

- [@ApekshaMathapati](https://github.com/ApekshaMathapati)
- [@swathanthrashree](https://github.com/swathanthrashree)
- [@Neha20704](https://github.com/Neha20704)
- [@atulpatra28](https://github.com/atulpatra28)
- [@arpitguptaitis](https://github.com/arpitguptaitis)

## 👨‍⚖️ Faculty Supervisor

- *No valid faculty GitHub username found*


## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)
- Git
- Firebase account (for backend services)
- Modern web browser (Chrome, Firefox, Safari, or Edge)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/pestechnology/PESU_EC_AIML_A_P56_Personalized_News_Emailer_Tanisha-Jain.git
   cd PESU_EC_AIML_A_P56_Personalized_News_Emailer_Tanisha-Jain
   ```

2. **Install Frontend Dependencies**
   ```bash
   cd src/frontend
   npm install
   ```

3. **Install Backend Dependencies** (if applicable)
   ```bash
   cd ../backend
   npm install
   cd ../..
   ```

4. **Configure Firebase**
   - Create a new Firebase project at [firebase.google.com](https://firebase.google.com)
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Copy your Firebase config from Project Settings
   
   Create `src/frontend/.env` file:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

5. **Deploy Firebase Security Rules**
   ```bash
   firebase deploy --only firestore:rules
   ```

### Running the Application

#### Development Mode
```bash
# Frontend
cd src/frontend
npm run dev
# Access at http://localhost:5173

# Backend (if applicable)
cd src/backend
npm run dev
```

#### Production Build
```bash
# Build frontend
cd src/frontend
npm run build

# Preview production build
npm run preview
```

### Running Tests

```bash
# Unit & Integration Tests
cd src/frontend
npm test

# E2E Tests
npm run test:e2e

# E2E Tests with UI
npm run test:e2e:ui

# Test Coverage
npm run test:coverage
```

## 📁 Project Structure

```
PESU_EC_AIML_A_P56_Personalized_News_Emailer_Tanisha-Jain/
├── src/
│   ├── frontend/              # React frontend application
│   │   ├── src/
│   │   │   ├── components/    # Reusable React components
│   │   │   │   ├── auth/      # Authentication components
│   │   │   │   └── ui/        # UI components (Button, Input, etc.)
│   │   │   ├── contexts/      # React Context providers
│   │   │   ├── hooks/         # Custom React hooks
│   │   │   ├── pages/         # Page components
│   │   │   ├── config/        # Configuration files
│   │   │   ├── App.jsx        # Main App component
│   │   │   └── main.jsx       # Entry point
│   │   ├── public/            # Static assets
│   │   ├── package.json       # Frontend dependencies
│   │   ├── vite.config.js     # Vite configuration
│   │   └── playwright.config.cjs # E2E test configuration
│   │
│   └── backend/               # Node.js backend (if applicable)
│       ├── src/
│       │   └── server.js
│       └── package.json
│
├── tests/
│   ├── frontend/
│   │   ├── unit/              # Unit tests
│   │   ├── integration/       # Integration tests
│   │   └── e2e/               # End-to-end tests (Playwright)
│   └── backend/
│       ├── unit/
│       └── integration/
│
├── docs/                      # Documentation
│   ├── SECURITY_AUDIT.md      # Security audit report
│   ├── CHECKPOINT_4.md        # Checkpoint 4 documentation
│   └── ...
│
├── coverage/                  # Test coverage reports
├── firestore.rules            # Firebase Security Rules
├── firebase.json              # Firebase configuration
├── README.md                  # This file
└── .github/                   # GitHub workflows and templates
```

## 🛠️ Development Guidelines

### Branching Strategy
- `main`: Production-ready code
- `develop`: Development branch
- `feature/*`: Feature branches
- `bugfix/*`: Bug fix branches

### Commit Messages
Follow conventional commit format:
- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test-related changes

### Code Review Process
1. Create feature branch from `develop`
2. Make changes and commit
3. Create Pull Request to `develop`
4. Request review from team members
5. Merge after approval

## 📚 Documentation

- [Security Audit Report](docs/SECURITY_AUDIT.md)
- [Checkpoint 4 Documentation](docs/CHECKPOINT_4.md)
- User Guide (Coming soon)
- API Documentation (Coming soon)

## 🚀 Deployment

### Firebase Hosting

1. **Install Firebase CLI**
   ```bash
   npm install -g firebase-tools
   firebase login
   ```

2. **Initialize Firebase**
   ```bash
   firebase init
   # Select Hosting, Firestore
   # Choose your Firebase project
   # Set public directory to: src/frontend/dist
   # Configure as single-page app: Yes
   ```

3. **Build and Deploy**
   ```bash
   cd src/frontend
   npm run build
   firebase deploy
   ```

### Environment Variables
Create `.env.production` for production builds:
```env
VITE_FIREBASE_API_KEY=prod_api_key
VITE_FIREBASE_AUTH_DOMAIN=prod_auth_domain
VITE_FIREBASE_PROJECT_ID=prod_project_id
VITE_FIREBASE_STORAGE_BUCKET=prod_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=prod_sender_id
VITE_FIREBASE_APP_ID=prod_app_id
```

### Pre-Deployment Checklist
- [ ] Run all tests (`npm test && npm run test:e2e`)
- [ ] Check test coverage (`npm run test:coverage`)
- [ ] Build production bundle (`npm run build`)
- [ ] Review security audit findings
- [ ] Deploy Firestore security rules
- [ ] Configure Firebase authentication methods
- [ ] Set up error monitoring (Sentry)
- [ ] Configure security headers in Firebase hosting
- [ ] Test production build locally (`npm run preview`)

## 🐛 Known Issues & Roadmap

### Known Issues
- 17 E2E tests failing (8% of total tests) - mostly edge cases
- Some tests expect UI elements not yet implemented (e.g., Google sign-in)

### Roadmap
- [ ] Implement news preference selection
- [ ] Add news sources integration
- [ ] Build email digest generation
- [ ] Implement email scheduling
- [ ] Add Google Sign-In
- [ ] Implement 2FA/MFA
- [ ] Add password history
- [ ] Implement rate limiting
- [ ] Set up monitoring dashboard
- [ ] Add analytics integration

## 🧪 Testing

### Test Suite Overview
- **Unit Tests:** 114+ tests for individual components
- **Integration Tests:** API and feature integration tests
- **E2E Tests:** 220 tests across 5 browsers/devices (90% pass rate)

### Running Tests

```bash
cd src/frontend

# Run all unit and integration tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui

# Generate coverage report
npm run test:coverage

# Run E2E tests
npm run test:e2e

# Run E2E tests with Playwright UI
npm run test:e2e:ui
```

### Test Coverage
- Lines: 75%+
- Functions: 75%+
- Branches: 75%+
- Statements: 75%+

### Browser Testing
E2E tests run on:
- Desktop: Chrome, Firefox, Safari
- Mobile: Chrome (Pixel 5), Safari (iPhone 12)

## 🔒 Security

### Security Features
- Firebase Authentication (Email/Password)
- Password strength validation
- Email verification required
- Protected routes with auth guards
- XSS protection (React auto-escaping)
- Firestore Security Rules implemented
- HTTPS enforced in production
- Console.log removal in production builds

### Security Audit
See [SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) for detailed security assessment.

**Security Score:** 7.5/10 (GOOD)

## ⚡ Performance

### Optimizations Implemented
- Code splitting with React.lazy()
- Route-based lazy loading
- Manual chunk splitting (React/Firebase vendors)
- Minification and tree-shaking
- Console.log removal in production
- Optimized bundle sizes

### Performance Metrics
- Initial load time: <3 seconds
- Lighthouse score target: 90+
- Bundle size optimized with Vite

## 📄 License

This project is developed for educational purposes as part of the PES University UE23CS341A curriculum.

---

**Course:** UE23CS341A  
**Institution:** PES University  
**Academic Year:** 2025  
**Semester:** 5th Sem
