import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { userApi } from "../../services/api";
import type { User } from "../../services/types";

export default function AdminUserList() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();
    

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const data = await userApi.list();
                // Sort users by role: Admin → Caregiver → Client
                const roleOrder: Record<string, number> = { Admin: 1, Caregiver: 2, Client: 3 };
                const sorted = data.sort(
                    (a, b) => (roleOrder[a.role] || 99) - (roleOrder[b.role] || 99)
                );
                setUsers(sorted);
            } catch (err: any) {
                setError(err.message || "Failed to fetch users");
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, []);

    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this user?")) return;

        try {
            await userApi.deleteUser(id);
            setUsers((prev) => prev.filter((u) => u.userId !== id));
        } catch (err: any) {
            alert(err.message || "Failed to delete user");
        }
    };

    if (loading)
        return (
            <div className="d-flex justify-content-center mt-5">
                <div className="spinner-border text-primary" role="status" />
            </div>
        );

    if (error)
        return <div className="alert alert-danger text-center mt-4">{error}</div>;

    return (
        <div className="container mt-4">
            <h2 className="mb-4 text-center">User Management</h2>

            <div className="d-flex mb-4">
                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => navigate("/admin")}
                >
                    ← Back to Dashboard
                </button>
            </div>

            <table className="table table-bordered table-striped align-middle">
                <thead className="table-light">
                    <tr>
                        <th>ID</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th className="text-center">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((u) => (
                        <tr key={u.userId}>
                            <td>{u.userId}</td>
                            <td>{u.fullName}</td>
                            <td>{u.email}</td>
                            <td>{u.phone}</td>
                            <td>
                                <span
                                    className={`badge ${u.role === "Admin" ? "bg-danger" : u.role === "Caregiver" ? "bg-success" : "bg-primary"
                                        }`}
                                >
                                    {u.role}
                                </span>
                            </td>
                            <td className="text-center">
                                <button
                                    className="btn btn-sm btn-outline-primary me-2"
                                    onClick={() => navigate(`/admin/users/${u.userId}/edit`)}
                                >
                                    Edit
                                </button>
                                <button
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleDelete(u.userId)}
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {users.length === 0 && <div className="text-center text-muted">No users found</div>}
        </div>
    );
}
