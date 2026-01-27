import React from 'react';
import { Link, useNavigate } from "react-router-dom";

export default function Landing() {

    const router = useNavigate();

    return (
        <div className="landingPageContainer">

            {/* ===== Landing Navbar ===== */}
            <nav className="landingNav">
                <div className="navHeader">
                    <h1>NexMeet</h1>
                </div>

                <div className="navList">
                    <p className="navBtn guestBtn" onClick={() => router("/aljk23")}>
                        Join as Guest
                    </p>

                    <p className="navBtn registerBtn" onClick={() => router("/auth")}>
                        Register
                    </p>

                    <div className="navBtn loginBtn" onClick={() => router("/auth")} role="button">
                        Login
                    </div>
                </div>
            </nav>

            {/* ===== Landing Section ===== */}
            <div className="landingMainContainer">
                <div className='content'>
                    <span style={{ color: "#FF9839" }}>Connect.</span> Collaborate. Communicate.
                    <p>Cover distance with NexMeet.</p>

                    <div className="getStartedBtn">
                        <Link role='button' to={"/auth"}>Get Started</Link>
                    </div>
                </div>

                <div className='photo'></div>
            </div>
        </div>
    );
};
