# CareConnect – Homecare Appointment Management System

CareConnect is a full-stack MVP for managing homecare appointments between clients, caregivers and administrators.

The application includes a React frontend, an ASP.NET Core 8 Web API backend and a SQLite database using Entity Framework Core. It supports role-based login, user management, appointment management, caregiver availability and basic messaging functionality.

## My Role

This was a group project where I mainly worked on the frontend structure, landing page, admin panel and authentication flow.

My main contributions included:

- Building the main landing page
- Implementing the login page and login flow
- Handling authentication state with localStorage
- Implementing role-based navigation after login
- Connecting the frontend to the ASP.NET Core API using Axios
- Working on admin functionality such as user listing, registration, profile editing and user deletion
- Improving the structure of frontend services and API calls

## Project Overview

CareConnect is designed as a homecare appointment management system where different user roles have access to different parts of the application.

The system includes three main roles:

- Admin
- Client
- Caregiver

After logging in, users are redirected to the correct dashboard based on their role.

## Features

- Role-based login
- Token-based authentication
- Admin dashboard
- User registration
- User list management
- User profile editing
- User deletion
- Client dashboard
- Caregiver dashboard
- Appointment management
- Caregiver availability management
- Messaging functionality
- Database seeding with demo users
- Full-stack frontend/backend integration

## Technologies Used

### Frontend

- React
- TypeScript
- Vite
- Axios
- React Router
- Bootstrap
- Bootstrap Icons
- React Hook Form
- Yup
- React Toastify

### Backend

- ASP.NET Core 8
- Entity Framework Core
- SQLite
- C#
- REST API

### Tools

- Git
- Visual Studio Code
- Node.js
- npm
- PowerShell

## Authentication Flow

The login flow sends user credentials to the backend API.  
When login succeeds, the frontend stores the returned user and token in localStorage, updates the application user state and redirects the user based on role.

Role-based redirects:

| Role | Redirect |
|---|---|
| Admin | `/admin` |
| Client | `/client` |
| Caregiver | `/caregiver/dashboard` |

## Demo Users

The application seeds demo users on startup.

| Role | Email | Password |
|---|---|---|
| Admin | admin@careconnect.no | AdminPass123 |
| Client | client@careconnect.no | ClientPass123 |
| Caregiver | caregiver@careconnect.no | CaregiverPass123 |

## Project Structure

```text
CareConnect_MVP/
├── api/
│   ├── Controllers/
│   ├── DAL/
│   ├── DTOs/
│   ├── Data/
│   ├── Extensions/
│   ├── Migrations/
│   ├── Models/
│   ├── Validation/
│   └── Program.cs
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── App.tsx
│       └── main.tsx
│
├── CareConnect-MVP.sln
├── start-dev.ps1
├── show-versions.js
└── README.md
```

## Installation

Clone the repository:

```bash
git clone https://github.com/KamilBettin/CareConnect_MVP.git
cd CareConnect_MVP
```

## Backend Setup

Navigate to the backend folder:

```bash
cd api
dotnet restore
dotnet run
```

The backend will start locally and expose the API used by the frontend.

## Frontend Setup

Open a new terminal and navigate to the frontend folder:

```bash
cd frontend
npm install
npm run dev
```

The frontend will usually run on:

```text
http://localhost:5173
```

## Running With Script

From the repository root, you can also run:

```powershell
.\start-dev.ps1
```

This starts both the backend and frontend development servers.

## Database

The backend uses SQLite with Entity Framework Core.

The database is automatically migrated and seeded at startup, so manual database setup is not required for normal development.

## API Integration

The frontend communicates with the backend through a shared Axios client.  
The client attaches the Bearer token to authenticated requests and handles expired or invalid sessions.

## Future Improvements

Possible improvements:

- Improve UI consistency across all dashboards
- Add stronger form validation
- Add automated tests for login and admin functionality
- Improve error messages for failed API requests
- Add better loading states
- Add deployment configuration
- Improve accessibility
- Add refresh-token based authentication

## Authors

This was a group project developed by Kamil Bettin, Rena Samantha Record and Hristo Kyosev.

My main responsibility was the landing page, admin panel, authentication flow and frontend/API integration.

Kamil Bettin main responsibility: landing page, admin panel, authentication flow and frontend/API integration.
