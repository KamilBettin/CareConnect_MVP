import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { userApi, getAxiosErrorMessage } from "../services/api";
import type { ChangePasswordRequest } from "../services/types";

export default function ChangePassword() {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [message, setMessage] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage("");


        if (newPassword !== confirmPassword) {
            setMessage("Passwords do not match!");
            return;
        }

        try {
            const body: ChangePasswordRequest = {
                currentPassword,
                newPassword,
                confirmPassword,
            };
            const res = await userApi.changePassword(body);
            setMessage(res.message || "Password changed successfully!");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (err) {
            setMessage(getAxiosErrorMessage(err));
        }
    };

    const handleBack = () => {
        navigate("/profile");
    };

    return (
        <div className="container mt-5">
            <div className="card mx-auto shadow-lg p-4" style={{ maxWidth: "600px", borderRadius: "15px" }}>
                <h2 className="card-title mb-4 text-center" style={{ color: "#1565c0" }}>Change Password</h2>

                {message && (
                    <div className={`alert ${message.includes("successfully") ? "alert-success" : "alert-danger"}`}>
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label fw-semibold" style={{ color: "#0d47a1", fontSize: "1.05rem" }}>Current Password</label>
                        <input
                            type="password"
                            className="form-control rounded-3"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                            style={{ borderColor: "#bbdefb", backgroundColor: "#f8fbff" }}
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label fw-semibold" style={{ color: "#0d47a1", fontSize: "1.05rem" }}>New Password</label>
                        <input
                            type="password"
                            className="form-control rounded-3"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                            style={{ borderColor: "#bbdefb", backgroundColor: "#f8fbff" }}
                        />
                    </div>

                    <div className="mb-4">
                        <label className="form-label fw-semibold" style={{ color: "#0d47a1", fontSize: "1.05rem" }}>Confirm New Password</label>
                        <input
                            type="password"
                            className="form-control rounded-3"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            style={{ borderColor: "#bbdefb", backgroundColor: "#f8fbff" }}
                        />
                    </div>

                    <div className="d-flex justify-content-between align-items-center mt-4 gap-3">
                        <button
                            type="button"
                            className="btn fw-semibold rounded-3 px-3 py-2 shadow-sm"
                            style={{ backgroundColor: "#f0f6ff", color: "#1565c0", border: "1px solid #bbdefb", fontSize: "0.95rem" }}
                            onClick={handleBack}
                        >
                            ← Back to Edit Profile
                        </button>

                        <button
                            type="submit"
                            className="btn fw-semibold rounded-3 px-4 py-2 shadow-sm text-white"
                            style={{ backgroundColor: "#2196f3", border: "none", fontSize: "1rem" }}
                        >
                            Change Password
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
