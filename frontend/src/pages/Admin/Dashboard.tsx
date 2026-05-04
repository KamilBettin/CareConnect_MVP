import React from "react";
import { Link } from "react-router-dom";
import { FaEnvelope, FaUsers, FaUserPlus, FaUserEdit } from "react-icons/fa";
import "./Dashboard.css";

const AdminDashboard: React.FC = () => {
    const cards = [
        {
            title: "Messages",
            link: "/admin/messages",
            description: "Check and manage messages from clients and caregivers.",
            icon: <FaEnvelope />,
        },
        {
            title: "Users",
            link: "/admin/users",
            description: "View, edit, or manage all users in the system.",
            icon: <FaUsers />,
        },
        {
            title: "Register New User",
            link: "/admin/register",
            description: "Create new admin, client, or caregiver accounts.",
            icon: <FaUserPlus />,
        },
        {
            title: "Edit Profile",
            link: "/profile",
            description: "Edit your admin profile and account settings.",
            icon: <FaUserEdit />,
        },
    ];

    return (
        <div className="container mt-5">
            <h1 className="text-center mb-5 dashboard-title">Admin Dashboard</h1>

            <div className="cards-grid">
                {cards.map((card) => (
                    <Link to={card.link} className="text-decoration-none" key={card.title}>
                        <div className="card gradient-card text-white d-flex flex-column align-items-center p-4">
                            <div className="card-icon mb-3">{card.icon}</div>
                            <h5 className="card-title text-center">{card.title}</h5>
                            <p className="card-text text-center">{card.description}</p>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default AdminDashboard;
