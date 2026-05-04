import React, { useEffect, useState, ChangeEvent, FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { userApi, getAxiosErrorMessage } from "../../services/api";
import type { UserProfileDto } from "../../services/types";

const AdminEditUserPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
   

    const [formData, setFormData] = useState<Partial<UserProfileDto>>({
        fullName: "",
        address: "",
        email: "",
        phone: "",
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        const numericId = Number(id);
        if (Number.isNaN(numericId)) {
        setError("Invalid user id.");
        setLoading(false);
        return;
        }

        const fetchUser = async () => {
            try {
                const data = await userApi.getUserById(parseInt(id));
                setFormData({
                    fullName: data.fullName || "",
                    address: data.address || "",
                    email: data.email || "",
                    phone: data.phone || "",
                });
            } catch (err: any) {
                const status = err?.response?.status ?? err?.status;
                if (status === 401 || status === 403) {
                navigate("/login", { replace: true, state: { returnTo: `/admin/users/${id}/edit` } });
                return;
                }
                setError(getAxiosErrorMessage(err));
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
    }, [id, navigate]);

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!id) return;
        const numericId = Number(id);
        if (Number.isNaN(numericId)) {
        setError("Invalid user id.");
        return;
        }

        try {
            await userApi.updateUserById(numericId, formData);
            setSuccessMessage("User profile updated successfully!");
            } catch (err: any) {
            const status = err?.response?.status ?? err?.status;
            if (status === 401 || status === 403) {
                navigate("/login", { replace: true, state: { returnTo: `/admin/users/${id}/edit` } });
                return;
            }
            if (err?.response?.data?.error) {
                setError(err.response.data.error);
            } else {
                setError("Unexpected error. Please try again or contact CareConnect support");
            }
        }
    };

    const handleBack = () => navigate("/admin/users");

    if (loading) return <div className="text-center mt-5">Loading...</div>;

    return (
        <div className="container mt-5">
            <div className="card mx-auto shadow-lg p-4" style={{ maxWidth: "600px", borderRadius: "15px" }}>
                <h2 className="card-title mb-4 text-center">Edit User #{id}</h2>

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
                            value={formData.fullName || ""}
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
                            value={formData.address || ""}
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
                            value={formData.email || ""}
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
                            value={formData.phone || ""}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="d-flex justify-content-between mt-4">
                        <button type="button" className="btn btn-secondary" onClick={handleBack}>
                            ← Back to Users
                        </button>
                        <button type="submit" className="btn btn-primary">Update User</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AdminEditUserPage;
