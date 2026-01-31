import React, { useState, useEffect } from 'react';
import { API_URLS } from '../configs/api';

// 💬 Comment Section Component
const CommentSection = React.memo(() => {
    const [comments, setComments] = useState([]);
    const [name, setName] = useState("");
    const [text, setText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchComments = async () => {
        try {
            const API_URL = API_URLS.COMMENTS;
            const res = await fetch(API_URL);
            const data = await res.json();
            setComments(data);
        } catch (err) { console.error("Error fetching comments"); }
    };

    useEffect(() => {
        fetchComments();
        const interval = setInterval(fetchComments, 3000);
        return () => clearInterval(interval);
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name || !text || isSubmitting) return;
        setIsSubmitting(true);
        try {
            const API_URL = API_URLS.COMMENTS;
            await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: name, text })
            });
            setText("");
            fetchComments();
        } catch (err) { console.error("Error posting comment"); }
        finally { setIsSubmitting(false); }
    };

    return (
        <div style={{ background: '#0f172a', borderRadius: '20px', padding: '25px', border: '1px solid #334155', display: 'flex', flexDirection: 'column', height: '450px' }}>
            <h3 style={{ marginTop: 0, color: '#3b82f6', borderBottom: '1px solid #1e293b', paddingBottom: '15px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                💬 Fan Chat
            </h3>

            {/* Scrollable Comments */}
            <div style={{ flex: 1, overflowY: 'auto', marginBottom: '15px', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '5px' }}>
                {comments.length > 0 ? comments.map((c, i) => (
                    <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 'bold', color: '#f8fafc', fontSize: '0.9rem' }}>{c.username}</span>
                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div style={{ fontSize: '0.9rem', color: '#94a3b8', lineHeight: '1.4' }}>{c.text}</div>
                    </div>
                )) : <div style={{ color: '#475569', textAlign: 'center', marginTop: '50px' }}>No messages yet. Start the conversation!</div>}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <input
                    type="text" placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)}
                    style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', padding: '10px', color: 'white', outline: 'none', fontSize: '0.85rem' }}
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                        type="text" placeholder="Say something..." value={text} onChange={(e) => setText(e.target.value)}
                        style={{ flex: 1, background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', padding: '10px', color: 'white', outline: 'none', fontSize: '0.85rem' }}
                    />
                    <button type="submit" disabled={isSubmitting} style={{ background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', padding: '0 20px', fontWeight: 'bold', cursor: 'pointer', opacity: isSubmitting ? 0.5 : 1 }}>
                        Send
                    </button>
                </div>
            </form>
        </div>
    );
});

const SwarajyaSection = () => {
    const API_URL = API_URLS.SCORE;
    const [matchData, setMatchData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(Date.now());

    const fetchScore = async (isInitial = false) => {
        try {
            if (isInitial) setLoading(true);
            const response = await fetch(API_URL);
            if (response.ok) {
                const data = await response.json();
                console.log("📡 Live Match Data:", data);
                setMatchData(data);
            }
        } catch (error) {
            console.error("Fetch error:", error);
        } finally {
            if (isInitial) setLoading(false);
        }
    };

    useEffect(() => {
        fetchScore(true);
        const interval = setInterval(() => fetchScore(false), 2000);
        const timer = setInterval(() => setCurrentTime(Date.now()), 100);
        return () => {
            clearInterval(interval);
            clearInterval(timer);
        };
    }, []);

    if (loading && !matchData) {
        return (
            <div style={{
                textAlign: 'center', color: '#888', padding: '100px',
                background: '#0f172a', borderRadius: '24px', margin: '20px',
                border: '1px solid #1e293b'
            }}>
                <div style={{ fontSize: '3rem', marginBottom: '20px' }}>🏏</div>
                <div style={{ color: '#fff', fontSize: '1.2rem', fontWeight: '600' }}>Initializing Live Scoreboard...</div>
                <div style={{ color: '#64748b', marginTop: '10px' }}>Connecting to match server...</div>
            </div>
        );
    }

    if (!matchData) return null;

    // Derived Stats
    const totalRuns = matchData.totalRuns ?? 0;
    const wickets = matchData.wickets ?? 0;
    const overs = matchData.overs ?? 0;
    const striker = matchData.striker || { name: "Striker", runs: 0, balls: 0 };
    const nonStriker = matchData.nonStriker || { name: "Non-Striker", runs: 0, balls: 0 };
    const battingStats = matchData.battingStats || [];
    const topScorers = [...battingStats].filter(p => (p.runs ?? 0) > 0).sort((a, b) => (b.runs ?? 0) - (a.runs ?? 0));
    const floatOvers = parseFloat(overs) || 0;
    const crr = floatOvers > 0 ? (totalRuns / floatOvers).toFixed(2) : "0.00";

    // Equation
    let equation = "In Progress";
    const targetRun = matchData.targetRun ?? 0;
    if (targetRun > 0) {
        const runsNeed = targetRun - totalRuns;
        const totalBalls = (matchData.totalOvers || 20) * 6;
        const ballsBowled = matchData.ballsBowled || 0;
        const ballsRem = totalBalls - ballsBowled;
        if (runsNeed <= 0) equation = "Target Chased! Win!";
        else equation = `Need ${runsNeed} runs in ${Math.max(0, ballsRem)} balls`;
    }
    // Slogan Expiry Logic (1 minute)
    const isSloganActive = (timestamp) => {
        if (!timestamp) return false;
        const diff = currentTime - new Date(timestamp).getTime();
        return diff < 60000; // 1 minute
    };

    const sloganActive = isSloganActive(matchData.sloganTimestamp);

    return (
        <div style={{ width: '100%', maxWidth: '1400px', margin: '0 auto', color: 'white', padding: '15px', boxSizing: 'border-box', overflowX: 'hidden' }}>

            <div className="swarajya-grid">

                {/* LEFT COLUMN: Slogan & Batting Card */}
                <div className="swarajya-left-col">

                    {/* Redundant marquee removed for unified section below scorecard */}

                    {/* Batting Card */}
                    <div className="swarajya-card batting-card">
                        <h3 className="card-title">
                            <span style={{ fontSize: '1.5rem' }}>📋</span> Full Scorecard
                        </h3>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '15px', borderBottom: '1px solid #334155', paddingBottom: '10px' }}>
                            <span>Batsman Name</span>
                            <span>Runs (Balls)</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {battingStats.length > 0 ? battingStats.map((p, i) => (
                                <div key={i} style={{
                                    display: 'flex', justifyContent: 'space-between', padding: '12px 15px',
                                    borderRadius: '12px',
                                    background: p.status === 'batting' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(0,0,0,0.2)',
                                    border: p.status === 'batting' ? '1px solid #3b82f6' : '1px solid #1e293b',
                                    color: p.status === 'out' ? '#64748b' : '#f8fafc',
                                    opacity: p.status === 'out' ? 0.7 : 1,
                                    transition: 'all 0.3s ease'
                                }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ color: '#475569', fontSize: '0.8rem' }}>{i + 1}.</span>
                                        <span style={{ textDecoration: p.status === 'out' ? 'line-through' : 'none' }}>{p.name}</span>
                                        {p.status === 'batting' && <span style={{ color: '#3b82f6', fontSize: '1rem' }}>🏏</span>}
                                        {p.status === 'out' && (
                                            <span style={{
                                                fontSize: '0.8rem',
                                                color: '#ef4444',
                                                textDecoration: 'none',
                                                fontStyle: 'normal',
                                                fontWeight: 'bold',
                                                background: 'rgba(239, 68, 68, 0.1)',
                                                padding: '2px 8px',
                                                borderRadius: '4px',
                                                marginLeft: '10px'
                                            }}>
                                                {p.dismissalType ? (
                                                    p.dismissalType === 'caught' ? `Caught ${p.fielder || 'Fielder'} b ${p.bowlerName || 'Bowler'}` :
                                                        p.dismissalType === 'stumped' ? `Stumped ${p.fielder || 'Keeper'} b ${p.bowlerName || 'Bowler'}` :
                                                            p.dismissalType === 'runout' ? `Run Out (${p.fielder || 'Fielder'})` :
                                                                p.dismissalType === 'bowled' ? `Bowled b ${p.bowlerName || 'Bowler'}` :
                                                                    p.dismissalType === 'hitwicket' ? `Hit Wicket b ${p.bowlerName || 'Bowler'}` : 'OUT'
                                                ) : 'OUT'}
                                            </span>
                                        )}
                                    </span>
                                    <span style={{ fontWeight: '800', fontSize: '1.1rem' }}>
                                        {p.runs} <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '400' }}>({p.balls})</span>
                                    </span>
                                </div>
                            )) : <div style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>Match starting soon...</div>}
                        </div>
                    </div>

                    {/* 📺 Dedicated Slogan Section (Transient - 2 Min) */}
                    <div className="slogan-section-container">
                        {/* DEBUG DATA: {matchData.slogan ? 'Slogan Found' : 'No Slogan'} | Active: {sloganActive ? 'Yes' : 'No'} */}
                        {matchData.slogan && sloganActive ? (
                            <div className="slogan-alert-box">
                                <div className="alert-header">🚨 EVENT ALERT 🚨</div>
                                <div className="alert-content-glitch">
                                    {matchData.slogan}
                                </div>
                                <div className="alert-footer">This highlight will stay for 1 minute</div>

                                {/* Countdown Progress Bar */}
                                <div className="progress-bar-container">
                                    <div className="progress-fill" style={{
                                        width: `${Math.max(0, 100 - ((currentTime - new Date(matchData.sloganTimestamp).getTime()) / 600))}%`
                                    }}></div>
                                </div>
                            </div>
                        ) : (
                            <div className="slogan-waiting-box">
                                <div className="waiting-text">📢 Waiting for next big moment...</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT COLUMN: Scordcard Summary & Top Players */}
                <div className="swarajya-right-col">

                    {/* Main Scorecard (Summary) */}
                    <div className="swarajya-card main-score-summary">
                        {/* Decorative Bat background */}
                        <div className="bg-icon-decor">🏏</div>

                        <div className="summary-header">
                            <div className="teams-label">
                                {matchData.teamA} VS {matchData.teamB}
                            </div>
                            <div className="live-badge">LIVE</div>
                        </div>

                        <div className="score-display-flex">
                            <div className="runs-container">
                                <div className="total-runs-text">
                                    {totalRuns}/{wickets}
                                </div>
                                <div className="overs-text">
                                    {overs} <span className="label-small">Overs (CRR: {crr})</span>
                                </div>
                            </div>

                            {/* ON STRIKE / NON-STRIKER DETAILS */}
                            <div className="batsmen-details-container">
                                <div className="player-stat-box striker-box">
                                    <div className="status-label">ON STRIKE ⚡</div>
                                    <div className="player-name">{striker.name}</div>
                                    <div className="player-runs">
                                        {striker.runs} <span className="balls-label">({striker.balls})</span>
                                    </div>
                                </div>
                                <div className="player-stat-box non-striker-box">
                                    <div className="status-label">NON-STRIKER</div>
                                    <div className="player-name">{nonStriker.name}</div>
                                    <div className="player-runs">
                                        {nonStriker.runs} <span className="balls-label">({nonStriker.balls})</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {targetRun > 0 && (
                            <div className="equation-box">
                                <div className="eq-label">Match Equation</div>
                                <div className="eq-text">Need {targetRun - totalRuns} runs in {Math.max(0, ((matchData.totalOvers || 20) * 6) - (matchData.ballsBowled || 0))} balls</div>
                            </div>
                        )}
                    </div>

                    {/* Top Performers */}
                    <div className="swarajya-card top-performers-card">
                        <h3 className="card-title-gold">
                            🏆 Top Performers
                        </h3>
                        {topScorers.slice(0, 3).length > 0 ? topScorers.slice(0, 3).map((p, i) => (
                            <div key={i} className="performer-row">
                                <div className={`rank-badge ${i === 0 ? 'rank-1' : ''}`}>
                                    {i + 1}
                                </div>
                                <div className="player-info">
                                    <div className="name">{p.name}</div>
                                    <div className="stats">{p.runs} Runs ({p.balls} balls)</div>
                                </div>
                                {i === 0 && <span className="star-icon">⭐</span>}
                            </div>
                        )) : <div className="no-data-text">Tournament Leaders will appear here</div>}
                    </div>

                    {/* Match Info Strip */}
                    <div className="info-strip">
                        <div className="info-box">
                            <div className="lbl">Format</div>
                            <div className="val">{matchData.totalOvers || 20} Overs</div>
                        </div>
                        <div className="info-box">
                            <div className="lbl">Extras</div>
                            <div className="val">
                                {Number(matchData.extras?.wides || 0) + Number(matchData.extras?.noBalls || 0) + Number(matchData.extras?.byes || 0) + Number(matchData.extras?.legByes || 0)}
                                <span style={{ fontSize: '0.6rem', color: '#64748b', display: 'block', fontWeight: 'normal' }}>
                                    (W:{matchData.extras?.wides || 0} NB:{matchData.extras?.noBalls || 0} B:{matchData.extras?.byes || 0} LB:{matchData.extras?.legByes || 0})
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Chat Section */}
                    <CommentSection />

                </div>
            </div>

            {/* Comprehensive Dynamic Styles */}
            <style>{`
                /* Base Grid & Layout */
                .swarajya-grid {
                    display: grid;
                    grid-template-columns: 1.2fr 1fr;
                    gap: 30px;
                    width: 100%;
                }
                .swarajya-left-col, .swarajya-right-col {
                    display: flex;
                    flex-direction: column;
                    gap: 30px;
                }
                .swarajya-card {
                    background: #1e293b;
                    border-radius: 16px;
                    padding: 25px;
                    border: 1px solid #334155;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.3);
                }

                /* 🗞️ Breaking News Styles */
                .breaking-news-card {
                    background: #991b1b;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    overflow: hidden;
                    border: 1px solid #dc2626;
                    box-shadow: 0 0 20px rgba(220, 38, 38, 0.4), inset 0 0 15px rgba(255, 255, 255, 0.1);
                    margin-bottom: 30px;
                    position: relative;
                }
                .breaking-badge {
                    background: #fff;
                    color: #991b1b;
                    padding: 12px 20px;
                    font-weight: 900;
                    font-size: 0.85rem;
                    letter-spacing: 1px;
                    z-index: 5;
                    box-shadow: 5px 0 15px rgba(0,0,0,0.2);
                    position: relative;
                }
                .breaking-badge::after {
                    content: '';
                    position: absolute;
                    top: 0; right: -15px;
                    border-left: 15px solid #fff;
                    border-bottom: 45px solid transparent;
                }
                .marquee-container {
                    flex: 1;
                    padding: 0 15px;
                    overflow: hidden;
                    white-space: nowrap;
                    background: repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.05) 10px, rgba(0,0,0,0.05) 20px);
                }
                .marquee-text {
                    display: inline-block;
                    padding-left: 100%;
                    animation: marquee 12s linear infinite, fireGlitch 0.3s infinite;
                    color: #fff;
                    font-weight: 950;
                    font-size: 1.5rem;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    text-shadow: 2px 2px 0px #000;
                }
                @keyframes marquee {
                    0% { transform: translate(0, 0); }
                    100% { transform: translate(-100%, 0); }
                }
                @keyframes fireGlitch {
                    0% { text-shadow: 2px 2px 0 #ff4d4d, -2px -1px 0 #3b82f6; }
                    25% { text-shadow: -2px 1px 0 #ff4d4d, 2px 2px 0 #3b82f6; }
                    50% { text-shadow: 2px -2px 0 #ff4d4d, -1px 2px 0 #3b82f6; }
                    75% { text-shadow: -1px -2px 0 #ff4d4d, 1px -1px 0 #3b82f6; }
                    100% { text-shadow: 2px 2px 0 #ff4d4d, -2px -1px 0 #3b82f6; }
                }

                /* 🚨 Slogan Alert Box Styles (High Impact) */
                .slogan-section-container {
                    margin-top: 30px;
                    min-height: 280px;
                }
                .slogan-alert-box {
                    background: #ed1c1c;
                    border: 6px solid #fff;
                    border-radius: 24px;
                    padding: 40px 20px;
                    text-align: center;
                    box-shadow: 0 0 50px rgba(237, 28, 28, 0.7);
                    animation: newsFlash 1s infinite alternate;
                    position: relative;
                    overflow: hidden;
                    min-height: 280px;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                }
                .slogan-waiting-box {
                    background: rgba(255,255,255,0.03);
                    border: 2px dashed rgba(255,255,255,0.1);
                    border-radius: 24px;
                    height: 280px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    color: #64748b;
                }
                .progress-bar-container {
                    position: absolute;
                    bottom: 0; left: 0; width: 100%; height: 8px;
                    background: rgba(0,0,0,0.2);
                }
                .progress-fill {
                    height: 100%;
                    background: #facc15;
                    transition: width 1s linear;
                }
                .alert-header {
                    font-size: 1.5rem;
                    font-weight: 950;
                    color: #fff;
                    text-transform: uppercase;
                    letter-spacing: 8px;
                    margin-bottom: 25px;
                    background: rgba(0,0,0,0.3);
                    padding: 5px 20px;
                    border-radius: 50px;
                }
                .alert-content-glitch {
                    font-size: 4rem;
                    font-weight: 950;
                    color: #fff;
                    text-transform: uppercase;
                    line-height: 1.1;
                    animation: glitchZoom 0.3s infinite alternate;
                    text-shadow: 5px 5px 0 #000, -2px -2px 0 #3b82f6;
                    margin-bottom: 25px;
                    max-width: 90%;
                    word-wrap: break-word;
                }
                @keyframes newsFlash {
                    0% { background: #ed1c1c; }
                    100% { background: #991b1b; }
                }
                @keyframes glitchZoom {
                    0% { transform: scale(1); filter: contrast(100%); }
                    100% { transform: scale(1.05) skew(1deg); filter: contrast(150%); }
                }

                .card-title {
                    margin-top: 0;
                    color: #f8fafc;
                    font-size: 1.5rem;
                    margin-bottom: 20px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                /* Score Summary Specifics */
                .main-score-summary {
                    background: linear-gradient(135deg, #1e293b, #0f172a);
                    padding: 30px;
                    position: relative;
                    overflow: hidden;
                }
                .bg-icon-decor {
                    position: absolute;
                    top: -10px;
                    right: -10px;
                    font-size: 10rem;
                    color: rgba(255,255,255,0.02);
                    pointer-events: none;
                    transform: rotate(-15deg);
                }
                .summary-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 25px;
                }
                .teams-label {
                    color: #94a3b8;
                    font-size: 1.1rem;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: 2px;
                }
                .live-badge {
                    padding: 6px 14px;
                    background: #3b82f6;
                    color: white;
                    border-radius: 6px;
                    font-size: 0.75rem;
                    font-weight: 900;
                }
                .score-display-flex {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 20px;
                }
                .total-runs-text {
                    font-size: 6rem;
                    font-weight: 900;
                    color: #fff;
                    letter-spacing: -3px;
                    line-height: 1;
                }
                .overs-text {
                    font-size: 2rem;
                    color: #cbd5e1;
                    marginTop: 12px;
                    font-weight: 600;
                }
                .label-small {
                    font-size: 1.2rem;
                    color: #64748b;
                    font-weight: 400;
                }
                .batsmen-details-container {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    min-width: 200px;
                }
                .player-stat-box {
                    padding: 15px;
                    border-radius: 15px;
                }
                .striker-box {
                    background: rgba(59, 130, 246, 0.15);
                    border: 1px solid #3b82f6;
                }
                .non-striker-box {
                    background: rgba(255, 255, 255, 0.03);
                    border: 1px solid #334155;
                }
                .status-label {
                    font-size: 0.65rem;
                    text-transform: uppercase;
                    font-weight: 900;
                    margin-bottom: 4px;
                    letter-spacing: 1px;
                }
                .striker-box .status-label { color: #60a5fa; }
                .non-striker-box .status-label { color: #94a3b8; }
                .player-name {
                    font-weight: 800;
                    font-size: 1.3rem;
                    color: #fff;
                }
                .non-striker-box .player-name { font-size: 1.1rem; color: #cbd5e1; }
                .player-runs {
                    font-size: 1.6rem;
                    font-weight: 900;
                    color: #fbbf24;
                }
                .non-striker-box .player-runs { font-size: 1.2rem; color: #cbd5e1; }
                .balls-label {
                    font-size: 1rem;
                    color: #94a3b8;
                    font-weight: 400;
                }

                .equation-box {
                    background: rgba(234, 179, 8, 0.1);
                    border: 1px solid #eab308;
                    padding: 18px;
                    border-radius: 15px;
                    color: #facc15;
                    margin-top: 25px;
                }
                .eq-label { font-size: 0.8rem; text-transform: uppercase; margin-bottom: 6px; font-weight: 800; opacity: 0.9; }
                .eq-text { font-size: 1.5rem; font-weight: 900; }

                /* Top Performers */
                .card-title-gold {
                    margin-top: 0;
                    color: #facc15;
                    border-bottom: 1px solid #1e293b;
                    padding-bottom: 15px;
                    margin-bottom: 20px;
                    font-size: 1.3rem;
                }
                .performer-row {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    margin-bottom: 12px;
                    background: rgba(255,255,255,0.02);
                    padding: 15px;
                    border-radius: 12px;
                    border: 1px solid #1e293b;
                }
                .rank-badge {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    background: rgba(59, 130, 246, 0.1);
                    color: #3b82f6;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 900;
                    font-size: 1.1rem;
                }
                .rank-1 { background: #facc15; color: #000; }
                .player-info .name { font-weight: 800; font-size: 1.1rem; color: #f8fafc; }
                .player-info .stats { font-size: 0.9rem; color: #64748b; }
                .star-icon { font-size: 1.8rem; }
                .no-data-text { color: #475569; textAlign: center; padding: 10px; }

                /* Info Strip */
                .info-strip { display: flex; gap: 15px; margin-bottom: 10px; }
                .info-box { flex: 1; background: #1e293b; padding: 15px; border-radius: 12px; border: 1px solid #334155; text-align: center; }
                .info-box .lbl { font-size: 0.7rem; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
                .info-box .val { font-weight: bold; }

                /* 📱 MOBILE RESPONSIVE OVERRIDES */
                @media (max-width: 900px) {
                    .swarajya-grid {
                        grid-template-columns: 1fr;
                        gap: 20px;
                    }
                    .swarajya-card {
                        padding: 15px;
                    }

                    /* Breaking News Mobile */
                    .breaking-news-card {
                        margin-bottom: 20px;
                    }
                    .breaking-badge {
                        padding: 10px 15px;
                        font-size: 0.75rem;
                    }
                    .marquee-text {
                        font-size: 1rem;
                        animation-duration: 10s;
                    }

                    /* Total Score Scaling */
                    .total-runs-text {
                        font-size: 3.5rem;
                        letter-spacing: -1.5px;
                    }
                    .overs-text {
                        font-size: 1.3rem;
                        margin-top: 5px;
                    }
                    .label-small {
                        font-size: 0.8rem;
                    }

                    /* Flip scorecard summary to column to prevent overlap */
                    .score-display-flex {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 25px;
                    }
                    .batsmen-details-container {
                        width: 100%;
                        min-width: unset;
                    }
                    .player-stat-box {
                        padding: 12px;
                    }
                    .eq-text {
                        font-size: 1.2rem;
                    }
                }

                @media (max-width: 450px) {
                    .total-runs-text {
                        font-size: 3rem;
                    }
                    .teams-label {
                        font-size: 0.9rem;
                        letter-spacing: 1px;
                    }
                    .card-title {
                        font-size: 1.2rem;
                    }
                    .player-name {
                        font-size: 1.1rem;
                    }
                    .player-runs {
                        font-size: 1.3rem;
                    }
                }
            `}</style>
        </div>
    );
};

export default SwarajyaSection;
