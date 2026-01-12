const micBtn = document.getElementById('micBtn');
const statusText = document.getElementById('statusText');
const resultText = document.getElementById('resultText');
const languageSelect = document.getElementById('languageSelect');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');
const downloadBtn = document.getElementById('downloadBtn');
const wordCountEl = document.getElementById('wordCount');
const charCountEl = document.getElementById('charCount');
const historyList = document.getElementById('historyList');

let recognition;
let isRecording = false;

// --- Stats Logic ---
function updateStats() {
    const text = resultText.value;
    const charCount = text.length;
    const wordCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;

    charCountEl.textContent = `${charCount} chars`;
    wordCountEl.textContent = `${wordCount} words`;
}

resultText.addEventListener('input', updateStats);

// --- History Logic ---
function loadHistory() {
    const history = JSON.parse(localStorage.getItem('voicyHistory') || '[]');
    historyList.innerHTML = '';

    if (history.length === 0) {
        historyList.innerHTML = '<div class="empty-history">No recordings yet</div>';
        return;
    }

    history.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div class="history-date">${item.date}</div>
            <div class="history-preview">${item.preview}</div>
        `;
        div.addEventListener('click', () => {
            resultText.value = item.fullText;
            updateStats();
        });
        historyList.appendChild(div);
    });
}

function addToHistory(text) {
    if (!text.trim()) return;

    const history = JSON.parse(localStorage.getItem('voicyHistory') || '[]');
    const now = new Date().toLocaleString();

    const newItem = {
        date: now,
        preview: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
        fullText: text
    };

    history.unshift(newItem); // Add to beginning
    if (history.length > 20) history.pop(); // Keep last 20

    localStorage.setItem('voicyHistory', JSON.stringify(history));
    loadHistory();
}

// Load history on start
loadHistory();

// --- Speech Recognition ---
if ('webkitSpeechRecognition' in window) {
    recognition = new webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageSelect.value;
} else {
    alert('Web Speech API is not supported in this browser. Please use Chrome.');
    micBtn.disabled = true;
}

languageSelect.addEventListener('change', () => {
    if (recognition) {
        recognition.lang = languageSelect.value;
    }
});

micBtn.addEventListener('click', () => {
    if (!recognition) return;

    if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
});

function startRecording() {
    recognition.start();
    isRecording = true;
    micBtn.classList.add('recording');
    micBtn.querySelector('i').className = 'fas fa-stop';
    statusText.textContent = "Listening... (Tap to stop)";
}

function stopRecording() {
    recognition.stop();
    isRecording = false;
    micBtn.classList.remove('recording');
    micBtn.querySelector('i').className = 'fas fa-microphone';
    statusText.textContent = "Tap microphone to start";
}

if (recognition) {
    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        if (finalTranscript) {
            const currentText = resultText.value;
            // Add space if needed
            const space = (currentText && !currentText.endsWith(' ') && !currentText.endsWith('\n')) ? ' ' : '';
            resultText.value = currentText + space + finalTranscript;
            updateStats();
            // Scroll to bottom
            resultText.scrollTop = resultText.scrollHeight;
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        statusText.textContent = `Error: ${event.error}`;
        stopRecording();
    };

    recognition.onend = () => {
        if (isRecording) {
            stopRecording();
        }
    }
}

// --- Action Buttons ---
copyBtn.addEventListener('click', () => {
    if (!resultText.value) return;
    resultText.select();
    document.execCommand('copy');

    // Quick tooltip feedback
    const originalTitle = copyBtn.title;
    copyBtn.title = "Copied!";
    setTimeout(() => copyBtn.title = originalTitle, 2000);
});

clearBtn.addEventListener('click', () => {
    if (confirm("Are you sure you want to clear the text?")) {
        resultText.value = '';
        updateStats();
    }
});

// Download Feature
downloadBtn.addEventListener('click', () => {
    const text = resultText.value;
    if (!text) return;

    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcription_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
});

// Save Session (Backend + History)
saveBtn.addEventListener('click', () => {
    const text = resultText.value;
    if (!text) return;

    // 1. Save to Local History
    addToHistory(text);

    // 2. Save to Backend
    fetch('/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: text }),
    })
        .then(response => response.json())
        .then(data => {
            alert("Session saved to History and Backend!");
        })
        .catch((error) => {
            console.error('Error:', error);
            alert("Saved to History, but failed to reach Backend.");
        });
});
