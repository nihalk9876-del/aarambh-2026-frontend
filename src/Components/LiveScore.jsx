import { useState, useEffect } from 'react';
import { FaSyncAlt, FaTimes, FaExpand, FaTrophy, FaMinus, FaBolt } from 'react-icons/fa';
import { API_URLS } from '../configs/api';

const LiveScore = () => {
    // States: 'welcome', 'full', 'mini', 'closed'
    const [viewMode, setViewMode] = useState('welcome');
    const [scoreData, setScoreData] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_URL = API_URLS.SCORE;

    // Notification system
    const [notification, setNotification] = useState(null);

    const fetchScore = async (isInitial = false) => {
        try {
            if (isInitial) setLoading(true);
            const response = await fetch(API_URL + "?t=" + Date.now());
            if (!response.ok) throw new Error("Network response was not ok");
            const data = await response.json();

            const totalRuns = data.totalRuns ?? 0;
            const wickets = data.wickets ?? 0;
            const overs = data.overs || "0.0";
            const target = data.targetRun || 0;
            const ballsBowled = data.ballsBowled || 0;
            const totalOvers = data.totalOvers || 20;

            const striker = data.striker || { name: "Striker", runs: 0, balls: 0 };
            const nonStriker = data.nonStriker || { name: "Non-Striker", runs: 0, balls: 0 };
            const bowler = data.bowler || { name: "Bowler", wickets: 0, runsConceded: 0, oversBowled: 0 };

            let equation = null;
            if (target > 0) {
                const runsNeed = target - totalRuns;
                const maxBalls = totalOvers * 6;
                const ballsRem = maxBalls - ballsBowled;
                if (runsNeed > 0 && ballsRem > 0) {
                    equation = `Need ${runsNeed} runs in ${ballsRem} balls`;
                } else if (runsNeed <= 0) {
                    equation = "Target Chased! Win!";
                } else if (ballsRem <= 0) {
                    equation = "Match Completed";
                }
            }

            const adaptedData = {
                score: `${totalRuns}/${wickets}`,
                overs: overs,
                striker: striker,
                nonStriker: nonStriker,
                bowler: bowler,
                teamA: data.teamA || "Team A",
                teamB: data.teamB || "Team B",
                target: target > 0 ? target : "Setting Target",
                battingTeam: data.teamA,
                equation: equation,
                battingStats: data.battingStats || [],
                isLive: data.status !== 'completed'
            };

            setScoreData(prev => {
                if (prev) {
                    const prevRuns = parseInt(prev.score.split('/')[0]) || 0;
                    const newRuns = totalRuns;
                    const runDiff = newRuns - prevRuns;

                    const prevWickets = parseInt(prev.score.split('/')[1]) || 0;
                    const newWickets = wickets;
                    const wicketDiff = newWickets - prevWickets;

                    let msg = null;
                    let type = null;
                    const activeBat = adaptedData.striker.name;

                    if (wicketDiff > 0) {
                        msg = `WICKET! ${activeBat} is OUT!`;
                        type = "OUT";
                    } else if (runDiff === 4) {
                        msg = `FOUR! ${activeBat} hits a boundary!`;
                        type = "FOUR";
                    } else if (runDiff === 6) {
                        msg = `SIX! ${activeBat} smashes a SIX!`;
                        type = "SIX";
                    }

                    if (msg) {
                        setNotification({ msg, type });

                        // Push Browser Notification
                        if ("Notification" in window && Notification.permission === "granted") {
                            new Notification("🏏 Aarambh Live Update", {
                                body: `${msg}\nScore: ${totalRuns}/${wickets} (${overs} ov)`,
                                icon: "/favicon.ico", // Or any accessible icon path
                                silent: false
                            });
                        }

                        setTimeout(() => setNotification(null), 5000);
                    }
                }
                return adaptedData;
            });

        } catch (error) {
            console.error("Error fetching score:", error);
        } finally {
            if (isInitial) setLoading(false);
        }
    };

    useEffect(() => {
        fetchScore(true);
        const interval = setInterval(() => fetchScore(false), 2000);

        // Request Permission on Load (Works on most desktops)
        if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission();
        }

        return () => clearInterval(interval);
    }, []);

    // If undefined or explicitly offline
    if (!scoreData) return null;

    if (viewMode === 'closed') return null;

    // --- 1. WELCOME POPUP ---
    if (viewMode === 'welcome') {
        return (
            <div style={{
                position: 'fixed',
                top: 0, left: 0, width: '100%', height: '100%',
                background: 'rgba(0,0,0,0.85)',
                zIndex: 10000,
                display: 'flex', justifyContent: 'center', alignItems: 'center',
                backdropFilter: 'blur(8px)', animation: 'fadeIn 0.5s'
            }}>
                <div style={{
                    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                    border: '1px solid #334155',
                    borderRadius: '24px',
                    padding: '40px',
                    textAlign: 'center',
                    maxWidth: '90%', width: '450px',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
                }}>
                    <h1 style={{ color: '#f8fafc', fontSize: '2rem', marginBottom: '10px', fontWeight: '800' }}>
                        LIVE CRICKET
                    </h1>
                    <div style={{ color: '#94a3b8', marginBottom: '30px', fontSize: '1.1rem' }}>
                        {scoreData.teamA} vs {scoreData.teamB}
                    </div>

                    <div style={{ marginBottom: '30px' }}>
                        <div style={{ fontSize: '3.5rem', fontWeight: 'bold', color: '#fbbf24', lineHeight: 1 }}>
                            {scoreData.score}
                        </div>
                        <div style={{ color: '#64748b', marginTop: '5px', fontSize: '1.1rem' }}>
                            {scoreData.overs} Overs
                        </div>
                    </div>

                    <button onClick={() => {
                        setViewMode('full');
                        if ("Notification" in window) Notification.requestPermission();
                    }} style={{
                        background: '#3b82f6', color: 'white', border: 'none',
                        padding: '16px 40px', fontSize: '1.1rem', fontWeight: 'bold',
                        borderRadius: '50px', cursor: 'pointer',
                        boxShadow: '0 10px 20px -5px rgba(59, 130, 246, 0.5)',
                        transition: 'transform 0.2s'
                    }}>
                        Watch Live ➜
                    </button>
                    <br /><br />
                    <button onClick={() => setViewMode('closed')} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: "pointer" }}>Close</button>
                </div>
                <style>{`@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
            </div>
        );
    }

    // --- 2. MINI BAR ---
    if (viewMode === 'mini') {
        return (
            <div className="live-score-mini-container" style={{
                position: 'fixed', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
                background: '#1e293b', padding: '10px 20px', borderRadius: '50px',
                display: 'flex', gap: '20px', alignItems: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                border: '1px solid #334155', zIndex: 999
            }}>
                <div onClick={() => {
                    setViewMode('full');
                    if ("Notification" in window) Notification.requestPermission();
                }} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <div style={{ width: '10px', height: '10px', background: '#ef4444', borderRadius: '50%', animation: 'blink 1.5s infinite' }}></div>
                    <div style={{ color: '#f8fafc', fontWeight: 'bold' }}>{scoreData.score} <span style={{ color: '#64748b' }}>({scoreData.overs})</span></div>
                </div>
                <div onClick={() => {
                    setViewMode('full');
                    if ("Notification" in window) Notification.requestPermission();
                }} style={{ color: '#3b82f6', cursor: 'pointer' }}><FaExpand /></div>
            </div>
        );
    }

    // --- 3. FULL SCOREBOARD ---
    if (viewMode === 'full') {
        return (
            <div className="live-score-full-container" style={{
                position: 'fixed', bottom: '20px', right: '20px', width: '360px',
                background: '#0f172a', borderRadius: '16px', overflow: 'hidden',
                boxShadow: '0 20px 50px rgba(0,0,0,0.4)', border: '1px solid #334155',
                zIndex: 999, fontFamily: 'Inter, sans-serif'
            }}>
                {/* Current Bowler */}
                <div style={{ background: '#1e293b', padding: '12px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', border: '1px solid #334155' }}>
                    <div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase' }}>Current Bowler</div>
                        <div style={{ fontWeight: 'bold', color: '#f8fafc' }}>
                            {scoreData.bowler?.name || "Bowler"}
                            <span style={{ color: '#94a3b8', fontSize: '0.85rem', marginLeft: '8px' }}>
                                {scoreData.bowler?.wickets}-{scoreData.bowler?.runsConceded} ({scoreData.bowler?.oversBowled})
                            </span>
                        </div>
                    </div>
                    <div style={{ fontSize: '1.2rem' }}>⚾</div>
                </div>
                {/* Header */}
                <div style={{ background: '#1e293b', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%', animation: 'blink 1.5s infinite' }}></div>
                        <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: '600' }}>LIVE MATCH</span>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={() => setViewMode('mini')} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><FaMinus /></button>
                        <button onClick={() => setViewMode('closed')} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><FaTimes /></button>
                    </div>
                </div>

                {/* Score Section */}
                <div style={{ padding: '20px', textAlign: 'center', background: 'radial-gradient(circle at center, #1e293b 0%, #0f172a 100%)' }}>
                    <div style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '5px' }}>{scoreData.teamA} vs {scoreData.teamB}</div>
                    <div style={{ fontSize: '3.5rem', fontWeight: '800', color: '#f8fafc', lineHeight: 1 }}>{scoreData.score}</div>
                    <div style={{ color: '#64748b', fontSize: '1.1rem', marginTop: '5px' }}>{scoreData.overs} Overs</div>

                    {scoreData.equation && (
                        <div style={{ marginTop: '15px', background: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', padding: '8px 12px', borderRadius: '8px', fontSize: '0.9rem', display: 'inline-block' }}>
                            {scoreData.equation}
                        </div>
                    )}
                </div>

                {/* Notification Banner */}
                {notification && (
                    <div style={{ background: notification.type === 'OUT' ? '#ef4444' : '#f59e0b', color: 'black', padding: '8px', textAlign: 'center', fontWeight: 'bold', fontSize: '0.9rem', animation: 'slideDown 0.3s' }}>
                        {notification.msg}
                    </div>
                )}

                {/* Current Batsmen */}
                <div style={{ padding: '15px', background: '#0f172a' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase' }}>
                        <span>Batter</span>
                        <span>Runs (Balls)</span>
                    </div>

                    {/* Striker */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', padding: '10px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', borderLeft: '3px solid #3b82f6' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <span style={{ color: '#f8fafc', fontWeight: '600' }}>{scoreData.striker.name}</span>
                            <FaBolt color="#fbbf24" size={10} />
                        </div>
                        <div style={{ color: '#f8fafc', fontWeight: 'bold' }}>
                            {scoreData.striker.runs} <span style={{ color: '#64748b' }}>({scoreData.striker.balls})</span>
                        </div>
                    </div>

                    {/* Non-Striker */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', borderRadius: '8px' }}>
                        <div style={{ color: '#94a3b8' }}>{scoreData.nonStriker.name}</div>
                        <div style={{ color: '#94a3b8' }}>
                            {scoreData.nonStriker.runs} <span style={{ color: '#475569' }}>({scoreData.nonStriker.balls})</span>
                        </div>
                    </div>
                </div>

                {/* Top Batsmen Stats Table */}
                <div style={{ padding: '0 15px 15px 15px', borderTop: '1px solid #1e293b' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '10px', marginTop: '10px', textTransform: 'uppercase' }}>Top Performers</div>
                    {scoreData.battingStats.filter(p => p.runs > 0).sort((a, b) => b.runs - a.runs).slice(0, 3).map((stat, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '5px', color: '#cbd5e1' }}>
                            <span>{stat.name} {stat.status === 'out' ? '(out)' : ''}</span>
                            <span>{stat.runs} ({stat.balls})</span>
                        </div>
                    ))}
                    {scoreData.battingStats.length === 0 && <div style={{ color: '#475569', fontSize: '0.8rem', fontStyle: 'italic' }}>No stats yet...</div>}
                </div>

                <style>{`
                    @keyframes blink { 0% { opacity: 1; } 50% { opacity: 0.3; } 100% { opacity: 1; } }
                    @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                `}</style>
            </div>
        );
    }
    return null;
};

export default LiveScore;
