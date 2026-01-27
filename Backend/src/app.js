import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "node:http";
import { connectToSocket } from "./controllers/socketManager.js";
import userRoutes from "./routes/users.routes.js";


const app = express();
const port = 9000;

const server = createServer(app);
const io = connectToSocket(server);

app.use(cors());
app.use(express.json({ limit: "40kb" }));
app.use(express.urlencoded({ limit: "40kb", extended: true }));
app.use("/api/v1/users", userRoutes);

// Test routes
app.get("/", (req, res) => {
    res.send("Backend working");
});

app.get("/home", (req, res) => {
    res.send("jay sadguru!!, we are on home route");
});

const start = async () => {
    try {
        await mongoose.connect(
            "mongodb+srv://karishma-ghanwat:1le2novo@cluster0.9purgcv.mongodb.net/nexmeet?retryWrites=true&w=majority"
        );

        console.log("MongoDB connected");

        server.listen(port, () => {
            console.log(`Server is running on http://localhost:${port}`);
        });

    } catch (error) {
        console.log("DB connection error:", error.message);
    }
};

start();
