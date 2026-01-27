import { Server } from "socket.io";

// store all room connections
let connections = {};

// store all chat messages room-wise
let messages = {};

// store time when user joined
let timeOnline = {};

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        }
    });

    // when a user connects
    io.on("connection", (socket) => {
        console.log("something is connected");

        // when user joins a call/room
        socket.on("join-call", (path) => {

            // create room if not exist
            if (connections[path] === undefined) {
                connections[path] = [];
            }

            // add user to room
            connections[path].push(socket.id);
            timeOnline[socket.id] = new Date();

            // send full list of users in the room so frontend can create peer connections
            for (let a = 0; a < connections[path].length; a++) {
                io.to(connections[path][a]).emit(
                    "user-joined",
                    socket.id, // new user ID
                    connections[path].map(id => ({ id })) // send array of all users in the room
                );
            }

            // send old messages to new user
            if (messages[path] !== undefined) {
                for (let a = 0; a < messages[path].length; a++) {
                    io.to(socket.id).emit(
                        "chat-message",
                        messages[path][a]["data"],
                        messages[path][a]["sender"],
                        messages[path][a]["socket-id-sender"]
                    );
                }
            }
        });

        // for video/audio signal sending
        socket.on("signal", (toId, message) => {
            io.to(toId).emit("signal", socket.id, message);
        });

        // CHAT BUG FIX (ONLY THIS PART ADDED)
        socket.on("chat-message", (data, sender) => {

            // find which room this user belongs to
            const [matchingRoom, found] = Object.entries(connections)
                .reduce(([room, isFound], [roomKey, roomValue]) => {
                    if (!isFound && roomValue.includes(socket.id)) {
                        return [roomKey, true];
                    }
                    return [room, isFound];
                }, ["", false]);

            if (found === true) {

                // create message list if not exist
                if (messages[matchingRoom] === undefined) {
                    messages[matchingRoom] = [];
                }

                // save message
                messages[matchingRoom].push({
                    "sender": sender,
                    "data": data,
                    "socket-id-sender": socket.id
                });

                console.log("messages", matchingRoom, ":", sender, data);

                // send message to all users in room
                connections[matchingRoom].forEach((elem) => {
                    io.to(elem).emit("chat-message", data, sender, socket.id);
                });
            }
        });


        // when user disconnects
        socket.on("disconnect", () => {

            var diffTime = Math.abs(timeOnline[socket.id] - new Date());
            var key;

            // find room and remove user
            for (const [k, v] of Object.entries(connections)) {
                for (let i = 0; i < v.length; i++) {
                    if (v[i] === socket.id) {
                        key = k;

                        // tell others user left
                        for (let a = 0; a < connections[key].length; a++) {
                            io.to(connections[key][a]).emit("user-disconnected", socket.id);
                        }

                        // remove user from room
                        var index = connections[key].indexOf(socket.id);
                        connections[key].splice(index, 1);

                        // delete room if empty
                        if (connections[key].length === 0) {
                            delete connections[key];
                        }
                    }
                }
            }
        });

    });
};
