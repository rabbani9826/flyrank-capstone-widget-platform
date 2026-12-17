import axios from 'axios';

const api = axios.create({
    baseURL: 'https://widgetflow-api.onrender.com/api',
    headers: {
        'Content-Type': 'application/json'
    },
    timeout: 15000
});

// Attach JWT token to every request
api.interceptors.request.use(
    function(config) {
        const token = localStorage.getItem('token');

        if (token) {
            config.headers.Authorization = 'Bearer ' + token;
        }

        return config;
    },
    function(error) {
        return Promise.reject(error);
    }
);

// Handle API errors
api.interceptors.response.use(
    function(response) {
        return response;
    },
    function(error) {
        const status = error.response && error.response.status;
        const requestUrl = error.config && error.config.url;

        if (
            (status === 401 || status === 403) &&
            requestUrl !== '/auth/login' &&
            requestUrl !== '/auth/register'
        ) {
            localStorage.removeItem('token');
        }

        return Promise.reject(error);
    }
);

export default api;