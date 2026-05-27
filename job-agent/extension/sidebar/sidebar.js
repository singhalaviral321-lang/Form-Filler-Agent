let currentFields = [];

async function updateFields() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    chrome.tabs.sendMessage(tab.id, { type: 'DETECT_FIELDS' }, (response) => {
        if (response && response.fields) {
            currentFields = response.fields;
            renderFields(response.fields);
        }
    });
}

function renderFields(fields) {
    const list = document.getElementById('field-list');
    document.getElementById('field-count').innerText = fields.length;
    list.innerHTML = '';

    fields.forEach(field => {
        const div = document.createElement('div');
        div.className = 'field-item';
        div.innerHTML = `
            <div class="field-label">${field.label} ${field.required ? '<span class="req">*</span>' : ''}</div>
            <textarea class="field-value" data-label="${field.label}" placeholder="AI answer will appear here..."></textarea>
            <div class="field-meta">${field.type}</div>
        `;
        list.appendChild(div);
    });
}

document.getElementById('rescan').addEventListener('click', updateFields);

document.getElementById('fill-all').addEventListener('click', async () => {
    // 1. Get info about the job from the page (title, company)
    const jobInfo = await extractJobInfo();

    // 2. Request AI to fill fields
    const fieldsForAI = currentFields.map(f => ({ label: f.label, type: f.type, required: f.required }));

    document.getElementById('fill-all').innerText = 'AI is thinking...';

    try {
        const res = await fetch('http://localhost:8000/fill/fill-form', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fields: fieldsForAI,
                job_title: jobInfo.title,
                company: jobInfo.company,
                url: window.location.href // This won't work in sidebar context, need tab URL
            })
        });

        const data = await res.json();

        // 3. Populate textareas in sidebar
        const textareas = document.querySelectorAll('.field-value');
        textareas.forEach(ta => {
            const label = ta.getAttribute('data-label');
            if (data.filled[label]) {
                ta.value = data.filled[label];
            }
        });

        // 4. Send fill command to content script
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        chrome.tabs.sendMessage(tab.id, { type: 'FILL_FIELDS', filledData: data.filled });

        document.getElementById('fill-all').innerText = 'Fill All Fields';
        document.getElementById('model-badge').innerText = data.model_used === 'gemini-2.0-flash' ? 'Gemini Flash ⚡' : 'Groq Llama 🦙';

    } catch (err) {
        console.error(err);
        alert("Failed to connect to backend. Make sure it's running on localhost:8000");
        document.getElementById('fill-all').innerText = 'Fill All Fields';
    }
});

async function extractJobInfo() {
    // Basic heuristic or site-specific
    // In a real one, content script would do this
    return { title: "Software Engineer", company: "Company" };
}

// Check backend status
setInterval(async () => {
    try {
        const res = await fetch('http://localhost:8000/health');
        if (res.ok) {
            document.getElementById('status-badge').innerText = 'Online';
            document.getElementById('status-badge').className = 'badge online';
        }
    } catch {
        document.getElementById('status-badge').innerText = 'Offline';
        document.getElementById('status-badge').className = 'badge offline';
    }
}, 5000);

// Listen for mutations from content script
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'FORM_MUTATION') {
        updateFields();
    }
});

updateFields();
