import React, { useState, ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { userApi } from "../../services/api";
import type { RegisterRequest } from "../../services/types";

const Register: React.FC = () => {
    const navigate = useNavigate();
    

    const [form, setForm] = useState<RegisterRequest>({
        fullName: "",
        email: "",
        phone: "",
        role: "Client",
        address: "",
        emergencyContact: "",
        password: "",
        passwordConfirm: "",
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleChange = (
        e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMessage("");
        setError("");

        if (form.password !== form.passwordConfirm) {
            setError("Passwords do not match!");
            return;
        }

        try {
            const res = await userApi.register(form);
            setMessage(res.message || "User registered successfully!");
            setForm({
                fullName: "",
                email: "",
                phone: "",
                role: "Client",
                address: "",
                emergencyContact: "",
                password: "",
                passwordConfirm: "",
            });
        } catch (err: any) {
            const msg = err.response?.data?.message || "Registration failed";
            setError(msg);
        }
    };

    return (
        <div className="container my-5">
            <h2 className="text-center text-primary mb-4">Register New User</h2>
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
                <div className="card shadow p-3 register-card" style={{ maxWidth: "500px", width: "100%" }}>
                    {message && <div className="alert alert-success">{message}</div>}
                    {error && <div className="alert alert-danger">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label">Full Name</label>
                            <input
                                type="text"
                                name="fullName"
                                value={form.fullName}
                                onChange={handleChange}
                                className="form-control"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Email</label>
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                className="form-control"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Phone</label>
                            <input
                                type="text"
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                className="form-control"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Address</label>
                            <input
                                type="text"
                                name="address"
                                value={form.address}
                                onChange={handleChange}
                                className="form-control"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Emergency Contact</label>
                            <input
                                type="text"
                                name="emergencyContact"
                                value={form.emergencyContact}
                                onChange={handleChange}
                                className="form-control"
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Password</label>
                            <input
                                type="password"
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                className="form-control"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Confirm Password</label>
                            <input
                                type="password"
                                name="passwordConfirm"
                                value={form.passwordConfirm}
                                onChange={handleChange}
                                className="form-control"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">Role</label>
                            <select
                                name="role"
                                value={form.role}
                                onChange={handleChange}
                                className="form-select"
                            >
                                <option value="Client">Client</option>
                                <option value="Caregiver">Caregiver</option>
                                <option value="Admin">Admin</option>
                            </select>
                        </div>

                        <div className="d-flex justify-content-between mt-4">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => navigate("/admin")}
                            >
                                ← Back to Dashboard
                            </button>

                            <button type="submit" className="btn btn-primary">
                                Register
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>

    );
};

export default Register;
