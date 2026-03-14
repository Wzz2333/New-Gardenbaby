/**
 * ============================================
 * 花园宝宝 - 任务管理逻辑文件
 * 模仿 Python Kivy 版本的功能逻辑
 * ============================================
 */

// ============================================
// 第一部分：全局数据和状态
// ============================================

// 古诗数据（从 sources/data/text.txt 加载，这里提供默认值）
let poems = [
    "床前明月光，疑是地上霜。",
    "欲穷千里目，更上一层楼。",
    "春眠不觉晓，处处闻啼鸟。",
    "读书破万卷，下笔如有神。",
    "学而不思则罔，思而不学则殆。",
    "千里之行，始于足下。",
    "不积跬步，无以至千里。",
    "宝剑锋从磨砺出，梅花香自苦寒来。"
];

// 任务数据
let tasks = [];
let completedTasks = [];
let activeTaskId = null;

// 用户配置
let userProfile = {
    username: '小英雄',
    avatarPath: 'sources/avatars/head0.png',
    backgroundImage: 'sources/backgrounds/bk0.jpg',
    backgroundAlpha: 1.0,
    isBlackFont: true
};

// 编辑任务临时数据
let editingTaskId = null;
let tempSteps = [];

// 定时器
let countdownTimer = null;

// ============================================
// 第二部分：页面初始化
// ============================================

// 当页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 1. 加载保存的数据
    loadAllData();
    
    // 2. 初始化页面
    initializePage();
    
    // 3. 启动时间更新
    startTimeUpdate();
    
    // 4. 加载古诗
    loadPoems();
    
    console.log('🌸 花园宝宝学习打卡系统已启动！');
});

/**
 * 初始化页面
 */
function initializePage() {
    // 更新用户信息显示
    updateProfileDisplay();
    
    // 更新背景
    updateBackground();
    
    // 显示主界面
    showSection('main');
    
    // 更新任务显示
    updateActiveTaskDisplay();
}

/**
 * 加载所有保存的数据
 */
function loadAllData() {
    try {
        // 加载任务数据
        const savedTasks = localStorage.getItem('gardenbaby_tasks');
        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
        }
        
        // 加载已完成任务
        const savedCompleted = localStorage.getItem('gardenbaby_completed_tasks');
        if (savedCompleted) {
            completedTasks = JSON.parse(savedCompleted);
        }
        
        // 加载活跃任务 ID
        const savedActiveId = localStorage.getItem('gardenbaby_active_task_id');
        if (savedActiveId) {
            activeTaskId = savedActiveId;
        }
        
        // 加载用户配置
        const savedProfile = localStorage.getItem('gardenbaby_profile');
        if (savedProfile) {
            const profile = JSON.parse(savedProfile);
            userProfile = { ...userProfile, ...profile };
        }
    } catch (e) {
        console.error('加载数据失败:', e);
    }
}

/**
 * 保存所有数据
 */
function saveAllData() {
    try {
        localStorage.setItem('gardenbaby_tasks', JSON.stringify(tasks));
        localStorage.setItem('gardenbaby_completed_tasks', JSON.stringify(completedTasks));
        localStorage.setItem('gardenbaby_active_task_id', activeTaskId || '');
        localStorage.setItem('gardenbaby_profile', JSON.stringify(userProfile));
    } catch (e) {
        console.error('保存数据失败:', e);
    }
}

/**
 * 从文件加载古诗
 */
function loadPoems() {
    // 尝试从 sources/data/text.txt 加载
    fetch('sources/data/text.txt')
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.text();
        })
        .then(text => {
            const lines = text.split('\n').filter(line => line.trim());
            if (lines.length > 0) {
                poems = lines;
            }
        })
        .catch(error => {
            console.log('使用默认古诗数据');
        });
}

// ============================================
// 第三部分：页面导航
// ============================================

/**
 * 显示指定页面
 */
function showSection(sectionId) {
    // 隐藏所有页面
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });
    
    // 显示目标页面
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.style.display = 'block';
        setTimeout(() => targetSection.classList.add('active'), 10);
    }
    
    // 更新导航按钮状态
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // 激活对应导航按钮
    const navMap = {
        'garden': 0,
        'main': 1,
        'profile': 2
    };
    
    if (navMap[sectionId] !== undefined) {
        const navBtns = document.querySelectorAll('.nav-btn');
        if (navBtns[navMap[sectionId]]) {
            navBtns[navMap[sectionId]].classList.add('active');
        }
    }
    
    // 页面特定初始化
    if (sectionId === 'main') {
        updateActiveTaskDisplay();
        changePoetry();
    } else if (sectionId === 'task-management') {
        renderTaskList();
    } else if (sectionId === 'history') {
        renderHistoryList();
    } else if (sectionId === 'update-log') {
        loadLogFiles();
    }
}

// ============================================
// 第四部分：时间显示和倒计时
// ============================================

/**
 * 启动时间更新
 */
function startTimeUpdate() {
    updateTime();
    setInterval(updateTime, 1000);
    
    // 启动倒计时检查
    startCountdownCheck();
    setInterval(startCountdownCheck, 1000);
}

/**
 * 更新时间显示
 */
function updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('zh-CN', { hour12: false });
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        timeElement.textContent = timeStr;
    }
}

/**
 * 启动倒计时检查
 */
function startCountdownCheck() {
    if (!activeTaskId) {
        // 没有活跃任务，显示时间
        const timeDisplay = document.getElementById('time-display');
        if (timeDisplay) {
            timeDisplay.classList.add('visible');
        }
        return;
    }
    
    // 有活跃任务，隐藏时间，更新任务信息
    const timeDisplay = document.getElementById('time-display');
    if (timeDisplay) {
        timeDisplay.classList.remove('visible');
    }
    
    updateActiveTaskDisplay();
}

// ============================================
// 第五部分：任务管理功能
// ============================================

/**
 * 更新活跃任务显示
 */
function updateActiveTaskDisplay() {
    const taskInfoSection = document.getElementById('task-info-section');
    const taskNameEl = document.getElementById('task-name');
    const taskDetailEl = document.getElementById('task-detail');
    const startTaskBtn = document.getElementById('start-task-btn');
    const stepsList = document.getElementById('steps-list');
    const stepsContainer = document.getElementById('steps-scroll-container');
    const reminderLabel = document.getElementById('reminder-label');
    
    if (!activeTaskId) {
        // 没有活跃任务，隐藏任务信息区域
        if (taskInfoSection) taskInfoSection.classList.add('hidden');
        if (stepsContainer) stepsContainer.classList.add('hidden');
        if (reminderLabel) reminderLabel.textContent = '';
        return;
    }
    
    // 查找任务
    const task = tasks.find(t => t.id === activeTaskId);
    if (!task) {
        activeTaskId = null;
        saveAllData();
        return;
    }
    
    // 显示任务信息区域
    if (taskInfoSection) taskInfoSection.classList.remove('hidden');
    if (stepsContainer) stepsContainer.classList.remove('hidden');
    
    // 更新任务名称
    if (taskNameEl) taskNameEl.textContent = task.name;
    
    // 更新任务详情
    const steps = task.steps || [];
    const remainingSteps = steps.filter(s => !s.completed).length;
    const unit = task.durationUnit || '分钟';
    
    let detailText = `时长：${task.duration}${unit} | 剩余步骤：${remainingSteps}步`;
    
    if (task.startTime) {
        const remainingTime = calculateRemainingTime(task);
        if (remainingTime > 0) {
            const timeStr = formatRemainingTime(remainingTime);
            const startTimeStr = new Date(task.startTime).toLocaleString('zh-CN');
            detailText += `\n剩余时间：${timeStr}\n开始时间：${startTimeStr}`;
        }
        
        // 检查是否超时
        if (remainingTime < 0) {
            if (reminderLabel) reminderLabel.textContent = '任务已超时，请尽快完成！';
        } else if (remainingTime < 10 * 60) {
            if (reminderLabel) reminderLabel.textContent = '任务即将超时，请尽快完成！';
        } else {
            if (reminderLabel) reminderLabel.textContent = '';
        }
    }
    
    if (taskDetailEl) taskDetailEl.textContent = detailText;
    
    // 更新开始按钮
    if (startTaskBtn) {
        if (task.startTime) {
            startTaskBtn.style.opacity = '0';
            startTaskBtn.style.pointerEvents = 'none';
        } else {
            startTaskBtn.textContent = '开始任务';
            startTaskBtn.style.opacity = '1';
            startTaskBtn.style.pointerEvents = 'auto';
        }
    }
    
    // 渲染步骤列表
    renderSteps(steps);
    
    // 更新花朵
    updateFlower(task);
}

/**
 * 计算剩余时间
 */
function calculateRemainingTime(task) {
    if (!task.startTime || !task.duration) return 0;
    
    const duration = parseInt(task.duration);
    const unit = task.durationUnit || '分钟';
    let durationInMinutes = duration;
    
    if (unit === '小时') durationInMinutes *= 60;
    else if (unit === '天') durationInMinutes *= 1440;
    
    const endTime = task.startTime + durationInMinutes * 60 * 1000;
    return endTime - Date.now();
}

/**
 * 格式化剩余时间
 */
function formatRemainingTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
        return `${hours}小时${minutes}分钟`;
    } else {
        return `${minutes}分${seconds}秒`;
    }
}

/**
 * 渲染步骤列表
 */
function renderSteps(steps) {
    const stepsList = document.getElementById('steps-list');
    if (!stepsList) return;
    
    stepsList.innerHTML = '';
    
    steps.forEach((step, index) => {
        const stepItem = document.createElement('div');
        stepItem.className = 'step-item';
        
        const stepName = document.createElement('span');
        stepName.className = 'step-name';
        stepName.textContent = `${index + 1}. ${step.name}`;
        
        const statusBtn = document.createElement('button');
        statusBtn.className = 'step-status-btn';
        statusBtn.textContent = step.completed ? '✓' : '□';
        statusBtn.onclick = () => toggleStepCompletion(index);
        
        stepItem.appendChild(stepName);
        stepItem.appendChild(statusBtn);
        stepsList.appendChild(stepItem);
    });
}

/**
 * 更新花朵显示
 */
function updateFlower(task) {
    const flowerImg = document.getElementById('flower-image');
    if (!flowerImg || !task) return;
    
    const steps = task.steps || [];
    const totalSteps = steps.length || 1;
    const completedSteps = steps.filter(s => s.completed).length;
    const progressRatio = completedSteps / totalSteps;
    
    let flowerNum = 1;
    if (progressRatio >= 0.75) flowerNum = 4;
    else if (progressRatio >= 0.5) flowerNum = 3;
    else if (progressRatio >= 0.25) flowerNum = 2;
    
    flowerImg.src = `sources/flowers/flower${flowerNum}.png`;
}

/**
 * 开始任务
 */
function startTask() {
    if (!activeTaskId) return;
    
    const task = tasks.find(t => t.id === activeTaskId);
    if (!task || task.startTime) return;
    
    // 记录开始时间
    task.startTime = Date.now();
    
    // 计算结束时间
    const duration = parseInt(task.duration);
    const unit = task.durationUnit || '分钟';
    let durationInMinutes = duration;
    
    if (unit === '小时') durationInMinutes *= 60;
    else if (unit === '天') durationInMinutes *= 1440;
    
    task.endTime = task.startTime + durationInMinutes * 60 * 1000;
    
    // 保存数据
    saveAllData();
    
    // 更新显示
    updateActiveTaskDisplay();
}

/**
 * 切换步骤完成状态
 */
function toggleStepCompletion(stepIndex) {
    if (!activeTaskId) return;
    
    const task = tasks.find(t => t.id === activeTaskId);
    if (!task) return;
    
    const steps = task.steps || [];
    if (stepIndex < 0 || stepIndex >= steps.length) return;
    
    // 切换状态
    steps[stepIndex].completed = !steps[stepIndex].completed;
    
    // 检查是否所有步骤都完成
    const remainingSteps = steps.filter(s => !s.completed).length;
    if (remainingSteps === 0) {
        completeTask(task);
        return;
    }
    
    // 保存数据
    saveAllData();
    
    // 更新显示
    updateActiveTaskDisplay();
}

/**
 * 完成任务
 */
function completeTask(task) {
    // 从任务列表移除
    tasks = tasks.filter(t => t.id !== task.id);
    
    // 添加到已完成列表
    task.completedAt = Date.now();
    completedTasks.push(task);
    
    // 清除活跃任务
    activeTaskId = null;
    
    // 保存数据
    saveAllData();
    
    // 更新显示
    updateActiveTaskDisplay();
    
    // 显示祝贺弹窗
    showPopup('任务完成', `
        <div style="text-align: center; padding: 20px;">
            <p style="font-size: 20px; margin-bottom: 20px;">🎉 恭喜！该任务已完成！</p>
            <button class="popup-close-btn" onclick="closePopup()">关闭</button>
        </div>
    `);
}

// ============================================
// 第六部分：古诗显示
// ============================================

/**
 * 随机切换古诗
 */
function changePoetry() {
    if (!poems || poems.length === 0) return;
    
    const randomIndex = Math.floor(Math.random() * poems.length);
    const poem = poems[randomIndex];
    
    // 尝试分割诗句
    const delimiters = ['，', '。', ',', '.', '；', ';'];
    let leftText = '';
    let rightText = '';
    
    for (const punc of delimiters) {
        if (poem.includes(punc)) {
            const parts = poem.split(punc, 1);
            if (parts.length >= 2 && parts[0] && parts[1]) {
                leftText = parts[0].trim().split('').join('\n') + punc;
                rightText = parts[1].trim().split('').join('\n');
                break;
            }
        }
    }
    
    if (!leftText) {
        leftText = poem.split('').join('\n');
    }
    
    const poetryLeft = document.getElementById('poetry-left');
    const poetryRight = document.getElementById('poetry-right');
    
    if (poetryLeft) poetryLeft.textContent = leftText;
    if (poetryRight) poetryRight.textContent = rightText;
}

// ============================================
// 第七部分：任务列表管理
// ============================================

/**
 * 渲染任务列表
 */
function renderTaskList() {
    const container = document.getElementById('task-list-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (tasks.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">暂无任务，点击右上角"创建新任务"添加</p>';
        return;
    }
    
    // 按创建时间排序
    const sortedTasks = [...tasks].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    
    sortedTasks.forEach(task => {
        const item = document.createElement('div');
        item.className = 'task-list-item';
        
        const text = document.createElement('span');
        text.className = 'task-list-item-text';
        const unit = task.durationUnit || '分钟';
        text.textContent = `${task.name} (${task.duration}${unit})`;
        
        const menuBtn = document.createElement('button');
        menuBtn.className = 'task-list-item-btn';
        menuBtn.textContent = '⋮';
        menuBtn.onclick = () => showTaskMenu(task);
        
        item.appendChild(text);
        item.appendChild(menuBtn);
        container.appendChild(item);
    });
}

/**
 * 显示任务菜单
 */
function showTaskMenu(task) {
    const isMainDisplay = activeTaskId === task.id;
    
    let buttons = '';
    
    // 在主界面显示/取消显示
    if (isMainDisplay) {
        buttons += `<button class="popup-close-btn" style="background: #ff9800;" onclick="setActiveTask(''); closePopup();">取消显示</button>`;
    } else {
        buttons += `<button class="popup-close-btn" style="background: #4caf50;" onclick="setActiveTask('${task.id}'); closePopup();">在主界面显示</button>`;
    }
    
    // 开始/结束任务
    if (!task.startTime) {
        buttons += `<button class="popup-close-btn" style="background: #2196f3;" onclick="startTaskFromMenu('${task.id}'); closePopup();">开始任务</button>`;
    } else {
        buttons += `<button class="popup-close-btn" style="background: #f44336;" onclick="endTaskFromMenu('${task.id}'); closePopup();">结束任务</button>`;
    }
    
    // 删除任务
    buttons += `<button class="popup-close-btn" style="background: #9e9e9e;" onclick="deleteTask('${task.id}'); closePopup();">删除任务</button>`;
    
    // 编辑任务
    buttons += `<button class="popup-close-btn" style="background: #673ab7;" onclick="editTaskFromMenu('${task.id}'); closePopup();">编辑任务</button>`;
    
    const content = `
        <div style="padding: 20px;">
            <h3 style="margin-bottom: 20px;">任务：${task.name}</h3>
            <div style="display: flex; flex-direction: column; gap: 10px;">
                ${buttons}
            </div>
        </div>
    `;
    
    showPopup('任务操作', content);
}

/**
 * 设置活跃任务
 */
function setActiveTask(taskId) {
    activeTaskId = taskId || null;
    saveAllData();
}

/**
 * 从菜单开始任务
 */
function startTaskFromMenu(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    task.startTime = Date.now();
    
    const duration = parseInt(task.duration);
    const unit = task.durationUnit || '分钟';
    let durationInMinutes = duration;
    
    if (unit === '小时') durationInMinutes *= 60;
    else if (unit === '天') durationInMinutes *= 1440;
    
    task.endTime = task.startTime + durationInMinutes * 60 * 1000;
    
    saveAllData();
    
    if (activeTaskId === taskId) {
        updateActiveTaskDisplay();
    }
}

/**
 * 从菜单结束任务
 */
function endTaskFromMenu(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // 删除任务
    tasks = tasks.filter(t => t.id !== taskId);
    
    if (activeTaskId === taskId) {
        activeTaskId = null;
    }
    
    saveAllData();
    renderTaskList();
}

/**
 * 删除任务
 */
function deleteTask(taskId) {
    if (!confirm('确定要删除这个任务吗？')) return;
    
    tasks = tasks.filter(t => t.id !== taskId);
    
    if (activeTaskId === taskId) {
        activeTaskId = null;
    }
    
    saveAllData();
    renderTaskList();
}

/**
 * 从菜单编辑任务
 */
function editTaskFromMenu(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    showEditTask(task);
}

// ============================================
// 第八部分：编辑任务功能
// ============================================

/**
 * 显示编辑任务页面
 */
function showEditTask(task = null) {
    editingTaskId = task ? task.id : null;
    tempSteps = task ? [...task.steps] : [{ name: '步骤 1', completed: false }];
    
    const nameInput = document.getElementById('edit-task-name');
    const durationInput = document.getElementById('edit-task-duration');
    const unitSelect = document.getElementById('edit-task-duration-unit');
    
    if (task) {
        nameInput.value = task.name;
        durationInput.value = task.duration;
        unitSelect.value = task.durationUnit || '分钟';
    } else {
        nameInput.value = '';
        durationInput.value = '';
        unitSelect.value = '分钟';
    }
    
    showSection('edit-task');
}

/**
 * 取消编辑
 */
function cancelEdit() {
    editingTaskId = null;
    tempSteps = [];
    showSection('task-management');
}

/**
 * 管理步骤
 */
function manageSteps() {
    const modal = document.getElementById('steps-modal');
    const stepsList = document.getElementById('modal-steps-list');
    
    renderModalSteps(stepsList);
    
    modal.style.display = 'flex';
}

/**
 * 渲染模态框步骤列表
 */
function renderModalSteps(container) {
    container.innerHTML = '';
    
    tempSteps.forEach((step, index) => {
        const row = document.createElement('div');
        row.className = 'modal-step-row';
        
        const input = document.createElement('input');
        input.type = 'text';
        input.value = step.name;
        input.onchange = (e) => updateStepName(index, e.target.value);
        
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '删除';
        deleteBtn.onclick = () => deleteStep(index);
        
        row.appendChild(input);
        row.appendChild(deleteBtn);
        container.appendChild(row);
    });
}

/**
 * 更新步骤名称
 */
function updateStepName(index, name) {
    if (index >= 0 && index < tempSteps.length) {
        tempSteps[index].name = name;
    }
}

/**
 * 删除步骤
 */
function deleteStep(index) {
    if (tempSteps.length <= 1) {
        alert('至少保留一个步骤');
        return;
    }
    
    tempSteps.splice(index, 1);
    
    // 重新编号
    tempSteps.forEach((step, i) => {
        if (step.name.startsWith('步骤 ')) {
            step.name = `步骤 ${i + 1}`;
        }
    });
    
    const stepsList = document.getElementById('modal-steps-list');
    renderModalSteps(stepsList);
}

/**
 * 添加步骤
 */
function addStep() {
    tempSteps.push({ name: `步骤 ${tempSteps.length + 1}`, completed: false });
    const stepsList = document.getElementById('modal-steps-list');
    renderModalSteps(stepsList);
}

/**
 * 关闭步骤模态框
 */
function closeStepsModal() {
    const modal = document.getElementById('steps-modal');
    modal.style.display = 'none';
}

/**
 * 保存任务
 */
function saveTask() {
    const nameInput = document.getElementById('edit-task-name');
    const durationInput = document.getElementById('edit-task-duration');
    const unitSelect = document.getElementById('edit-task-duration-unit');
    
    const name = nameInput.value.trim();
    const duration = durationInput.value.trim();
    const durationUnit = unitSelect.value;
    
    if (!name) {
        alert('请输入任务名称');
        return;
    }
    
    if (!duration) {
        alert('请输入任务时长');
        return;
    }
    
    if (editingTaskId) {
        // 更新已有任务
        const task = tasks.find(t => t.id === editingTaskId);
        if (task) {
            task.name = name;
            task.duration = duration;
            task.durationUnit = durationUnit;
            task.steps = tempSteps;
            task.frequency = String(tempSteps.length);
            task.totalFrequency = String(tempSteps.length);
        }
    } else {
        // 创建新任务
        const newTask = {
            id: 'task_' + Date.now(),
            name: name,
            duration: duration,
            durationUnit: durationUnit,
            steps: tempSteps,
            frequency: String(tempSteps.length),
            totalFrequency: String(tempSteps.length),
            createdAt: Date.now()
        };
        tasks.push(newTask);
    }
    
    saveAllData();
    editingTaskId = null;
    tempSteps = [];
    showSection('task-management');
}

// ============================================
// 第九部分：历史记录
// ============================================

/**
 * 渲染历史列表
 */
function renderHistoryList() {
    const container = document.getElementById('history-list-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (completedTasks.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">暂无历史记录</p>';
        return;
    }
    
    // 按完成时间倒序排序
    const sortedTasks = [...completedTasks].sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
    
    sortedTasks.forEach(task => {
        const item = document.createElement('div');
        item.className = 'history-item';
        
        const text = document.createElement('span');
        text.className = 'history-item-text';
        const dateStr = new Date(task.completedAt).toLocaleDateString('zh-CN');
        text.textContent = `${task.name} (完成于：${dateStr})`;
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'history-item-btn';
        deleteBtn.textContent = '删除';
        deleteBtn.onclick = () => deleteHistoryItem(task.id);
        
        item.appendChild(text);
        item.appendChild(deleteBtn);
        container.appendChild(item);
    });
}

/**
 * 删除历史记录
 */
function deleteHistoryItem(taskId) {
    completedTasks = completedTasks.filter(t => t.id !== taskId);
    saveAllData();
    renderHistoryList();
}

/**
 * 清空历史
 */
function clearHistory() {
    if (!confirm('确定要清空所有历史记录吗？')) return;
    
    completedTasks = [];
    saveAllData();
    renderHistoryList();
}

// ============================================
// 第十部分：用户配置
// ============================================

/**
 * 更新用户信息显示
 */
function updateProfileDisplay() {
    const usernameBtn = document.getElementById('username-btn');
    const avatarImg = document.getElementById('avatar-image');
    
    if (usernameBtn) usernameBtn.textContent = userProfile.username;
    if (avatarImg) avatarImg.src = userProfile.avatarPath;
}

/**
 * 更新背景
 */
function updateBackground() {
    document.body.style.backgroundImage = `url('${userProfile.backgroundImage}')`;
}

/**
 * 切换页面时更新背景（花园页面使用固定背景）
 */
function updateBackgroundForSection(sectionId) {
    if (sectionId === 'garden') {
        document.body.style.backgroundImage = "url('sources/backgrounds/bk9.jpg')";
    } else {
        updateBackground();
    }
}

/**
 * 更换背景
 */
function changeBackground() {
    const select = document.getElementById('background-select');
    userProfile.backgroundImage = select.value;
    updateBackground();
    saveAllData();
}

/**
 * 更换透明度
 */
function changeAlpha() {
    const slider = document.getElementById('alpha-slider');
    userProfile.backgroundAlpha = parseFloat(slider.value);
    document.body.style.backgroundImage = `url('${userProfile.backgroundImage}')`;
    saveAllData();
}

/**
 * 切换字体颜色
 */
function changeFontColor() {
    const checkbox = document.getElementById('font-color-switch');
    userProfile.isBlackFont = checkbox.checked;
    document.body.style.color = userProfile.isBlackFont ? '#000' : '#fff';
    saveAllData();
}

/**
 * 显示头像选择弹窗
 */
function showAvatarPopup() {
    const avatars = ['head0.png', 'head1.png', 'head2.png', 'head3.png'];
    
    let html = '<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; padding: 20px;">';
    avatars.forEach(avatar => {
        const path = `sources/avatars/${avatar}`;
        html += `
            <img src="${path}" alt="${avatar}" 
                 style="width: 100px; height: 100px; border-radius: 10px; cursor: pointer; border: 3px solid #eee;"
                 onclick="changeAvatar('${path}')">
        `;
    });
    html += '</div>';
    
    showPopup('选择头像', html);
}

/**
 * 更换头像
 */
function changeAvatar(path) {
    userProfile.avatarPath = path;
    updateProfileDisplay();
    saveAllData();
    closePopup();
}

/**
 * 显示用户名修改弹窗
 */
function showUsernamePopup() {
    const html = `
        <div style="padding: 20px;">
            <input type="text" id="username-input" value="${userProfile.username}" 
                   style="width: 100%; padding: 10px; font-size: 16px; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 15px;">
            <button class="popup-close-btn" onclick="changeUsername()">保存</button>
        </div>
    `;
    
    showPopup('修改用户名', html);
}

/**
 * 修改用户名
 */
function changeUsername() {
    const input = document.getElementById('username-input');
    if (input) {
        userProfile.username = input.value.trim() || '小英雄';
        updateProfileDisplay();
        saveAllData();
        closePopup();
    }
}

// ============================================
// 第十一部分：更新日志
// ============================================

/**
 * 加载日志文件列表
 */
function loadLogFiles() {
    const container = document.getElementById('log-list-container');
    if (!container) return;
    
    // 这里简化处理，实际应该通过 fetch 读取 sources/logs/ 目录
    const logFiles = ['beta0.2.1', 'beta0.2.2', 'beta0.2.3', 'beta0.2.4', 'beta0.2.5'];
    
    container.innerHTML = '';
    
    logFiles.forEach(logFile => {
        const btn = document.createElement('button');
        btn.className = 'log-item-btn';
        btn.textContent = logFile;
        btn.onclick = () => showLogDetail(logFile);
        container.appendChild(btn);
    });
}

/**
 * 显示日志详情
 */
function showLogDetail(logFile) {
    fetch(`sources/logs/${logFile}.txt`)
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.text();
        })
        .then(content => {
            const html = `
                <div style="padding: 20px; max-height: 400px; overflow-y: auto;">
                    <h3 style="margin-bottom: 15px;">${logFile}</h3>
                    <pre style="white-space: pre-wrap; line-height: 1.6; color: #333;">${content}</pre>
                </div>
                <button class="popup-close-btn" onclick="closePopup()">关闭</button>
            `;
            showPopup(logFile, html);
        })
        .catch(error => {
            showPopup('错误', `<p style="padding: 20px;">无法加载日志文件：${error.message}</p>`);
        });
}

// ============================================
// 第十二部分：弹窗功能
// ============================================

/**
 * 显示未完成的任务
 */
function showPendingTasks() {
    if (activeTaskId) return; // 有活跃任务时不显示
    
    const pendingTasks = tasks;
    
    if (pendingTasks.length === 0) {
        const html = `
            <div style="padding: 20px; text-align: center;">
                <p style="font-size: 18px; margin-bottom: 20px;">没有未完成的任务</p>
                <button class="popup-close-btn" onclick="closePopup()">关闭</button>
            </div>
        `;
        showPopup('任务列表', html);
        return;
    }
    
    let html = '<div style="padding: 20px;">';
    html += '<h3 style="margin-bottom: 15px;">未完成的任务</h3>';
    
    pendingTasks.forEach(task => {
        const unit = task.durationUnit || '分钟';
        html += `
            <div class="popup-task-item" style="margin-bottom: 10px;">
                <h4>${task.name}</h4>
                <p>时长：${task.duration}${unit}</p>
                <button class="popup-close-btn" style="margin-top: 10px; padding: 8px;" 
                        onclick="startTaskFromPopup('${task.id}')">开始任务</button>
            </div>
        `;
    });
    
    html += '<button class="popup-close-btn" onclick="closePopup()">关闭</button>';
    html += '</div>';
    
    showPopup('任务列表', html);
}

/**
 * 从弹窗开始任务
 */
function startTaskFromPopup(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    activeTaskId = taskId;
    task.startTime = Date.now();
    
    const duration = parseInt(task.duration);
    const unit = task.durationUnit || '分钟';
    let durationInMinutes = duration;
    
    if (unit === '小时') durationInMinutes *= 60;
    else if (unit === '天') durationInMinutes *= 1440;
    
    task.endTime = task.startTime + durationInMinutes * 60 * 1000;
    
    saveAllData();
    closePopup();
    updateActiveTaskDisplay();
}

/**
 * 显示弹窗
 */
function showPopup(title, content) {
    const overlay = document.getElementById('popup-overlay');
    const popupContent = document.getElementById('popup-content');
    
    popupContent.innerHTML = `<h3>${title}</h3>` + content;
    overlay.style.display = 'flex';
}

/**
 * 关闭弹窗
 */
function closePopup() {
    const overlay = document.getElementById('popup-overlay');
    overlay.style.display = 'none';
}

// 点击弹窗外部关闭
document.addEventListener('click', function(event) {
    const overlay = document.getElementById('popup-overlay');
    if (event.target === overlay) {
        closePopup();
    }
});

// ============================================
// 控制台输出欢迎信息
// ============================================
console.log('🌸 欢迎使用花园宝宝学习打卡系统！');
console.log('💡 提示：你可以在控制台使用以下命令：');
console.log('  - tasks: 查看所有任务');
console.log('  - completedTasks: 查看已完成任务');
console.log('  - saveAllData(): 手动保存数据');
