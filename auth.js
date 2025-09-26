// ==================== СИСТЕМА РОДИТЕЛЬСКОГО КОНТРОЛЯ ====================
const AGE_LIMITS = {
    '6-12': 60,    // 1 час для 6-12 лет
    '13-15': 90,   // 1.5 часа для 13-15 лет  
    '16-17': 120,  // 2 часа для 16-17 лет
    '18+': 180     // 3 часа для взрослых
};

let currentUser = null;
let allUsers = JSON.parse(localStorage.getItem('mathUsers')) || {};
let playTimeInterval = null;

// ==================== УТИЛИТЫ ====================
function calculateAge(birthDate) {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}

function getAgeGroup(age) {
    if (age >= 6 && age <= 12) return '6-12';
    if (age >= 13 && age <= 15) return '13-15';
    if (age >= 16 && age <= 17) return '16-17';
    if (age >= 18) return '18+';
    return 'under6';
}

function getTimeLimit(age) {
    const ageGroup = getAgeGroup(age);
    return AGE_LIMITS[ageGroup] || 0;
}

function canPlayToday(user) {
    if (!user || !user.birthDate) return false;
    
    const today = new Date().toDateString();
    const lastPlayDate = user.lastPlayDate ? new Date(user.lastPlayDate).toDateString() : null;
    
    if (lastPlayDate === today) {
        const timePlayedToday = user.dailyPlayTime || 0;
        const age = calculateAge(user.birthDate);
        const timeLimit = getTimeLimit(age);
        return timePlayedToday < timeLimit;
    }
    
    return true;
}

function getRemainingTime(user) {
    if (!user || !user.birthDate) return 0;
    
    const today = new Date().toDateString();
    const lastPlayDate = user.lastPlayDate ? new Date(user.lastPlayDate).toDateString() : null;
    const age = calculateAge(user.birthDate);
    const timeLimit = getTimeLimit(age);
    
    if (lastPlayDate === today) {
        const timePlayedToday = user.dailyPlayTime || 0;
        return Math.max(0, timeLimit - timePlayedToday);
    }
    
    return timeLimit;
}

function showRemainingTime(minutes) {
    const timeDisplay = document.getElementById('timeLimitDisplay');
    if (!timeDisplay) return;
    
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    timeDisplay.textContent = `⏰ ${hours}ч ${mins}м осталось`;
    timeDisplay.style.background = minutes < 30 ? '#ff6b6b' : '#51cf66';
    timeDisplay.style.display = 'block';
}

function showTimeLimitModal(message) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>⏰ Время игры</h2>
            <div style="text-align: center; padding: 20px;">
                <div style="font-size: 3em;">🕒</div>
                <h3>${message}</h3>
                <p>Игра будет доступна через:</p>
                <div style="font-size: 2em; font-weight: bold; color: #ff6b6b;" id="cooldownTimer">24:00:00</div>
                <p><small>Отдохни, погуляй, сделай уроки! 🎯</small></p>
            </div>
            <button onclick="closeModalAndLogout()" class="btn danger">🚪 Выйти</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    startCooldownTimer();
}

function closeModalAndLogout() {
    const modal = document.querySelector('.modal');
    if (modal) modal.remove();
    logout();
}

function startCooldownTimer() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const updateTimer = () => {
        const now = new Date();
        const diff = tomorrow - now;
        
        if (diff <= 0) {
            location.reload();
            return;
        }
        
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        const timerElement = document.getElementById('cooldownTimer');
        if (timerElement) {
            timerElement.textContent = 
                `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    };
    
    updateTimer();
    setInterval(updateTimer, 1000);
}

function updatePlayTime() {
    if (!currentUser) return;
    
    const today = new Date().toDateString();
    const lastPlayDate = currentUser.lastPlayDate ? new Date(currentUser.lastPlayDate).toDateString() : null;
    
    if (lastPlayDate !== today) {
        currentUser.dailyPlayTime = 0;
        currentUser.lastPlayDate = new Date().toISOString();
    }
    
    currentUser.dailyPlayTime = (currentUser.dailyPlayTime || 0) + 1;
    
    allUsers[currentUser.id] = currentUser;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    checkTimeLimit();
}

function checkTimeLimit() {
    if (!currentUser) return;
    
    const age = calculateAge(currentUser.birthDate);
    
    if (age < 6) {
        showTimeLimitModal('Детям до 6 лет игра запрещена');
        if (typeof stopGame === 'function') stopGame();
        return;
    }
    
    const remainingTime = getRemainingTime(currentUser);
    
    if (remainingTime <= 0) {
        showTimeLimitModal('Игровое время на сегодня закончилось');
        if (typeof stopGame === 'function') stopGame();
        return;
    }
    
    showRemainingTime(remainingTime);
}

// ==================== СИСТЕМА ПОЛЬЗОВАТЕЛЕЙ ====================
function generateShortUserId() {
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

function showRegister() {
    document.getElementById('authForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
}

function showLogin() {
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('authForm').style.display = 'block';
}

function register() {
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const birthDate = document.getElementById('birthDate').value;

    if (!birthDate) {
        alert('Пожалуйста, укажите дату рождения');
        return;
    }
    
    const age = calculateAge(birthDate);
    if (age < 6) {
        alert('Извините, игра доступна для детей от 6 лет');
        return;
    }
    
    if (age > 100) {
        alert('Пожалуйста, проверьте дату рождения');
        return;
    }

    if (username.length < 3) {
        alert('Логин должен быть не менее 3 символов');
        return;
    }
    
    if (password.length < 4) {
        alert('Пароль должен быть не менее 4 символов');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('Пароли не совпадают');
        return;
    }

    for (const userId in allUsers) {
        if (allUsers[userId].username.toLowerCase() === username.toLowerCase()) {
            alert('Этот логин уже занят!');
            return;
        }
    }

    const userId = generateShortUserId();
    const userData = {
        id: userId,
        username: username,
        password: password,
        birthDate: birthDate,
        age: age,
        createdAt: new Date().toISOString(),
        lastPlayDate: null,
        dailyPlayTime: 0,
        stats: {
            totalSolved: 0,
            totalCorrect: 0,
            totalTime: 0,
            bestStreak: 0,
            level: 1,
            friends: [],
            achievements: []
        },
        rewardStreak: 0,
        lastRewardDate: null
    };

    allUsers[userId] = userData;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    
    currentUser = userData;
    localStorage.setItem('currentUser', JSON.stringify(userData));
    
    document.getElementById('authModal').style.display = 'none';
    updateUserInterface();
    
    const timeLimit = getTimeLimit(age);
    alert(`🎉 Добро пожаловать, ${username}!\n\n⏰ Игровое время: ${timeLimit} минут в день\n📅 Возраст: ${age} лет\n🆔 Ваш ID: ${userId}`);
}

function login() {
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value;

    allUsers = JSON.parse(localStorage.getItem('mathUsers')) || {};
    
    let foundUser = null;
    for (const userId in allUsers) {
        const user = allUsers[userId];
        if (user.username.toLowerCase() === username.toLowerCase() && user.password === password) {
            foundUser = user;
            break;
        }
    }

    if (foundUser) {
        currentUser = foundUser;
        localStorage.setItem('currentUser', JSON.stringify(foundUser));
        document.getElementById('authModal').style.display = 'none';
        updateUserInterface();
        
        if (!canPlayToday(currentUser)) {
            showTimeLimitModal('Игровое время на сегодня закончилось');
        } else {
            const remainingTime = getRemainingTime(currentUser);
            showRemainingTime(remainingTime);
        }
        
        // Проверяем ежедневные награды
        setTimeout(checkDailyRewards, 1000);
    } else {
        alert('❌ Неверный логин или пароль');
    }
}

function logout() {
    if (confirm('Вы уверены, что хотите выйти?')) {
        if (playTimeInterval) {
            clearInterval(playTimeInterval);
            playTimeInterval = null;
        }
        
        currentUser = null;
        localStorage.removeItem('currentUser');
        document.getElementById('authModal').style.display = 'flex';
        const timeDisplay = document.getElementById('timeLimitDisplay');
        if (timeDisplay) timeDisplay.style.display = 'none';
        updateUserInterface();
    }
}

function loadUser() {
    allUsers = JSON.parse(localStorage.getItem('mathUsers')) || {};
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            document.getElementById('authModal').style.display = 'none';
            updateUserInterface();
            
            // Создаем элемент для таймера если его нет
            let timeDisplay = document.getElementById('timeLimitDisplay');
            if (!timeDisplay) {
                timeDisplay = document.createElement('div');
                timeDisplay.id = 'timeLimitDisplay';
                timeDisplay.style.cssText = `
                    position: fixed;
                    top: 100px;
                    right: 20px;
                    background: #51cf66;
                    color: white;
                    padding: 10px 15px;
                    border-radius: 10px;
                    font-weight: bold;
                    z-index: 1000;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                `;
                document.body.appendChild(timeDisplay);
            }
            
            if (canPlayToday(currentUser)) {
                const remainingTime = getRemainingTime(currentUser);
                showRemainingTime(remainingTime);
            } else {
                showTimeLimitModal('Игровое время на сегодня закончилось');
            }
            
            // Проверяем ежедневные награды
            setTimeout(checkDailyRewards, 1000);
        } catch (error) {
            console.error('Ошибка загрузки пользователя:', error);
            localStorage.removeItem('currentUser');
        }
    }
}

function updateUserInterface() {
    const greeting = document.getElementById('userGreeting');
    if (currentUser) {
        greeting.textContent = `👋 Привет, ${currentUser.username}! (ID: ${currentUser.id})`;
    } else {
        greeting.textContent = 'Гость';
    }
}

// ==================== ПРОФИЛЬ И ДРУЗЬЯ ====================
function showProfile() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>👤 Мой профиль</h2>
            <div style="background: #f0f0f0; padding: 10px; border-radius: 5px; margin: 10px 0;">
                <strong>ID:</strong> ${currentUser.id}
            </div>
            
            <div style="margin: 20px 0;">
                <h3>📊 Статистика</h3>
                <p>🔸 Уровень: ${currentUser.stats.level}</p>
                <p>🔸 Всего решено: ${currentUser.stats.totalSolved}</p>
                <p>🔸 Лучшая серия: ${currentUser.stats.bestStreak}</p>
                <p>🔸 Друзей: ${currentUser.stats.friends.length}</p>
                <p>🔸 Возраст: ${currentUser.age} лет</p>
                <p>🔸 Лимит времени: ${getTimeLimit(currentUser.age)} мин/день</p>
            </div>

            <div style="margin: 20px 0;">
                <h3>✏️ Изменить данные</h3>
                <input type="text" id="profileUsername" value="${currentUser.username}" placeholder="Новый логин">
                <input type="password" id="profilePassword" placeholder="Новый пароль">
                <button onclick="updateProfile()" class="btn primary" style="width: 100%; margin: 10px 0;">💾 Сохранить изменения</button>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function updateProfile() {
    const newUsername = document.getElementById('profileUsername').value.trim();
    const newPassword = document.getElementById('profilePassword').value;

    if (newUsername.length < 3) {
        alert('Логин должен быть не менее 3 символов');
        return;
    }

    // Проверка логина
    for (const userId in allUsers) {
        if (allUsers[userId].username.toLowerCase() === newUsername.toLowerCase() && userId !== currentUser.id) {
            alert('Этот логин уже занят!');
            return;
        }
    }

    currentUser.username = newUsername;
    if (newPassword) {
        if (newPassword.length < 4) {
            alert('Пароль должен быть не менее 4 символов');
            return;
        }
        currentUser.password = newPassword;
    }

    allUsers[currentUser.id] = currentUser;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    updateUserInterface();
    alert('✅ Профиль обновлен!');
    document.querySelector('.modal')?.remove();
}

// ==================== ЕЖЕДНЕВНЫЕ НАГРАДЫ ====================
function checkDailyRewards() {
    if (!currentUser) return;
    
    const today = new Date().toDateString();
    const lastRewardDate = currentUser.lastRewardDate ? new Date(currentUser.lastRewardDate).toDateString() : null;
    
    if (lastRewardDate !== today) {
        showDailyRewardModal();
    }
}

function showDailyRewardModal() {
    const streak = currentUser.rewardStreak || 0;
    const newStreak = streak + 1;
    
    const rewards = [
        { day: 1, reward: "+10% к опыту на сегодня", icon: "📈" },
        { day: 2, reward: "Бонус к серии +2", icon: "🔥" },
        { day: 3, reward: "Новый скин калькулятора", icon: "🎨" },
        { day: 7, reward: "Супер-усилитель на 1 час", icon: "⚡" }
    ];
    
    const todayReward = rewards.find(r => r.day === newStreak) || rewards[0];
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🎁 Ежедневная награда</h2>
            <div style="text-align: center; padding: 20px;">
                <div style="font-size: 4em;">${todayReward.icon}</div>
                <h3>День ${newStreak}</h3>
                <p style="font-size: 1.2em; color: var(--primary);">${todayReward.reward}</p>
                <p><small>Заходите завтра для получения следующей награды!</small></p>
            </div>
            <button onclick="claimDailyReward(${newStreak})" class="btn primary">🎯 Забрать награду</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function claimDailyReward(streak) {
    currentUser.lastRewardDate = new Date().toISOString();
    currentUser.rewardStreak = streak;
    
    // Применяем бонусы
    switch(streak) {
        case 1:
            currentUser.dailyXPBonus = 1.1; // +10% к опыту
            break;
        case 3:
            currentUser.hasCalculatorSkin = true;
            break;
    }
    
    allUsers[currentUser.id] = currentUser;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    document.querySelector('.modal').remove();
    alert('🎉 Награда получена!');
}

// Загружаем пользователя при старте
loadUser();