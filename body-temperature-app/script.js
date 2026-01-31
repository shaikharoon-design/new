// ===== DOM Elements =====
const temperatureInput = document.getElementById('temperatureInput');
const checkBtn = document.getElementById('checkBtn');
const celsiusBtn = document.getElementById('celsiusBtn');
const fahrenheitBtn = document.getElementById('fahrenheitBtn');
const unitLabel = document.getElementById('unitLabel');
const resultSection = document.getElementById('resultSection');
const displayTemp = document.getElementById('displayTemp');
const displayUnit = document.getElementById('displayUnit');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const adviceText = document.getElementById('adviceText');
const scalePointer = document.getElementById('scalePointer');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// ===== State =====
let currentUnit = 'celsius';
let temperatureHistory = JSON.parse(localStorage.getItem('tempHistory')) || [];

// ===== Temperature Thresholds (in Celsius) =====
const THRESHOLDS = {
    veryLow: 35.0,
    low: 36.1,
    normal: 37.2,
    elevated: 37.8,
    fever: 38.3,
    high: 39.4,
    veryHigh: 41.0
};

// ===== Health Advice Messages =====
const ADVICE = {
    veryLow: "⚠️ Your temperature is dangerously low. This could indicate hypothermia. Seek immediate medical attention and try to warm up gradually.",
    low: "❄️ Your temperature is slightly below normal. Stay warm, drink hot fluids, and monitor if it drops further.",
    normal: "✅ Your temperature is perfectly normal! Keep maintaining good health habits - stay hydrated, eat well, and get enough sleep.",
    elevated: "🔎 Your temperature is slightly elevated. This might be due to physical activity, warm environment, or mild infection. Rest and monitor over the next few hours.",
    fever: "🌡️ You have a low-grade fever. Rest, stay hydrated, and consider taking over-the-counter fever reducers. Monitor your symptoms closely.",
    high: "🔥 You have a significant fever. Take fever-reducing medication, rest completely, drink plenty of fluids. Consider consulting a doctor if it persists.",
    veryHigh: "🚨 CRITICAL: Your temperature is dangerously high. Seek immediate medical attention. This could be a serious condition that requires professional care."
};

// ===== Status Labels =====
const STATUS_LABELS = {
    veryLow: 'Hypothermia',
    low: 'Low',
    normal: 'Normal',
    elevated: 'Elevated',
    fever: 'Fever',
    high: 'High Fever',
    veryHigh: 'Critical'
};

// ===== Utility Functions =====
function celsiusToFahrenheit(celsius) {
    return (celsius * 9/5) + 32;
}

function fahrenheitToCelsius(fahrenheit) {
    return (fahrenheit - 32) * 5/9;
}

function formatTemperature(temp) {
    return Number(temp).toFixed(1);
}

function getTemperatureStatus(tempCelsius) {
    if (tempCelsius < THRESHOLDS.veryLow) return 'veryLow';
    if (tempCelsius < THRESHOLDS.low) return 'low';
    if (tempCelsius <= THRESHOLDS.normal) return 'normal';
    if (tempCelsius <= THRESHOLDS.elevated) return 'elevated';
    if (tempCelsius <= THRESHOLDS.fever) return 'fever';
    if (tempCelsius <= THRESHOLDS.high) return 'high';
    return 'veryHigh';
}

function getStatusClass(status) {
    const classMap = {
        veryLow: 'low',
        low: 'low',
        normal: 'normal',
        elevated: 'elevated',
        fever: 'fever',
        high: 'high',
        veryHigh: 'high'
    };
    return classMap[status];
}

function getScalePosition(tempCelsius) {
    // Map temperature to 0-100% scale position
    const minTemp = 34;
    const maxTemp = 42;
    const position = ((tempCelsius - minTemp) / (maxTemp - minTemp)) * 100;
    return Math.max(0, Math.min(100, position));
}

function formatTime(date) {
    return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        month: 'short',
        day: 'numeric'
    }).format(date);
}

// ===== Unit Toggle =====
function setUnit(unit) {
    currentUnit = unit;
    
    if (unit === 'celsius') {
        celsiusBtn.classList.add('active');
        fahrenheitBtn.classList.remove('active');
        unitLabel.textContent = '°C';
        displayUnit.textContent = '°C';
        temperatureInput.placeholder = '36.5';
        temperatureInput.min = '30';
        temperatureInput.max = '45';
    } else {
        celsiusBtn.classList.remove('active');
        fahrenheitBtn.classList.add('active');
        unitLabel.textContent = '°F';
        displayUnit.textContent = '°F';
        temperatureInput.placeholder = '98.6';
        temperatureInput.min = '86';
        temperatureInput.max = '113';
    }
    
    // Convert existing input value
    const currentValue = parseFloat(temperatureInput.value);
    if (!isNaN(currentValue)) {
        if (unit === 'celsius') {
            temperatureInput.value = formatTemperature(fahrenheitToCelsius(currentValue));
        } else {
            temperatureInput.value = formatTemperature(celsiusToFahrenheit(currentValue));
        }
    }
}

// ===== Temperature Check =====
function checkTemperature() {
    const inputValue = parseFloat(temperatureInput.value);
    
    if (isNaN(inputValue)) {
        temperatureInput.classList.add('shake');
        setTimeout(() => temperatureInput.classList.remove('shake'), 400);
        temperatureInput.focus();
        return;
    }
    
    // Convert to Celsius for analysis
    let tempCelsius = currentUnit === 'fahrenheit' ? fahrenheitToCelsius(inputValue) : inputValue;
    
    // Validate range
    if (tempCelsius < 30 || tempCelsius > 45) {
        temperatureInput.classList.add('shake');
        setTimeout(() => temperatureInput.classList.remove('shake'), 400);
        alert('Please enter a valid body temperature (30-45°C or 86-113°F)');
        return;
    }
    
    // Get status
    const status = getTemperatureStatus(tempCelsius);
    const statusClass = getStatusClass(status);
    
    // Update display
    displayTemp.textContent = formatTemperature(inputValue);
    displayUnit.textContent = currentUnit === 'celsius' ? '°C' : '°F';
    
    // Update status indicator
    statusIndicator.className = `status-indicator status-${statusClass}`;
    statusText.textContent = STATUS_LABELS[status];
    
    // Update advice
    adviceText.textContent = ADVICE[status];
    
    // Update scale pointer
    const scalePosition = getScalePosition(tempCelsius);
    scalePointer.style.left = `${scalePosition}%`;
    
    // Show result section
    resultSection.classList.remove('hidden');
    
    // Add to history
    addToHistory(inputValue, currentUnit, status);
    
    // Smooth scroll to result
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ===== History Management =====
function addToHistory(temp, unit, status) {
    const record = {
        temperature: temp,
        unit: unit,
        status: status,
        timestamp: new Date().toISOString()
    };
    
    temperatureHistory.unshift(record);
    
    // Keep only last 10 records
    if (temperatureHistory.length > 10) {
        temperatureHistory.pop();
    }
    
    // Save to localStorage
    localStorage.setItem('tempHistory', JSON.stringify(temperatureHistory));
    
    // Update UI
    renderHistory();
}

function renderHistory() {
    if (temperatureHistory.length === 0) {
        historyList.innerHTML = '<p class="no-history">No readings recorded yet</p>';
        return;
    }
    
    historyList.innerHTML = temperatureHistory.map(record => {
        const statusClass = getStatusClass(record.status);
        const unitSymbol = record.unit === 'celsius' ? '°C' : '°F';
        const time = formatTime(new Date(record.timestamp));
        
        return `
            <div class="history-item ${statusClass}">
                <span class="history-temp">${formatTemperature(record.temperature)}${unitSymbol}</span>
                <span class="history-status">${STATUS_LABELS[record.status]}</span>
                <span class="history-time">${time}</span>
            </div>
        `;
    }).join('');
}

function clearHistory() {
    if (confirm('Are you sure you want to clear all temperature readings?')) {
        temperatureHistory = [];
        localStorage.removeItem('tempHistory');
        renderHistory();
    }
}

// ===== Event Listeners =====
celsiusBtn.addEventListener('click', () => setUnit('celsius'));
fahrenheitBtn.addEventListener('click', () => setUnit('fahrenheit'));
checkBtn.addEventListener('click', checkTemperature);
clearHistoryBtn.addEventListener('click', clearHistory);

temperatureInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        checkTemperature();
    }
});

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    renderHistory();
    temperatureInput.focus();
});
