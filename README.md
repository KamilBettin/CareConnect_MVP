# CareConnect-MVP

**Project by Group HKR**

**Group Members**

- Kamil Bettin – Studentnr: 385477, Candidatenr: 131
- Rena Samantha Record – Studentnr: 385324, Candidatenr:273
- Hristo Kyosev – Studentnr: 385384, Candidatenr: 223

---

## Description

CareConnect is a homecare appointment management system MVP built with **.NET Core 8 API** and **React**.  
This repository contains the full-stack development of the application, including both backend and frontend components.

---

## Tech Stack Versions

To check the tech stack versions used in this project, run:

```
node show-versions.js
```

````

- **Backend**
  - ASP.NET Core: net8.0
  - Entity Framework Core:
    - Microsoft.EntityFrameworkCore: 8.0.10
    - Microsoft.EntityFrameworkCore.Sqlite: 8.0.10
    - Microsoft.EntityFrameworkCore.Tools: 8.0.10
- **Frontend**
  - React: 18.2.0
  - React DOM: 18.2.0
  - Vite: 5.4.0
- **Runtime**
  - Node.js: v22.19.0
- **Database**
  - SQLite (via EF Core provider)

---

## Database Seeding

You **do not need** to run dotnet ef database update manually.
The backend automatically applies migrations and seeds demo data at startup via:

```csharp
context.Database.Migrate();
DbInitializer.Initialize(context);
```

For testing purposes, the application seeds **3 users** by default:

| Role      | Email                    | Password         |
| --------- | ------------------------ | ---------------- |
| Admin     | admin@careconnect.no     | AdminPass123     |
| Client    | client@careconnect.no    | ClientPass123    |
| Caregiver | caregiver@careconnect.no | CaregiverPass123 |

---

## Running the Application

### 1. Unpack the Project

- Download and unzip the archive into a working folder (e.g. C:\Users\hrist\CareConnect-MVP).
- Open the project in **Visual Studio Code** (or your preferred IDE).

---

### 2. Restore Backend Dependencies /Optional dotnet run does this but just in case.../

Navigate to the api folder and restore NuGet packages:

```powershell
cd api
dotnet restore
```

---

### 3. Install Frontend Dependencies

Navigate to the frontend folder and install Node.js packages:

```powershell
cd frontend
npm install
```

This installs all required packages (including **Vite**) listed in package.json.

---

### 4. Execution Policy for PowerShell Scripts

If you want to use the start-dev.ps1 script, open PowerShell **as Administrator** and temporarily relax the execution policy:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

This allows unsigned scripts (like start-dev.ps1) to run in the current session.

---

### 5. Start the Project

#### Option A: Using the Script

From the repo root, run:

```powershell
.\start-dev.ps1
```

This script launches two processes:

- **Backend:**
  ```powershell
  cd api
  dotnet run
  ```
- **Frontend:**
  ```powershell
  cd frontend
  npm run dev
  ```

#### Option B: Manual Startup

Open two terminals and run:

**Terminal 1 (backend):**

```powershell
cd api
dotnet run
```

**Terminal 2 (frontend):**

```powershell
cd frontend
npm run dev
```

---

### 6. Access the Application

- **End‑users:**
  Open the frontend in your browser at http://localhost:5173 or whatever number you see in the terminal
  This is the main interface of CareConnect.

- **Developers:**
  The backend API also runs locally (e.g. http://localhost:7264) and is consumed by the frontend.
  You don’t need to open it manually, but it must be running for the frontend to function.

---

````
