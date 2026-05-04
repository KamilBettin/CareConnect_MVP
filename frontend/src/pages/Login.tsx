import React, { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { makeClient, getAxiosErrorMessage } from "../services/api";

interface User {
    role: "Admin" | "Client" | "Caregiver" | string;
    token?: string;
    [key: string]: any;
}

interface LoginProps {
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const Login: React.FC<LoginProps> = ({ setUser }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        try {
            // making the API client
            const client = makeClient();

            // sending login request
            const response = await client.post("api/account/login", { email, password });
            const { token, user } = response.data;

            // building user object with token
            const userWithToken: User = { ...user, token };

            // Persist to localStorage
            localStorage.setItem("user", JSON.stringify(userWithToken));
            localStorage.setItem("token", token);

            // actualize user state
            setUser(userWithToken);

            const role = (user.role ?? "").trim();

            // navigate based on role
            switch (role) {
                case "Admin":
                    navigate("/admin");
                    break;
                case "Client":
                    navigate("/client");
                    break;
                case "Caregiver":
                    localStorage.setItem("showDashboardToast", "true"); // set toast flag
                    navigate("/caregiver/dashboard");
                    break;
                default:
                    navigate("/");
            }
        } catch (err: any) {
            // using the extractor for error messages
            setError(getAxiosErrorMessage(err, "Login failed"));
        }
    };

    return (
        <div
            className="d-flex flex-column align-items-center justify-content-center"
            style={{
                flex: 1,
                width: "100%",
                background: "linear-gradient(135deg, #fef9f0, #e0f7fa)",
            }}
        >
            <div
                className="p-5 rounded-4 shadow-sm bg-white"
                style={{ maxWidth: "400px", width: "100%" }}
            >
                <h2 className="mb-4 text-center text-primary">Login</h2>
                {error && <div className="alert alert-danger">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">
                            Email
                        </label>
                        <input
                            type="email"
                            id="email"
                            className="form-control"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">
                            Password
                        </label>
                        <input
                            type="password"
                            id="password"
                            className="form-control"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="btn btn-primary w-100">
                        Log In
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
