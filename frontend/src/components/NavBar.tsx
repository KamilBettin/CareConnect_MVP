import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";

// User type
interface User {
  role: "Admin" | "Client" | "Caregiver" | string;
  token?: string;
  [key: string]: any;
}

// Types for Navbar props
interface NavbarProps {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const Navbar: React.FC<NavbarProps> = ({ user, setUser }) => {
  const navigate = useNavigate();

  const handleLogout = (): void => {
    setUser(null);
    navigate("/");
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-caregiver shadow-sm">
      <div className="container">
        <NavLink className="navbar-brand" to="/">
          <img src={logo} alt="CareConnect Logo" className="navbar-logo" />
        </NavLink>
        <div className="collapse navbar-collapse">
          <ul className="navbar-nav ms-auto align-items-center">
            {!user && (
              <li className="nav-item">
                <NavLink to="/login" className="btn btn-primary-caregiver btn-sm">
                  Login
                </NavLink>
              </li>
            )}

            {user && (
              <>
                {user.role === "Admin" && (
                  <li className="nav-item">
                    <NavLink
                      to="/admin"
                      className={({ isActive }) =>
                        "nav-link-caregiver" + (isActive ? " active" : "")
                      }
                    >
                      Dashboard
                    </NavLink>
                  </li>
                )}
                {user.role === "Client" && (
                  <li className="nav-item">
                    <NavLink
                      to="/client"
                      className={({ isActive }) =>
                        "nav-link-caregiver" + (isActive ? " active" : "")
                      }
                    >
                      Client Dashboard
                    </NavLink>
                  </li>
                )}
                {user.role === "Caregiver" && (
                  <>
                    <li className="nav-item">
                      <NavLink
                        to="/caregiver/dashboard"
                        className={({ isActive }) =>
                          "nav-link-caregiver" + (isActive ? " active" : "")
                        }
                      >
                        Dashboard
                      </NavLink>
                    </li>
                    <li className="nav-item">
                      <NavLink
                        to="/caregiver/availability"
                        className={({ isActive }) =>
                          "nav-link-caregiver" + (isActive ? " active" : "")
                        }
                      >
                        Manage Availability
                      </NavLink>
                    </li>
                    <li className="nav-item">
                      <NavLink
                        to="/caregiver/calendar"
                        className={({ isActive }) =>
                          "nav-link-caregiver" + (isActive ? " active" : "")
                        }
                      >
                        Calendar
                      </NavLink>
                    </li>
                    <li className="nav-item">
                      <NavLink
                        to="/profile"
                        className={({ isActive }) =>
                          "nav-link-caregiver" + (isActive ? " active" : "")
                        }
                      >
                        Edit Profile
                      </NavLink>
                    </li>
                  </>
                )}

                {/* Logout styled as destructive action */}
                <li className="nav-item">
                  <NavLink
                    to="/"
                    className="nav-link-caregiver nav-link-logout"
                    onClick={(e) => {
                      e.preventDefault();
                      handleLogout();
                    }}
                  >
                    Logout
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
