// Full-Stack World Time Zone & Calendar App - Frontend JavaScript

class WorldTimeApp {
    constructor() {
        // App state
        this.selectedTime = new Date();
        this.selectedCities = [];
        this.availableCities = [];
        this.currentWeekOffset = 0;
        this.isAuthenticated = false;
        this.user = null;
        this.authToken = localStorage.getItem('authToken');
        this.isLoginMode = true;
        
        this.init();
    }

    init() {
        // Check if user is already authenticated
        if (this.authToken) {
            this.isAuthenticated = true;
            this.setupAuthenticatedApp();
        } else {
            this.showAuthModal();
        }

        this.setupEventListeners();
        this.updateCurrentDateTime();
        
        // Update current time every second
        setInterval(() => {
            this.updateCurrentDateTime();
            if (!this.isTimeManuallySet() && this.isAuthenticated) {
                this.selectedTime = new Date();
                this.updateAnalogClock();
                this.renderSelectedCities();
            }
        }, 1000);
    }

    setupEventListeners() {
        // Authentication
        document.getElementById('auth-form').addEventListener('submit', (e) => this.handleAuth(e));
        document.getElementById('auth-switch-link').addEventListener('click', (e) => this.switchAuthMode(e));
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());

        // App functionality (only if authenticated)
        if (this.isAuthenticated) {
            this.setupAppEventListeners();
        }
    }

    setupAppEventListeners() {
        // Analog clock click interaction
        const clock = document.getElementById('analog-clock');
        clock.addEventListener('click', (e) => this.handleClockClick(e));
        
        // Week navigation
        document.getElementById('prev-week').addEventListener('click', () => this.changeWeek(-1));
        document.getElementById('next-week').addEventListener('click', () => this.changeWeek(1));
    }

    // AUTHENTICATION METHODS
    showAuthModal() {
        document.getElementById('auth-modal').classList.remove('hidden');
        document.querySelector('.main').style.display = 'none';
        document.querySelector('.header').style.display = 'none';
    }

    hideAuthModal() {
        document.getElementById('auth-modal').classList.add('hidden');
        document.querySelector('.main').style.display = 'block';
        document.querySelector('.header').style.display = 'flex';
    }

    switchAuthMode(e) {
        e.preventDefault();
        this.isLoginMode = !this.isLoginMode;
        
        const title = document.getElementById('auth-title');
        const submitBtn = document.getElementById('auth-submit');
        const switchLink = document.getElementById('auth-switch-link');
        const usernameGroup = document.getElementById('username-group');
        
        if (this.isLoginMode) {
            title.textContent = 'Welcome Back!';
            submitBtn.textContent = 'Login';
            switchLink.textContent = 'Register here';
            usernameGroup.style.display = 'none';
            document.querySelector('.auth-switch').innerHTML = `
                Don't have an account? <a href="#" id="auth-switch-link">Register here</a>
            `;
        } else {
            title.textContent = 'Create Account';
            submitBtn.textContent = 'Register';
            switchLink.textContent = 'Login here';
            usernameGroup.style.display = 'block';
            document.querySelector('.auth-switch').innerHTML = `
                Already have an account? <a href="#" id="auth-switch-link">Login here</a>
            `;
        }
        
        // Re-bind the switch link
        document.getElementById('auth-switch-link').addEventListener('click', (e) => this.switchAuthMode(e));
    }

    async handleAuth(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const username = document.getElementById('username').value;

        const endpoint = this.isLoginMode ? '/api/auth/login' : '/api/auth/register';
        const data = this.isLoginMode ? { email, password } : { username, email, password };

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.authToken = result.token;
                this.user = result.user;
                this.isAuthenticated = true;
                
                localStorage.setItem('authToken', this.authToken);
                
                this.hideAuthModal();
                this.setupAuthenticatedApp();
                this.setupAppEventListeners();
                
                this.showSuccessMessage(`Welcome ${this.user.username}!`);
            } else {
                this.showErrorMessage(result.error);
            }
        } catch (error) {
            console.error('Auth error:', error);
            this.showErrorMessage('Connection error. Please try again.');
        }
    }

    logout() {
        this.authToken = null;
        this.user = null;
        this.isAuthenticated = false;
        this.selectedCities = [];
        
        localStorage.removeItem('authToken');
        
        // Reset form
        document.getElementById('auth-form').reset();
        this.isLoginMode = true;
        this.switchAuthMode({ preventDefault: () => {} });
        
        this.showAuthModal();
    }

    async setupAuthenticatedApp() {
        try {
            // Update UI
            document.getElementById('welcome-text').textContent = `Welcome, ${this.user?.username || 'User'}!`;
            
            // Load user data
            await Promise.all([
                this.loadAvailableCities(),
                this.loadUserCities(),
                this.loadUserPreferences()
            ]);
            
            // Initialize app components
            this.updateAnalogClock();
            this.renderWorldMap();
            this.renderSelectedCities();
            this.renderWeekCalendar();
            
        } catch (error) {
            console.error('Error setting up authenticated app:', error);
            this.showErrorMessage('Failed to load app data');
        }
    }

    // API METHODS
    async apiCall(endpoint, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                ...(this.authToken && { 'Authorization': `Bearer ${this.authToken}` })
            }
        };

        const response = await fetch(endpoint, { ...defaultOptions, ...options });
        
        if (response.status === 401) {
            this.logout();
            return;
        }
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'API request failed');
        }
        
        return result;
    }

    async loadAvailableCities() {
        try {
            this.availableCities = await this.apiCall('/api/cities/available');
        } catch (error) {
            console.error('Failed to load available cities:', error);
        }
    }

    async loadUserCities() {
        try {
            this.selectedCities = await this.apiCall('/api/cities');
        } catch (error) {
            console.error('Failed to load user cities:', error);
            this.selectedCities = [];
        }
    }

    async loadUserPreferences() {
        try {
            const prefs = await this.apiCall('/api/preferences');
            if (prefs.selected_time) {
                this.selectedTime = new Date(prefs.selected_time);
            }
            if (prefs.week_offset) {
                this.currentWeekOffset = prefs.week_offset;
            }
        } catch (error) {
            console.error('Failed to load user preferences:', error);
        }
    }

    async toggleCity(cityName) {
        try {
            const isSelected = this.selectedCities.some(city => city.city_name === cityName);
            
            if (isSelected) {
                await this.apiCall(`/api/cities/${cityName}`, { method: 'DELETE' });
                this.selectedCities = this.selectedCities.filter(city => city.city_name !== cityName);
                this.showSuccessMessage(`${cityName} removed from your selection`);
            } else {
                await this.apiCall('/api/cities', {
                    method: 'POST',
                    body: JSON.stringify({ cityName })
                });
                
                const cityData = this.availableCities.find(city => city.city_name === cityName);
                this.selectedCities.push(cityData);
                this.showSuccessMessage(`${cityName} added to your selection`);
            }
            
            this.renderWorldMap();
            this.renderSelectedCities();
            
        } catch (error) {
            console.error('Error toggling city:', error);
            this.showErrorMessage('Failed to update city selection');
        }
    }

    async savePreferences() {
        try {
            await this.apiCall('/api/preferences', {
                method: 'POST',
                body: JSON.stringify({
                    selectedTime: this.selectedTime.toISOString(),
                    weekOffset: this.currentWeekOffset
                })
            });
        } catch (error) {
            console.error('Failed to save preferences:', error);
        }
    }

    // ANALOG CLOCK FUNCTIONALITY
    handleClockClick(event) {
        const rect = event.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const x = event.clientX - centerX;
        const y = event.clientY - centerY;
        let angle = Math.atan2(x, -y) * (180 / Math.PI);
        if (angle < 0) angle += 360;
        
        const hours = Math.floor(angle / 30) % 12;
        const minutes = Math.floor((angle % 30) * 2);
        
        const currentHour12 = this.selectedTime.getHours() % 12;
        const isPM = this.selectedTime.getHours() >= 12;
        let newHour = hours;
        
        if (isPM && newHour !== 0) newHour += 12;
        if (!isPM && newHour === 0) newHour = 12;
        if (isPM && newHour === 0) newHour = 12;
        
        this.selectedTime.setHours(newHour, minutes, 0, 0);
        this.updateAnalogClock();
        this.renderSelectedCities();
        this.savePreferences();
    }

    updateAnalogClock() {
        const hours = this.selectedTime.getHours() % 12;
        const minutes = this.selectedTime.getMinutes();
        
        const hourAngle = (hours * 30) + (minutes * 0.5);
        const minuteAngle = minutes * 6;
        
        const hourHand = document.getElementById('hour-hand');
        const minuteHand = document.getElementById('minute-hand');
        
        if (hourHand) hourHand.style.transform = `rotate(${hourAngle}deg)`;
        if (minuteHand) minuteHand.style.transform = `rotate(${minuteAngle}deg)`;
    }

    // WORLD MAP FUNCTIONALITY
    renderWorldMap() {
        const container = document.getElementById('city-markers');
        
        if (!this.availableCities.length) {
            return;
        }

        container.innerHTML = this.availableCities.map(city => {
            const isSelected = this.selectedCities.some(selected => selected.city_name === city.city_name);
            
            return `
                <g class="city-marker ${isSelected ? 'selected' : ''}" 
                   onclick="app.toggleCity('${city.city_name}')">
                    <circle cx="${city.coordinates_x}" cy="${city.coordinates_y}" r="${isSelected ? 8 : 6}"/>
                    <text x="${city.coordinates_x}" y="${city.coordinates_y - 15}">${city.city_name}</text>
                </g>
            `;
        }).join('');
    }

    // CITY TIME DISPLAY
    renderSelectedCities() {
        const container = document.getElementById('cities-grid');
        
        if (this.selectedCities.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    Click on cities on the world map to add them here!
                </div>
            `;
            return;
        }
        
        container.innerHTML = this.selectedCities.map(city => {
            const cityTime = this.getCityTime(city.timezone);
            const dayDiff = this.getDayDifference(cityTime);
            
            return `
                <div class="city-card">
                    <button class="remove-city" onclick="app.toggleCity('${city.city_name}')" title="Remove city">
                        ×
                    </button>
                    <div class="city-flag">${city.flag}</div>
                    <div class="city-name">${city.city_name}</div>
                    <div class="city-time">${this.formatTime(cityTime)}</div>
                    <div class="city-date">
                        ${this.formatDate(cityTime)}
                        ${dayDiff !== 0 ? `<span class="day-difference">${dayDiff > 0 ? '+' : ''}${dayDiff}d</span>` : ''}
                    </div>
                    <div class="timezone-info">${city.timezone.replace('_', ' ')}</div>
                </div>
            `;
        }).join('');
    }

    getCityTime(timezone) {
        try {
            const utc = this.selectedTime.getTime() + (this.selectedTime.getTimezoneOffset() * 60000);
            return new Date(new Date(utc).toLocaleString('en-US', { timeZone: timezone }));
        } catch (error) {
            console.error(`Error getting time for timezone ${timezone}:`, error);
            return this.selectedTime;
        }
    }

    getDayDifference(cityTime) {
        const selectedDay = this.selectedTime.getDate();
        const cityDay = cityTime.getDate();
        return cityDay - selectedDay;
    }

    // WEEK CALENDAR FUNCTIONALITY
    renderWeekCalendar() {
        const container = document.getElementById('week-calendar');
        const weekInfo = document.getElementById('week-info');
        
        const startOfWeek = new Date(this.selectedTime);
        startOfWeek.setDate(this.selectedTime.getDate() - this.selectedTime.getDay() + 1 + (this.currentWeekOffset * 7));
        
        const weekNumber = this.getWeekNumber(startOfWeek);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        weekInfo.textContent = `Week ${weekNumber} - ${this.formatDate(startOfWeek)} to ${this.formatDate(endOfWeek)}`;
        
        let calendarHTML = '';
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        
        for (let i = 0; i < 7; i++) {
            const currentDay = new Date(startOfWeek);
            currentDay.setDate(startOfWeek.getDate() + i);
            
            const isToday = this.isSameDay(currentDay, new Date());
            const isSelected = this.isSameDay(currentDay, this.selectedTime);
            const dayWeekNumber = this.getWeekNumber(currentDay);
            
            calendarHTML += `
                <div class="day-cell ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" 
                     onclick="app.selectDate('${currentDay.toISOString()}')">
                    <div class="day-name">${dayNames[i]}</div>
                    <div class="day-number">${currentDay.getDate()}</div>
                    <div class="week-number">W${dayWeekNumber}</div>
                </div>
            `;
        }
        
        container.innerHTML = calendarHTML;
    }

    selectDate(isoString) {
        this.selectedTime = new Date(isoString);
        this.updateAnalogClock();
        this.renderSelectedCities();
        this.renderWeekCalendar();
        this.savePreferences();
    }

    changeWeek(direction) {
        this.currentWeekOffset += direction;
        this.renderWeekCalendar();
        this.savePreferences();
    }

    getWeekNumber(date) {
        const start = new Date(date.getFullYear(), 0, 1);
        const days = Math.floor((date - start) / (24 * 60 * 60 * 1000));
        return Math.ceil((days + start.getDay() + 1) / 7);
    }

    // UTILITY FUNCTIONS
    updateCurrentDateTime() {
        const now = new Date();
        const dateElement = document.getElementById('current-date');
        const timeElement = document.getElementById('current-time');
        
        if (dateElement) dateElement.textContent = this.formatDate(now);
        if (timeElement) timeElement.textContent = this.formatTime(now);
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    }

    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    isSameDay(date1, date2) {
        return date1.toDateString() === date2.toDateString();
    }

    isTimeManuallySet() {
        const now = new Date();
        const timeDiff = Math.abs(this.selectedTime.getTime() - now.getTime());
        return timeDiff > 60000; // More than 1 minute difference
    }

    // UI HELPERS
    showErrorMessage(message) {
        this.showMessage(message, 'error');
    }

    showSuccessMessage(message) {
        this.showMessage(message, 'success');
    }

    showMessage(message, type) {
        const existing = document.querySelector('.message');
        if (existing) existing.remove();

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type === 'error' ? 'error-state' : 'success-message'}`;
        messageDiv.textContent = message;
        
        const firstSection = document.querySelector('section');
        firstSection.parentNode.insertBefore(messageDiv, firstSection);
        
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new WorldTimeApp();
});