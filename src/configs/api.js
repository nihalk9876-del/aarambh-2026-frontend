const getApiBase = () => {
    // If we're on localhost, we likely want to connect to the local backend on port 3000
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'http://localhost:3000';
    }

    // In production, you can either:
    // 1. Leave it empty if backend is hosted on the same domain as frontend
    // 2. Or provide the full URL of your hosted backend
    // Example: return 'https://aarambh-2026-api.onrender.com';

    return ''; // Default to relative path
};

export const API_BASE = getApiBase();
export const API_URLS = {
    SCORE: `${API_BASE}/api/score`,
    SCORE_UPDATE: `${API_BASE}/api/score/update`,
    LOGIN: `${API_BASE}/api/admin/login`,
    MATCH_RESET: `${API_BASE}/api/match/reset`,
    COMMENTS: `${API_BASE}/api/comments`,
};
