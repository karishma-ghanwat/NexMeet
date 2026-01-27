import React, { createContext, useContext, useEffect, useState } from "react";
import server from "../environment.js";

const AuthContext = createContext();

const BASE_URL = `${server}/api/v1/users`;

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(null);
    const [isAuth, setIsAuth] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const savedToken = localStorage.getItem("token");
        if (savedToken) {
            setToken(savedToken);
            setIsAuth(true);
        }
    }, []);

    const register = async (name, username, password) => {
        const res = await fetch(`${BASE_URL}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, username, password })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Registration failed");
        return data;
    };

    const login = async (username, password) => {
        const res = await fetch(`${BASE_URL}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Login failed");

        localStorage.setItem("token", data.token);
        setToken(data.token);
        setIsAuth(true);

        return data;
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setIsAuth(false);
    };


    const getHistoryOfUser = async () => {
        const res = await fetch(
            `${BASE_URL}/get-all-activity?token=${localStorage.getItem("token")}`
        );

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "History fetch failed");
        return data;
    };


    const addToHistory = async (meetingCode) => {
        const res = await fetch(`${BASE_URL}/add-to-activity`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                token: localStorage.getItem("token"),
                meeting_code: meetingCode
            })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Add history failed");
        return data;
    };

    return (
        <AuthContext.Provider
            value={{
                token,
                isAuth,
                loading,
                error,
                register,
                login,
                logout,
                getHistoryOfUser,
                addToHistory
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
