import styles from '../styles/VideoMeetComponent.module.css'
import React, { useRef, useEffect, useState } from "react";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import { IconButton } from "@mui/material";
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import CallEndIcon from '@mui/icons-material/CallEnd';
import ScreenShareIcon from '@mui/icons-material/ScreenShare';
import StopScreenShareIcon from '@mui/icons-material/StopScreenShare';
import ChatIcon from '@mui/icons-material/Chat';
import { io } from "socket.io-client";
import server from "../environment.js";

const server_url = server;
var connections = {};
const peerConnfigConnections = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun3.l.google.com:19302" },
        { urls: "stun:stun4.l.google.com:19302" }
    ]
}

export default function VideoMeet() {
    var socketRef = useRef();
    let socketId = useRef();
    let localVideoRef = useRef();
    let [videoAvailable, setVideoAvailable] = useState(true);
    let [audioAvailable, setAudioAvailable] = useState(true);
    let [video, setVideo] = useState();
    let [audio, setAudio] = useState();
    let [screen, setScreen] = useState();
    let [showModel, setShowModel] = useState();
    let [screenAvailable, setScreenAvailable] = useState();
    let [mesagges, setMessages] = useState([]);
    let [message, setMessage] = useState("");
    let [newMessages, setNewMessages] = useState(0);
    let [askForUsername, setAskForUsername] = useState(true);
    let [username, setUsername] = useState("");
    const videoRef = useRef([]);
    let [videos, setVideos] = useState([]);
    let [mySocketId, setMySocketId] = useState("");
    let [screenSharing, setScreenSharing] = useState(false);
    let [showChat, setShowChat] = useState(false);

    const getPermissions = async () => {
        try {
            const videoPermission = await navigator.mediaDevices.getUserMedia({ video: true });
            setVideoAvailable(!!videoPermission);

            const audioPermission = await navigator.mediaDevices.getUserMedia({ audio: true });
            setAudioAvailable(!!audioPermission);

            if (videoAvailable || audioAvailable) {
                const userMediaStream = await navigator.mediaDevices.getUserMedia({
                    video: videoAvailable,
                    audio: audioAvailable
                });
                if (userMediaStream) {
                    window.localStream = userMediaStream;
                    if (localVideoRef.current) localVideoRef.current.srcObject = userMediaStream;
                }
            }
        } catch (error) {
            console.error("Error accessing media devices.", error);
        }
    };

    useEffect(() => { getPermissions(); }, []);

    useEffect(() => {
        if (!askForUsername && localVideoRef.current && window.localStream) {
            localVideoRef.current.srcObject = window.localStream;
        }
    }, [askForUsername]);

    const handleVideo = async () => {
        if (!window.localStream) return;

        let videoTrack = window.localStream.getVideoTracks()[0];

        if (videoTrack && videoTrack.enabled) {
            videoTrack.enabled = false;
            setVideoAvailable(false);
        } else {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            const newVideoTrack = stream.getVideoTracks()[0];

            window.localStream.getVideoTracks().forEach(track => {
                window.localStream.removeTrack(track);
                track.stop();
            });

            window.localStream.addTrack(newVideoTrack);

            for (let id in connections) {
                let sender = connections[id].getSenders().find(s => s.track && s.track.kind === "video");
                if (sender) sender.replaceTrack(newVideoTrack);
            }

            localVideoRef.current.srcObject = window.localStream;
            setVideoAvailable(true);
        }
    };

    const handleAudio = async () => {
        if (!window.localStream) return;
        let audioTrack = window.localStream.getAudioTracks()[0];

        if (audioTrack && audioTrack.enabled) {
            audioTrack.enabled = false;
            setAudioAvailable(false);
        } else {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const newAudioTrack = stream.getAudioTracks()[0];

            window.localStream.addTrack(newAudioTrack);

            for (let id in connections) {
                let sender = connections[id].getSenders().find(s => s.track && s.track.kind === "audio");
                if (sender) sender.replaceTrack(newAudioTrack);
            }

            setAudioAvailable(true);
        }
    };

    const handleScreenShare = async () => {
        try {
            if (!screenSharing) {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                const screenTrack = screenStream.getVideoTracks()[0];

                for (let id in connections) {
                    let sender = connections[id].getSenders().find(s => s.track.kind === "video");
                    if (sender) sender.replaceTrack(screenTrack);
                }

                screenTrack.onended = () => stopScreenShare();

                localVideoRef.current.srcObject = screenStream;
                window.screenStream = screenStream;
                setScreenSharing(true);
            } else {
                stopScreenShare();
            }
        } catch (err) {
            console.log("Screen share cancelled by user");
        }
    };

    const stopScreenShare = async () => {
        if (!window.localStream) return;

        let videoTrack = window.localStream.getVideoTracks()[0];

        for (let id in connections) {
            let sender = connections[id].getSenders().find(s => s.track.kind === "video");
            if (sender) sender.replaceTrack(videoTrack);
        }

        if (window.screenStream) {
            window.screenStream.getTracks().forEach(track => track.stop());
        }

        localVideoRef.current.srcObject = window.localStream;
        setScreenSharing(false);
    };

    const handleLeaveCall = () => {
        if (window.localStream) window.localStream.getTracks().forEach(track => track.stop());
        for (let id in connections) { connections[id].close(); delete connections[id]; }
        if (socketRef.current) socketRef.current.disconnect();

        setVideos([]);
        setAskForUsername(true);
    };

    let connectToSocketServer = () => {
        socketRef.current = io(server_url, { transports: ["websocket"] });

        socketRef.current.on("chat-message", (data) => {
            setMessages(prev => [...prev, data]);
        });

        socketRef.current.on("signal", async (fromId, message) => {
            let signal = JSON.parse(message);

            if (!connections[fromId]) {
                connections[fromId] = new RTCPeerConnection(peerConnfigConnections);

                connections[fromId].onicecandidate = event => {
                    if (event.candidate)
                        socketRef.current.emit('signal', fromId, JSON.stringify({ ice: event.candidate }));
                };

                connections[fromId].ontrack = (event) => {
                    let stream = event.streams[0];
                    setVideos(prev => {
                        if (prev.find(v => v.socketId === fromId)) return prev;
                        return [...prev, { socketId: fromId, stream }];
                    });
                };

                if (window.localStream) {
                    window.localStream.getTracks().forEach(track =>
                        connections[fromId].addTrack(track, window.localStream)
                    );
                }
            }

            if (signal.sdp) {
                await connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp));
                if (signal.sdp.type === "offer") {
                    const answer = await connections[fromId].createAnswer();
                    await connections[fromId].setLocalDescription(answer);
                    socketRef.current.emit("signal", fromId, JSON.stringify({ sdp: connections[fromId].localDescription }));
                }
            }

            if (signal.ice) {
                await connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice));
            }
        });

        socketRef.current.on('connect', () => {
            socketId.current = socketRef.current.id;
            setMySocketId(socketRef.current.id);

            socketRef.current.emit('join-call', { path: window.location.href, username: username });

            socketRef.current.on('user-left', (id) =>
                setVideos(prev => prev.filter(v => v.socketId !== id))
            );

            // ===== FIXED: handle existing users and new user connections =====
            socketRef.current.on('user-joined', async (newUserId, clients = []) => {
                if (newUserId === socketId.current) return;

                // 1️⃣ Existing users create connection for new user
                if (!connections[newUserId]) {
                    connections[newUserId] = new RTCPeerConnection(peerConnfigConnections);

                    connections[newUserId].onicecandidate = event => {
                        if (event.candidate)
                            socketRef.current.emit('signal', newUserId, JSON.stringify({ ice: event.candidate }));
                    };

                    connections[newUserId].ontrack = (event) => {
                        let stream = event.streams[0];
                        setVideos(prev => {
                            if (prev.find(v => v.socketId === newUserId)) return prev;
                            return [...prev, { socketId: newUserId, stream }];
                        });
                    };

                    if (window.localStream) {
                        window.localStream.getTracks().forEach(track =>
                            connections[newUserId].addTrack(track, window.localStream)
                        );
                    }

                    const offer = await connections[newUserId].createOffer();
                    await connections[newUserId].setLocalDescription(offer);
                    socketRef.current.emit("signal", newUserId, JSON.stringify({ sdp: offer }));
                }

                // 2️⃣ New user creates connections for all existing clients
                for (let client of clients) {
                    const existingId = client.id;
                    if (existingId === socketId.current) continue;
                    if (connections[existingId]) continue;

                    connections[existingId] = new RTCPeerConnection(peerConnfigConnections);

                    connections[existingId].onicecandidate = event => {
                        if (event.candidate)
                            socketRef.current.emit('signal', existingId, JSON.stringify({ ice: event.candidate }));
                    };

                    connections[existingId].ontrack = (event) => {
                        let stream = event.streams[0];
                        setVideos(prev => {
                            if (prev.find(v => v.socketId === existingId)) return prev;
                            return [...prev, { socketId: existingId, stream }];
                        });
                    };

                    if (window.localStream) {
                        window.localStream.getTracks().forEach(track =>
                            connections[existingId].addTrack(track, window.localStream)
                        );
                    }
                }
            });
        });
    }

    const sendMessage = () => {
        if (message.trim() === "") return;
        const msgData = { user: username, text: message };
        socketRef.current.emit("chat-message", msgData);
        setMessage("");
    };

    let connect = () => { setAskForUsername(false); connectToSocketServer(); }

    return (
        <div className={styles.meetVideoContainer}>
            {askForUsername ? (
                <>
                    <h2 style={{ color: "white" }}>Enter into lobby</h2>
                    <TextField label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
                    <Button variant="contained" onClick={connect}>Connect</Button>
                    <div><video ref={localVideoRef} autoPlay muted className={styles.meetUserVideo}></video></div>
                </>
            ) : (
                <>
                    <video ref={localVideoRef} autoPlay muted className={styles.meetUserVideo}></video>

                    <div className={styles.conferenceView}>
                        {videos.map(video => (
                            <video
                                key={video.socketId}
                                ref={ref => {
                                    if (ref && ref.srcObject !== video.stream)
                                        ref.srcObject = video.stream;
                                }}
                                autoPlay
                                playsInline
                            />
                        ))}
                    </div>

                    <div className={styles.buttonContainers}>
                        <IconButton onClick={handleVideo} style={{ color: "white" }}>
                            {videoAvailable ? <VideocamIcon /> : <VideocamOffIcon />}
                        </IconButton>

                        <IconButton onClick={handleAudio} style={{ color: "white" }}>
                            {audioAvailable ? <MicIcon /> : <MicOffIcon />}
                        </IconButton>

                        <IconButton onClick={handleScreenShare} style={{ color: "white" }}>
                            {screenSharing ? <StopScreenShareIcon /> : <ScreenShareIcon />}
                        </IconButton>

                        <IconButton onClick={() => setShowChat(!showChat)} style={{ color: "white" }}>
                            <ChatIcon />
                        </IconButton>

                        <IconButton onClick={handleLeaveCall} style={{ color: "red" }}>
                            <CallEndIcon />
                        </IconButton>
                    </div>

                    {showChat && (
                        <div className={styles.chatRoom}>
                            <div className={styles.chatContainer}>
                                <h3>Chat</h3>

                                <div style={{ overflowY: "auto", height: "80%" }}>
                                    {mesagges.map((msg, i) => (
                                        <p key={i}><b>{msg.user}:</b> {msg.text}</p>
                                    ))}
                                </div>

                                <div className={styles.chattingArea}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                                        placeholder="Type message..."
                                    />
                                    <Button onClick={sendMessage}>Send</Button>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>

    );
}

