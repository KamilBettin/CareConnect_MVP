import React, { useEffect, useState, ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { userApi, getAxiosErrorMessage } from "../services/api";
import type { UserProfileDto, UpdateUserProfileRequest } from "../services/types";

interface User {
    role: string;
    token: string;
}

const ProfilePage: React.FC = () => {
    const navigate = useNavigate();
    const user: User | null = JSON.parse(localStorage.getItem("user") || "null");

    const [profile, setProfile] = useState<UserProfileDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [formData, setFormData] = useState<UpdateUserProfileRequest>({
        fullName: "",
        address: "",
        email: "",
        phone: "",
    });

    useEffect(() => {

        const fetchProfile = async () => {
            try {
                const data = await userApi.getMyProfile();
                setProfile(data);
                setFormData({
                    fullName: data.fullName || "",
                    address: data.address || "",
                    email: data.email || "",
                    phone: data.phone || "",
                });
            } catch (err) {
                setError(getAxiosErrorMessage(err));
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        try {
            const updated = await userApi.updateMyProfile(formData);
            setProfile(updated);
            setSuccessMessage("Profile updated successfully!");
        } catch (err) {
            if (err.response && err.response.data && err.response.data.error) {
                setError(err.response.data.error);
            } else {
                setError("Unexpected error. Please try again or contact CareConnect support");
            }
        }
    };

    const handleBack = () => {
        if (!user) return;
        const roleRoutes: Record<string, string> = {
            Admin: "/admin",
            Caregiver: "/caregiver/dashboard",
            Client: "/client",
        };
        navigate(roleRoutes[user.role] || "/dashboard");
    };

    if (loading) return <div className="text-center mt-5">Loading...</div>;

    return (
        <div className="container mt-5">
            <div className="card mx-auto shadow-lg p-4" style={{ maxWidth: "600px", borderRadius: "15px" }}>
                <h2 className="card-title mb-4 text-center">My Profile</h2>

                {successMessage && <div className="alert alert-success">{successMessage}</div>}
                {error && <div className="alert alert-danger">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label htmlFor="fullName" className="form-label">Full Name *</label>
                        <input
                            type="text"
                            className="form-control"
                            id="fullName"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label htmlFor="address" className="form-label">Address *</label>
                        <textarea
                            className="form-control"
                            id="address"
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            rows={3}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">Email *</label>
                        <input
                            type="email"
                            className="form-control"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label htmlFor="phone" className="form-label">Phone *</label>
                        <input
                            type="tel"
                            className="form-control"
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="d-flex justify-content-between align-items-center mt-4 gap-3">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleBack}
                        >
                            ← Back to Dashboard
                        </button>

                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => navigate("/profile/change-password")}
                        >
                            Change Password
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                        >
                            Update Profile
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProfilePage;
