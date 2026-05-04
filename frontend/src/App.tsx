import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import Home from "./pages/Home";
import Login from "./pages/Login";
import AdminDashboard from "./pages/Admin/Dashboard";
import ClientDashboard from "./pages/Client/DashboardPage";
import AppointmentForm from "./pages/Client/AppointmentForm";
import AllAppointments from "./pages/Client/AllAppointments";
import EditAppointment from "./pages/Client/EditAppointment";
import Messages from "./pages/Client/Messages";
import CaregiverDashboard from "./pages/Caregiver/CaregiverDashboard";
import CalendarPage from "./pages/Caregiver/CalendarPage";
import ManageAvailability from "./pages/Caregiver/ManageAvailability"; 
import EditAvailabilityPage from "./pages/Caregiver/EditAvailabilityPage";
import AppointmentDetailsPage from "./pages/Caregiver/AppointmentDetailsPage";
import Register from "./pages/Admin/Register";
import Profile from "./pages/Profile";
import AdminUserList from "./pages/Admin/UserList";
import AdminMessages from "./pages/Admin/AdminMessages";
import PrivateRoute from "./components/PrivateRoute";
import Navbar from "./components/NavBar";
import EditUserProfile from "./pages/Admin/EditUserProfile";
import ChangePasswordPage from "./pages/ChangePassword";
import axios from "axios";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// Set up axios to include JWT token in headers for all requests
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    // Debug log: show token and headers before each request
    console.log("Axios request:", {
      url: config.url,
      method: config.method,
      token,
      headers: config.headers,
    });

    if (token) {
      config.headers = config.headers || {};
      (config.headers as any)["Authorization"] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);


// User type 
interface User {
  role: "Admin" | "Client" | "Caregiver" | string;
  token?: string;
  [key: string]: any;
}

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("user");
    return saved ? (JSON.parse(saved) as User) : null;
  });
  console.log("App user state:", user);

  // Synchronize user state with localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
      if (user.token) {
        localStorage.setItem("token", user.token);
      }
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  }, [user]);

  return (
      <div className="app-container">
          <Navbar key={user ? user.role : "no-user"} user={user} setUser={setUser} />

          <div className="content">
              <Routes>
                  <Route
                      path="/"
                      element={
                          <div className="content-inner">
                              <Home />
                          </div>
                      }
                  />

                  <Route
                      path="/login"
                      element={
                          user ? (
                              user.role === "Admin" ? (
                                  <Navigate to="/admin" replace />
                              ) : user.role === "Client" ? (
                                  <Navigate to="/client" replace />
                              ) : user.role === "Caregiver" ? (
                                  <Navigate to="/caregiver/dashboard" replace />
                              ) : (
                                  <Navigate to="/" replace />
                              )
                          ) : (
                              <div className="content-inner">
                                  <Login setUser={setUser} />
                              </div>
                          )
                      }
                  />

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <PrivateRoute user={user} role="Admin">
              <AdminDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/messages"
          element={
            <PrivateRoute user={user} role="Admin">
              <AdminMessages />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <PrivateRoute user={user} role="Admin">
              <AdminUserList />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/users/:id/edit"
          element={
            <PrivateRoute user={user} role="Admin">
              <EditUserProfile />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/register"
          element={
            <PrivateRoute user={user} role="Admin">
              <Register />
            </PrivateRoute>
          }
        />

        {/* Client routes */}
        <Route
          path="/client"
          element={
            <PrivateRoute user={user} role="Client">
              <ClientDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/client/create-appointment"
          element={
            <PrivateRoute user={user} role="Client">
              <AppointmentForm />
            </PrivateRoute>
          }
        />
        <Route
          path="/client/allappointments"
          element={
            <PrivateRoute user={user} role="Client">
              <AllAppointments />
            </PrivateRoute>
          }
        />
        <Route
          path="/client/edit-appointment/:id"
          element={
            <PrivateRoute user={user} role="Client">
              <EditAppointment />
            </PrivateRoute>
          }
        />
        <Route
          path="/client/messages"
          element={
            <PrivateRoute user={user} role="Client">
              <Messages />
            </PrivateRoute>
          }
        />

        {/* Caregiver routes */}
        <Route
          path="/caregiver/dashboard"
          element={
            <PrivateRoute user={user} role="Caregiver">
              <CaregiverDashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/caregiver/calendar"
          element={
            <PrivateRoute user={user} role="Caregiver">
              <CalendarPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/caregiver/availability"
          element={
            <PrivateRoute user={user} role="Caregiver">
              <ManageAvailability />
            </PrivateRoute>
          }
        />
        <Route
          path="/caregiver/availability/edit/:id"
          element={
            <PrivateRoute user={user} role="Caregiver">
              <EditAvailabilityPage />
            </PrivateRoute>
          }
        />

        <Route
          path="/caregiver/appointments/:appointmentId"
          element={
            <PrivateRoute user={user} role="Caregiver">
              <AppointmentDetailsPage />
            </PrivateRoute>
    }
        />



        {/* Profile routes */}
        <Route
          path="/profile"
          element={
            <PrivateRoute user={user}>
              <Profile />
            </PrivateRoute>
          }
        />
        <Route
          path="/profile/change-password"
          element={
            <PrivateRoute user={user}>
              <ChangePasswordPage />
            </PrivateRoute>
          }
        />

        

              </Routes>

          </div>

          <footer>
              &copy; 2025 CareConnect. All rights reserved.
          </footer>

      {/* Toast container for notifications */}
<ToastContainer
  position="top-right"
  autoClose={4000}
  hideProgressBar={false}
  newestOnTop={false}
  closeOnClick
  rtl={false}
  pauseOnFocusLoss
  draggable
  pauseOnHover
  toastClassName="toast-caregiver"
  aria-label="Notification messages"
/>
      </div>

  );
}
