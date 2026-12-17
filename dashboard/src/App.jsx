
import { useState, useEffect } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import api from './services/api';
import './App.css';

function App() {
    const [user, setUser] = useState(null);
    const [showRegister, setShowRegister] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        let mounted = true;

        const verifyUser = async () => {
            const token = localStorage.getItem('token');

            if (!token) {
                if (mounted) setCheckingAuth(false);
                return;
            }

            try {
                const response = await api.get('/auth/me');

                if (mounted) {
                    setUser(response.data.user);
                }
            } catch (error) {
                console.error(
                    'Session verification failed:',
                    error.response?.data || error.message
                );

                localStorage.removeItem('token');

                if (mounted) {
                    setUser(null);
                }
            } finally {
                if (mounted) {
                    setCheckingAuth(false);
                }
            }
        };

        verifyUser();

        return () => {
            mounted = false;
        };
    }, []);

    const handleAuthenticated = (userData) => {
        setUser(userData);
        setShowRegister(false);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setUser(null);
        setShowRegister(false);
    };

    if (checkingAuth) {
        return (
            <div className="auth-container">
                <div className="auth-form">
                    <h2>WidgetFlow</h2>
                    <p>Checking your session...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return showRegister ? (
            <Register
                onAuthenticated={handleAuthenticated}
                onSwitchToLogin={() => setShowRegister(false)}
            />
        ) : (
            <Login
                onAuthenticated={handleAuthenticated}
                onSwitchToRegister={() => setShowRegister(true)}
            />
        );
    }

    return (
        <Dashboard
            user={user}
            onLogout={handleLogout}
        />
    );
}

export default App;
