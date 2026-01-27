import React, { useState } from "react";
import {
    Avatar,
    TextField,
    Button,
    Box,
    Typography,
    Stack,
    Paper,
    Alert
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Authentication() {
    const [isSignUp, setIsSignUp] = useState(true);
    const [fullName, setFullName] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const { register, login, error, loading } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (isSignUp) {
                await register(fullName, username, password);
                alert("Registered successfully! Now login.");
                setIsSignUp(false);
            } else {
                await login(username, password);
                alert("Login successful!");
                navigate("/home");
            }

            setFullName("");
            setUsername("");
            setPassword("");

        } catch (err) {
            console.log(err.message);
        }
    };

    return (
        <Box
            sx={{
                minHeight: "100vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                bgcolor: "#f5f5f5"
            }}
        >
            <Paper elevation={4} sx={{ p: 4, width: 400, borderRadius: 3 }}>

                <Box sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
                    <Avatar sx={{ bgcolor: "primary.main", width: 56, height: 56 }}>
                        <LockOutlinedIcon />
                    </Avatar>
                </Box>

                <Typography align="center" variant="h5" mb={2}>
                    {isSignUp ? "Sign Up" : "Sign In"}
                </Typography>

                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                <Stack direction="row" spacing={2} justifyContent="center" mb={2}>
                    <Button
                        variant={isSignUp ? "contained" : "text"}
                        onClick={() => setIsSignUp(true)}
                    >
                        Sign Up
                    </Button>
                    <Button
                        variant={!isSignUp ? "contained" : "text"}
                        onClick={() => setIsSignUp(false)}
                    >
                        Sign In
                    </Button>
                </Stack>

                <Box component="form" onSubmit={handleSubmit}>
                    {isSignUp && (
                        <TextField
                            label="Full Name"
                            fullWidth
                            margin="normal"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                        />
                    )}

                    <TextField
                        label="Username"
                        fullWidth
                        margin="normal"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />

                    <TextField
                        label="Password"
                        type="password"
                        fullWidth
                        margin="normal"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        sx={{ mt: 3 }}
                        disabled={loading}
                    >
                        {loading ? "Please wait..." : isSignUp ? "Register" : "Login"}
                    </Button>
                </Box>
            </Paper>
        </Box>
    );
}

