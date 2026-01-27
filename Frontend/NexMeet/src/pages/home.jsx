import React, { useContext, useState } from 'react';
import withAuth from '../utils/withAuth.jsx';
import "../App.css";
import { Button, TextField } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';


function Home() {
    const navigate = useNavigate();
    const [meetingCode, setMeetingCode] = useState("");

    const { addToHistory } = useAuth();

    const handleJoinVideoCall = async () => {
        await addToHistory(meetingCode);
        if (meetingCode.trim() !== "") {
            navigate(`/${meetingCode}`);
        }
    }

    return (
        <>
            {/* ---------- NAVBAR ---------- */}
            <div className='navBar'>
                <div className="navLeft">
                    <h2>NexMeet</h2>
                </div>

                <div className="navRight">
                    <div className="historyBox" onClick={() => navigate("/history")}>
                        <RestoreIcon />
                        <span>History</span>
                    </div>

                    <Button
                        className="logoutBtn"
                        variant="contained"
                        onClick={() => {
                            localStorage.removeItem("token")
                            navigate("/auth")
                        }}
                    >
                        Logout
                    </Button>
                </div>
            </div>

            {/* ---------- MAIN SECTION ---------- */}
            <div className="meetContainer">
                <div className="leftPanel">
                    <div>
                        <h2>Providing Quality Video Call</h2>
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            <TextField
                                className="meetingInput"
                                onChange={e => setMeetingCode(e.target.value)}
                                variant='outlined'
                                label="Meeting Code"
                            />
                            <Button variant="contained" onClick={handleJoinVideoCall}>
                                Join
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="rightPanel">
                    {/* Correct way to load image from public folder */}
                    <img src="/logo3.png" alt="NexMeet Logo" />
                </div>
            </div>
        </>
    );
}

// export default withAuth(Home);
export default Home;
