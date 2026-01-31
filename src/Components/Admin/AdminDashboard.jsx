import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../Styles/Admin.css';
import { API_URLS } from '../../configs/api';

const AdminDashboard = () => {
    const navigate = useNavigate();

    // Initial State
    const [gameState, setGameState] = useState({
        teamA: 'Team A',
        teamB: 'Team B',
        totalRuns: 0,
        wickets: 0,
        overs: 0.0,
        ballsBowled: 0,
        targetRun: 0,
        totalOvers: 20,
        status: 'live',
        striker: { name: 'Striker', runs: 0, balls: 0 },
        nonStriker: { name: 'Non-Striker', runs: 0, balls: 0 },
        bowler: { name: 'Bowler', wickets: 0, runsConceded: 0, oversBowled: 0 },
        extras: { wides: 0, noBalls: 0 },
        battingStats: []
    });

    // Sync Status State
    const [syncStatus, setSyncStatus] = useState('ideal'); // ideal, syncing, error

    useEffect(() => {
        const isAuth = localStorage.getItem('adminAuth');
        if (!isAuth) navigate('/admin');

        // Fetch ONCE on load to get starting state
        fetchScore();

        // We DO NOT poll in Admin. Admin is the source of truth.
        // Polling would overwrite the admin's local changes before they save.
    }, [navigate]);

    const fetchScore = async () => {
        try {
            const API_URL = API_URLS.SCORE;
            const res = await fetch(API_URL);
            const data = await res.json();
            if (data && data._id) {
                setGameState(data);
            }
        } catch (err) {
            console.error("Failed to fetch score");
        }
    };

    const pushUpdate = async (newState) => {
        setGameState(newState); // Master update
        setSyncStatus('syncing');
        try {
            const API_URL = API_URLS.SCORE_UPDATE;
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newState),
            });
            const result = await response.json();
            if (result.success) {
                setTimeout(() => setSyncStatus('ideal'), 500);
            }
        } catch (err) {
            console.error('Error syncing score');
            setSyncStatus('error');
        }
    };

    // --- Scoring Engine Logic ---

    // 📢 Automated Slogan Logic (User Defined Variants)
    const AUTO_SLOGANS = {
        out: ["That’s it! Timber down! 🔥", "Big wicket falls! Game on!"],
        six: ["Into the crowd… SIX! 🚀", "Maximum power, maximum runs! 💣"],
        four: ["Cracks the gap — FOUR!", "Pure timing, sweet FOUR!"],
        caught: ["Straight to the hands — taken! 🧤", "Safe catch, batter walks back!"],
        break: ["Time for a breather! ⏸️", "Short break, big plans ahead!"],
        wide: ["Too wide to handle! ➡️", "Pressure shot, wide ball!"],
        nb: ["Over the line — NO BALL! 🚨", "Free hit loading! ⚠️"],
        over: ["End of the over — tension builds!", "One over done, many stories told!"],
        freehit: ["No risk now — go big! 💥", "Free hit, full attack!"],
        win: ["And that seals the victory! 🏆", "What a finish — champions rise!"],
        two: ["Brilliant running — two more!", "Coming back for the second! 🏃‍♂️"]
    };

    const triggerAutoSlogan = (state, category) => {
        const variants = AUTO_SLOGANS[category];
        if (variants) {
            state.slogan = variants[Math.floor(Math.random() * variants.length)];
            state.sloganTimestamp = new Date().toISOString();
        }
    };

    const handleAddRun = (runValue, isExtra = false) => {
        const state = JSON.parse(JSON.stringify(gameState));
        runValue = Number(runValue);
        state.totalRuns = (Number(state.totalRuns) || 0) + runValue;

        // Auto Slogans for 4s, 6s, 2s
        if (runValue === 4) triggerAutoSlogan(state, 'four');
        else if (runValue === 6) triggerAutoSlogan(state, 'six');
        else if (runValue === 2) triggerAutoSlogan(state, 'two');
        state.ballsBowled = (Number(state.ballsBowled) || 0);

        if (!isExtra) {
            state.ballsBowled += 1;
            state.striker.runs = (Number(state.striker.runs) || 0) + runValue;
            state.striker.balls = (Number(state.striker.balls) || 0) + 1;

            if (!state.bowler) state.bowler = { name: 'Bowler', wickets: 0, runsConceded: 0, oversBowled: 0 };
            state.bowler.runsConceded = (Number(state.bowler.runsConceded) || 0) + runValue;

            updateBattingCard(state.battingStats, state.striker);
        }

        const balls = state.ballsBowled;
        state.overs = parseFloat(`${Math.floor(balls / 6)}.${balls % 6}`);

        // Chasing Win logic
        if (state.targetRun > 0 && state.totalRuns >= state.targetRun) {
            state.status = 'completed';
            triggerAutoSlogan(state, 'win');
            alert(`Match Finished! ${state.teamA} has chased the target.`);
        }

        // Overs Completed logic
        const maxBalls = (state.totalOvers || 20) * 6;
        if (state.ballsBowled >= maxBalls) {
            if (state.targetRun > 0 && state.totalRuns < state.targetRun) {
                state.status = 'completed';
                triggerAutoSlogan(state, 'win'); // Winner is opponent
                alert("Match Over! Overs completed.");
            } else if (state.targetRun === 0) {
                state.status = 'completed';
                state.slogan = `Innings Over! Target: ${state.totalRuns + 1}`;
                alert("Innings Over! Overs completed. Click 'Next Inning' to start the chase.");
            }
        }

        // Swap Logic (Odd Runs)
        const isOddRun = runValue % 2 !== 0;
        const isOverEnd = balls % 6 === 0 && balls > 0 && !isExtra;

        if (isOddRun) {
            [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
        }

        if (isOverEnd) {
            [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
            if (state.bowler) state.bowler.oversBowled = (Number(state.bowler.oversBowled) || 0) + 1;
            triggerAutoSlogan(state, 'over');
        }

        pushUpdate(state);
    };

    const updateBattingCard = (stats, playerObj) => {
        const existingIndex = stats.findIndex(p => p.name === playerObj.name);
        if (existingIndex > -1) {
            stats[existingIndex].runs = playerObj.runs;
            stats[existingIndex].balls = playerObj.balls;
            stats[existingIndex].status = "batting";
        } else {
            stats.push({ name: playerObj.name, runs: playerObj.runs, balls: playerObj.balls, status: "batting" });
        }
    };



    const handleExtra = (type, runsFromBat = 0) => {
        let state = JSON.parse(JSON.stringify(gameState));
        runsFromBat = Number(runsFromBat);
        const extraRun = (type === 'wide' || type === 'nb') ? 1 : 0;
        const totalThisBall = extraRun + runsFromBat;

        state.totalRuns = (Number(state.totalRuns) || 0) + totalThisBall;

        if (!state.bowler) state.bowler = { name: 'Bowler', wickets: 0, runsConceded: 0, oversBowled: 0 };
        if (!state.extras) state.extras = { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0 };

        if (type === 'wide') {
            state.extras.wides += 1;
            state.bowler.runsConceded += totalThisBall;
            triggerAutoSlogan(state, 'wide');
        } else if (type === 'nb') {
            state.extras.noBalls += 1;
            state.bowler.runsConceded += totalThisBall;
            state.striker.runs += runsFromBat;
            triggerAutoSlogan(state, 'nb');
        }
        else if (type === 'bye') {
            state.extras.byes += runsFromBat;
            state.ballsBowled += 1;
        } else if (type === 'legBye') {
            state.extras.legByes += runsFromBat;
            state.ballsBowled += 1;
        } else if (type === 'penalty') {
            state.extras.penalty += 5;
            state.totalRuns += 4; // penalty is usually 5, but let's follow user's 5 runs rule
            // Correction: user said Typically 5 runs. Let's add 5.
            state.totalRuns = (state.totalRuns - totalThisBall) + 5;
        }

        // Swap for odd runs off bat in NB/Byes/LegByes
        if (runsFromBat % 2 !== 0) {
            [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
        }

        // Handle Over ends for Byes/LegByes
        if (type === 'bye' || type === 'legBye') {
            state.striker.balls += 1;
            const balls = state.ballsBowled;
            state.overs = parseFloat(`${Math.floor(balls / 6)}.${balls % 6}`);
            if (balls % 6 === 0) {
                [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
                state.bowler.oversBowled += 1;
            }
        }

        pushUpdate(state);
    };

    const handleComplexWicket = (type) => {
        let state = JSON.parse(JSON.stringify(gameState));
        state.wickets = (Number(state.wickets) || 0) + 1;
        state.ballsBowled = (Number(state.ballsBowled) || 0) + 1;

        let fielderName = "";
        if (type === 'caught' || type === 'runout' || type === 'stumped') {
            fielderName = prompt(`Who performed the ${type}? (Name of fielder/keeper)`, "Fielder") || "Fielder";
        }

        if (!state.bowler) state.bowler = { name: 'Bowler', wickets: 0, runsConceded: 0, oversBowled: 0 };

        if (['bowled', 'caught', 'stumped', 'hitwicket'].includes(type)) {
            state.bowler.wickets = (Number(state.bowler.wickets) || 0) + 1;
        }

        state.striker.balls = (Number(state.striker.balls) || 0) + 1;

        const currentBowler = state.bowler?.name || "Bowler";

        // Update history with dismissal details
        const idx = state.battingStats.findIndex(p => p.name === state.striker.name);
        const outData = {
            name: state.striker.name,
            runs: state.striker.runs,
            balls: state.striker.balls,
            status: "out",
            dismissalType: type,
            fielder: fielderName,
            bowlerName: currentBowler
        };

        if (idx > -1) {
            state.battingStats[idx] = outData;
        } else {
            state.battingStats.push(outData);
        }

        if (state.wickets >= 10) {
            state.status = 'completed';
            if (state.targetRun > 0) {
                state.slogan = `MATCH OVER! ${state.teamB} won by ${state.targetRun - state.totalRuns - 1} runs! 🎉`;
                alert(`ALL OUT! Match finished. ${state.teamB} won.`);
            } else {
                state.slogan = `ALL OUT! ${state.teamA} scored ${state.totalRuns}. Target: ${state.totalRuns + 1}`;
                alert("ALL OUT! Innings finished. Click 'Next Inning' to start the chase.");
            }
        } else {
            // Reset striker name for next player
            state.striker = { name: "New Batsman", runs: 0, balls: 0 };
        }

        // Auto Slogan for wicket
        if (type === 'caught') triggerAutoSlogan(state, 'caught');
        else if (type === 'runout') state.slogan = "RUN OUT! Close call!";
        else triggerAutoSlogan(state, 'out');

        const balls = state.ballsBowled;
        state.overs = parseFloat(`${Math.floor(balls / 6)}.${balls % 6}`);
        if (balls % 6 === 0) {
            [state.striker, state.nonStriker] = [state.nonStriker, state.striker];
            state.bowler.oversBowled = (Number(state.bowler.oversBowled) || 0) + 1;
        }

        pushUpdate(state);
    };

    // --- Inning & Match Management ---
    const handleNewInnings = () => {
        if (!window.confirm("Start 2nd Innings? This will set the target and reset current score.")) return;

        const newState = {
            ...gameState,
            teamA: gameState.teamB, // Swap teams
            teamB: gameState.teamA,
            targetRun: gameState.totalRuns + 1, // Set target
            totalRuns: 0,
            wickets: 0,
            overs: 0,
            ballsBowled: 0,
            status: 'live',
            striker: { name: 'New Batsman', runs: 0, balls: 0 },
            nonStriker: { name: 'New Batsman', runs: 0, balls: 0 },
            bowler: { name: 'Bowler', wickets: 0, runsConceded: 0, oversBowled: 0 },
            extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0 },
            slogan: `Innings 2: Need ${gameState.totalRuns + 1} to win!`,
            battingStats: [] // Fresh scorecard for 2nd innings
        };
        setGameState(newState);
        pushUpdate(newState);
    };

    const handleNewMatch = async () => {
        if (!window.confirm("CRITICAL: This will DELETE all previous score history and fan comments. Proceed?")) return;

        try {
            const API_URL = API_URLS.MATCH_RESET;
            await fetch(API_URL, { method: 'POST' });

            const newState = {
                teamA: 'Team A',
                teamB: 'Team B',
                totalRuns: 0,
                wickets: 0,
                overs: 0.0,
                ballsBowled: 0,
                targetRun: 0,
                totalOvers: 20,
                status: 'live',
                striker: { name: 'Striker', runs: 0, balls: 0 },
                nonStriker: { name: 'Non-Striker', runs: 0, balls: 0 },
                bowler: { name: 'Bowler', wickets: 0, runsConceded: 0, oversBowled: 0 },
                extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0 },
                battingStats: [],
                slogan: '',
                sloganTimestamp: new Date().toISOString()
            };
            setGameState(newState);
            pushUpdate(newState);
            alert("Match Reset Successful! All old data deleted.");
        } catch (err) {
            console.error("Reset failed", err);
            alert("Error resetting match data on server.");
        }
    };

    // Input handlers
    const updateStrikerName = (e) => setGameState(p => ({ ...p, striker: { ...p.striker, name: e.target.value } }));
    const updateNonStrikerName = (e) => setGameState(p => ({ ...p, nonStriker: { ...p.nonStriker, name: e.target.value } }));
    const updateBowlerName = (e) => setGameState(p => ({ ...p, bowler: { ...p.bowler, name: e.target.value } }));

    // Manual Overrides if needed (and Auto-Save on Blur)
    const manualUpdate = (e) => {
        setGameState({ ...gameState, [e.target.name]: e.target.value });
    };

    // Trigger save when user leaves an input field (so names update for viewers)
    const saveChanges = () => {
        pushUpdate(gameState);
    };

    return (
        <div className="admin-container">
            <div className="dashboard-box full-width">
                <div className="header-row">
                    <h2>🏏 Match Control Center</h2>

                    {/* Sync Status Badge */}
                    <div style={{
                        padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold',
                        background: syncStatus === 'syncing' ? '#f59e0b' : syncStatus === 'error' ? '#ef4444' : '#10b981',
                        color: 'white', display: 'flex', alignItems: 'center', gap: '5px'
                    }}>
                        {syncStatus === 'syncing' ? '🔄 Updating...' : syncStatus === 'error' ? '❌ Error' : '● Live'}
                    </div>

                    <div style={{ marginLeft: '10px' }}>
                        <button onClick={() => pushUpdate(gameState)} style={{
                            background: '#475569', color: 'white', border: '1px solid #64748b',
                            padding: '5px 10px', fontSize: '0.8rem', cursor: 'pointer', borderRadius: '4px'
                        }}>
                            Force Update ☁️
                        </button>
                    </div>

                    <div className="score-badge">
                        {gameState.totalRuns}/{gameState.wickets} ({gameState.overs})
                    </div>

                    <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
                        <button onClick={handleNewInnings} style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Next Inning ➜</button>
                        <button onClick={handleNewMatch} style={{ background: '#22c55e', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>New Match 🏏</button>
                    </div>
                </div>

                <div className="grid-controls">
                    {/* Setup Section */}
                    <div className="control-section setup">
                        <h3>Match Setup</h3>
                        <div className="input-group">
                            <input name="teamA" value={gameState.teamA} onChange={manualUpdate} onBlur={saveChanges} placeholder="Batting Team" />
                            <input name="teamB" value={gameState.teamB} onChange={manualUpdate} onBlur={saveChanges} placeholder="Bowling Team" />
                            <input name="targetRun" type="number" value={gameState.targetRun} onChange={manualUpdate} onBlur={saveChanges} placeholder="Target (Opt)" />
                            <input name="totalOvers" type="number" value={gameState.totalOvers} onChange={manualUpdate} onBlur={saveChanges} placeholder="Total Overs" />
                        </div>
                    </div>

                    {/* Batsmen Section */}
                    <div className="control-section batsmen">
                        <h3>Active Batsmen</h3>
                        <div className="batsman-row current">
                            <span className="sc-label">⚡ Striker:</span>
                            <input value={gameState.striker.name} onChange={updateStrikerName} onBlur={saveChanges} className="player-input" />
                            <span className="stats">{gameState.striker.runs} ({gameState.striker.balls})</span>
                        </div>
                        <div className="batsman-row">
                            <span className="sc-label">Non-Striker:</span>
                            <input value={gameState.nonStriker.name} onChange={updateNonStrikerName} onBlur={saveChanges} className="player-input" />
                            <span className="stats">{gameState.nonStriker.runs} ({gameState.nonStriker.balls})</span>
                        </div>
                        <button onClick={() => {
                            // Manual Swap
                            const newState = { ...gameState, striker: gameState.nonStriker, nonStriker: gameState.striker };
                            setGameState(newState);
                            pushUpdate(newState);
                        }} className="small-btn">🔄 Swap Ends</button>
                    </div>

                    {/* Bowler Section (New) */}
                    <div className="control-section bowler-section" style={{ marginTop: '15px' }}>
                        <h3>Current Bowler</h3>
                        <div className="batsman-row">
                            <span className="sc-label">Bowler:</span>
                            <input value={gameState.bowler.name} onChange={updateBowlerName} onBlur={saveChanges} className="player-input" placeholder="Bowler Name" />
                            <span className="stats" style={{ minWidth: 'max-content' }}>
                                {gameState.bowler.wickets}-{gameState.bowler.runsConceded} ({gameState.bowler.oversBowled})
                            </span>
                        </div>
                    </div>

                    {/* Scoring Buttons */}
                    <div className="control-section actions">
                        <h3>Ball Result</h3>
                        <div className="btn-grid">
                            {[0, 1, 2, 3, 4, 6].map(r => (
                                <button key={r} className={`run-btn ${r >= 4 ? 'four' : ''}`} onClick={() => handleAddRun(r)}>{r}</button>
                            ))}
                            <button className="extra-btn" onClick={() => handleExtra('wide')}>Wide</button>
                            <button className="extra-btn" onClick={() => {
                                const r = prompt("Runs off bat on No Ball?", "0");
                                handleExtra('nb', r);
                            }}>No Ball</button>
                            <button className="extra-btn" onClick={() => {
                                const r = prompt("How many Byes?", "1");
                                handleExtra('bye', r);
                            }}>Byes</button>
                            <button className="extra-btn" onClick={() => {
                                const r = prompt("How many Leg Byes?", "1");
                                handleExtra('legBye', r);
                            }}>Leg Byes</button>
                            <button className="extra-btn" style={{ background: '#6d28d9' }} onClick={() => handleExtra('penalty')}>Penalty (5)</button>

                            <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px', marginTop: '10px' }}>
                                <button className="wicket-btn" onClick={() => handleComplexWicket('bowled')}>Bowled</button>
                                <button className="wicket-btn" onClick={() => handleComplexWicket('caught')}>Caught</button>
                                <button className="wicket-btn" onClick={() => handleComplexWicket('runout')}>Run Out</button>
                                <button className="wicket-btn" onClick={() => handleComplexWicket('stumped')}>Stumped</button>
                                <button className="wicket-btn" onClick={() => handleComplexWicket('hitwicket')}>Hit Wicket</button>
                            </div>
                        </div>
                    </div>

                    {/* Slogan Section */}
                    <div className="control-section slogan-section" style={{ gridColumn: '1 / -1', marginTop: '20px' }}>
                        <h3>📢 Breaking News / Slogan</h3>

                        {/* Ready-made Slogan Buttons */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '15px' }}>
                            {[
                                { text: "SIXER! 🚀", color: "#e11d48" },
                                { text: "FOUR! ⚡", color: "#2563eb" },
                                { text: "OUT! ☝️", color: "#ed1c24" },
                                { text: "BOWLED! 🔥", color: "#dc2626" },
                                { text: "WHAT A CATCH! 🧤", color: "#0891b2" },
                                { text: "FREE HIT! 🎯", color: "#16a34a" },
                                { text: "DRINKS BREAK 🥤", color: "#9333ea" },
                                { text: "RAIN DELAY 🌧️", color: "#4b5563" },
                                { text: "DHONI FINISHES OFF IN STYLE! 👑", color: "#ca8a04" }
                            ].map((btn, idx) => (
                                <button key={idx} onClick={() => {
                                    const newState = { ...gameState, slogan: btn.text, sloganTimestamp: new Date().toISOString() };
                                    setGameState(newState);
                                    pushUpdate(newState);
                                }} style={{
                                    background: btn.color, border: 'none', padding: '10px 15px',
                                    borderRadius: '8px', color: 'white', fontWeight: 'bold',
                                    cursor: 'pointer', fontSize: '0.85rem', transition: 'transform 0.1s'
                                }}>
                                    {btn.text}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <input
                                name="slogan"
                                value={gameState.slogan || ''}
                                onChange={manualUpdate}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        const newState = { ...gameState, sloganTimestamp: new Date().toISOString() };
                                        setGameState(newState);
                                        pushUpdate(newState);
                                    }
                                }}
                                placeholder="Enter custom breaking news..."
                                style={{ flex: 1, padding: '12px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '1rem' }}
                            />
                            <button onClick={() => {
                                const newState = { ...gameState, sloganTimestamp: new Date().toISOString() };
                                setGameState(newState);
                                pushUpdate(newState);
                            }} style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                                Publish 🚀
                            </button>
                            <button onClick={() => {
                                const newState = { ...gameState, slogan: '', sloganTimestamp: new Date().toISOString() };
                                setGameState(newState);
                                pushUpdate(newState);
                            }} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '12px 25px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                                Clear
                            </button>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '8px' }}>These slogans will appear as a scrolling breaking news ticker with fire/glitch effects on the viewer's screen.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
