import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../Styles/Admin.css';
import { API_URLS } from '../../configs/api';

const AdminLogin = () => {
    const [adminId, setAdminId] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const API_URL = API_URLS.LOGIN;
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ adminId, password }),
            });
            const data = await res.json();

            if (data.success) {
                localStorage.setItem('adminAuth', 'true');
                navigate('/admin/dashboard');
            } else {
                alert(data.message || 'Login failed');
            }
        } catch (err) {
            alert('Error connecting to server');
        }
    };

    return (
        <div className="admin-container">
            <div className="admin-box">
                <h2>👑 Admin Login</h2>
                <form onSubmit={handleLogin} className="admin-form">
                    <input
                        type="text"
                        placeholder="Admin ID"
                        value={adminId}
                        onChange={(e) => setAdminId(e.target.value)}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <button type="submit">Login</button>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
