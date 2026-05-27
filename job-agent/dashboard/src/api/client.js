import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const client = axios.create({
    baseURL: API_BASE_URL,
});

export const api = {
    getProfile: () => client.get('/profile'),
    extractData: (formData) => client.post('/onboarding/extract', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    analyzeVoice: (text) => client.post('/onboarding/analyze-voice', `content=${encodeURIComponent(text)}`, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }),
    finishOnboarding: (data) => client.post('/onboarding/finish', data),

    updateNatural: (text) => client.post('/profile/natural-update', { text }),
    updateProfileSection: (section, data) => client.put(`/profile/update-section/${section}`, data),

    uploadResume: (file) => {
        const formData = new FormData();
        formData.append('file', file);
        return client.post('/resume/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    tailorResume: (data) => {
        const formData = new FormData();
        Object.entries(data).forEach(([key, val]) => formData.append(key, val));
        return client.post('/resume/tailor', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    approveResume: (data) => {
        const formData = new FormData();
        Object.entries(data).forEach(([key, val]) => formData.append(key, val));
        return client.post('/resume/approve', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },

    getApplications: () => client.get('/apply'),
    saveApplication: (data) => client.post('/apply/save', data),
    updateAppStatus: (id, status) => client.put(`/apply/${id}/status`, { status }),

    getHealth: () => client.get('/health'),
};

export default client;
