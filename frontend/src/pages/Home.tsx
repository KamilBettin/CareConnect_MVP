import React from "react";
import { Link } from "react-router-dom";

const Home: React.FC = () => {
    return (
        <div
            className="d-flex flex-column align-items-center justify-content-center text-center"
            style={{
                flex: 1,
                width: "100%",
                background: "linear-gradient(135deg, rgba(168,237,234,0.5), rgba(254,214,227,0.5))",
            }}
        >

            <div
                className="p-5 rounded-4 shadow-lg"
                style={{
                    maxWidth: "700px",
                    background: "rgba(255, 255, 255, 0.75)",
                    backdropFilter: "blur(10px)",
                }}
            >
                <h1 className="display-5 fw-bold text-primary mb-3">
                    Welcome to CareConnect
                </h1>
                <p className="lead text-muted mb-4">
                    <strong>CareConnect</strong> is a modern{" "}
                    <strong>HomeCare Appointment Management System</strong>.
                </p>
                <p className="text-secondary mb-5">
                    Manage patient visits, scheduling, and communication efficiently.
                </p>
                <div className="d-flex justify-content-center gap-3">
                    <Link to="/login" className="btn btn-primary btn-lg px-4">
                        Log In
                    </Link>
                    <a
                        href="mailto:support@careconnect.com"
                        className="btn btn-outline-success btn-lg px-4"
                    >
                        Contact Support
                    </a>
                </div>
            </div>
        </div>

    );
};

export default Home;
