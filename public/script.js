// Global variables
let currentUser = null;
let currentStep = 1;
const totalSteps = 4;

// DOM elements
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
const navAuth = document.getElementById('navAuth');
const navUser = document.getElementById('navUser');
const loginModal = document.getElementById('loginModal');
const registerModal = document.getElementById('registerModal');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const logoutBtn = document.getElementById('logoutBtn');
const reportForm = document.getElementById('reportForm');
const trackForm = document.getElementById('trackForm');
const trackResult = document.getElementById('trackResult');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    checkAuthStatus();
});

function initializeApp() {
    // Set current date as default for incident date
    const now = new Date();
    const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('incidentDate').value = localDateTime;
}

function setupEventListeners() {
    // Navigation
    navToggle.addEventListener('click', toggleMobileMenu);
    
    // Auth buttons
    loginBtn.addEventListener('click', () => showModal('loginModal'));
    registerBtn.addEventListener('click', () => showModal('registerModal'));
    logoutBtn.addEventListener('click', logout);
    
    // Modal controls
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModals);
    });
    
    document.getElementById('showRegister').addEventListener('click', () => {
        closeModals();
        showModal('registerModal');
    });
    
    document.getElementById('showLogin').addEventListener('click', () => {
        closeModals();
        showModal('loginModal');
    });
    
    // Form submissions
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    reportForm.addEventListener('submit', handleReportSubmit);
    
    // Report form navigation
    document.getElementById('nextBtn').addEventListener('click', nextStep);
    document.getElementById('prevBtn').addEventListener('click', prevStep);
    
    // Track form
    document.getElementById('trackBtn').addEventListener('click', handleTrack);
    
    // Role change handler
    document.getElementById('regRole').addEventListener('change', handleRoleChange);
    
    // Anonymous checkbox
    document.getElementById('isAnonymous').addEventListener('change', handleAnonymousChange);
    
    // File upload preview
    document.getElementById('evidence').addEventListener('change', handleFilePreview);
    
    // Hero buttons
    document.getElementById('reportNowBtn').addEventListener('click', () => {
        document.getElementById('report').scrollIntoView({ behavior: 'smooth' });
    });
    
    document.getElementById('trackReportBtn').addEventListener('click', () => {
        document.getElementById('track').scrollIntoView({ behavior: 'smooth' });
    });
    
    // Smooth scrolling for nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

function toggleMobileMenu() {
    navMenu.classList.toggle('active');
    navToggle.classList.toggle('active');
}

function showModal(modalId) {
    closeModals();
    document.getElementById(modalId).style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
    document.body.style.overflow = 'auto';
}

function handleRoleChange() {
    const role = document.getElementById('regRole').value;
    const policeFields = document.getElementById('policeFields');
    
    if (role === 'police') {
        policeFields.style.display = 'block';
        document.getElementById('regBadge').required = true;
        document.getElementById('regDept').required = true;
    } else {
        policeFields.style.display = 'none';
        document.getElementById('regBadge').required = false;
        document.getElementById('regDept').required = false;
    }
}

function handleAnonymousChange() {
    const isAnonymous = document.getElementById('isAnonymous').checked;
    const contactInfo = document.getElementById('contactInfo');
    
    if (isAnonymous) {
        contactInfo.style.display = 'block';
    } else {
        contactInfo.style.display = 'none';
    }
}

function handleFilePreview(event) {
    const files = event.target.files;
    const preview = document.getElementById('filePreview');
    preview.innerHTML = '';
    
    Array.from(files).forEach(file => {
        const previewItem = document.createElement('div');
        previewItem.className = 'file-preview-item';
        
        const icon = document.createElement('i');
        if (file.type.startsWith('image/')) {
            icon.className = 'fas fa-image';
        } else if (file.type.startsWith('video/')) {
            icon.className = 'fas fa-video';
        } else if (file.type === 'application/pdf') {
            icon.className = 'fas fa-file-pdf';
        } else {
            icon.className = 'fas fa-file';
        }
        
        const fileName = document.createElement('p');
        fileName.textContent = file.name;
        
        previewItem.appendChild(icon);
        previewItem.appendChild(fileName);
        preview.appendChild(previewItem);
    });
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateAuthUI();
            closeModals();
            showMessage('Login berhasil!', 'success');
        } else {
            showMessage(data.message || 'Login gagal', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showMessage('Terjadi kesalahan saat login', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        phone: document.getElementById('regPhone').value,
        password: document.getElementById('regPassword').value,
        role: document.getElementById('regRole').value
    };
    
    if (formData.role === 'police') {
        formData.badgeNumber = document.getElementById('regBadge').value;
        formData.department = document.getElementById('regDept').value;
    }
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateAuthUI();
            closeModals();
            showMessage('Registrasi berhasil!', 'success');
        } else {
            showMessage(data.message || 'Registrasi gagal', 'error');
        }
    } catch (error) {
        console.error('Register error:', error);
        showMessage('Terjadi kesalahan saat registrasi', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    updateAuthUI();
    showMessage('Anda telah logout', 'success');
}

async function checkAuthStatus() {
    const token = localStorage.getItem('token');
    if (!token) return;
    
    try {
        const response = await fetch('/api/auth/me', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const user = await response.json();
            currentUser = user;
            updateAuthUI();
        } else {
            localStorage.removeItem('token');
        }
    } catch (error) {
        console.error('Auth check error:', error);
        localStorage.removeItem('token');
    }
}

function updateAuthUI() {
    if (currentUser) {
        navAuth.style.display = 'none';
        navUser.style.display = 'flex';
        document.getElementById('userName').textContent = currentUser.name;
    } else {
        navAuth.style.display = 'flex';
        navUser.style.display = 'none';
    }
}

function nextStep() {
    if (currentStep < totalSteps) {
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('active');
        currentStep++;
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');
        
        updateStepNavigation();
    }
}

function prevStep() {
    if (currentStep > 1) {
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('active');
        currentStep--;
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');
        
        updateStepNavigation();
    }
}

function updateStepNavigation() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');
    
    prevBtn.style.display = currentStep > 1 ? 'block' : 'none';
    nextBtn.style.display = currentStep < totalSteps ? 'block' : 'none';
    submitBtn.style.display = currentStep === totalSteps ? 'block' : 'none';
}

async function handleReportSubmit(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showMessage('Silakan login terlebih dahulu', 'error');
        showModal('loginModal');
        return;
    }
    
    const formData = new FormData();
    const reportData = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        category: document.getElementById('category').value,
        priority: document.getElementById('priority').value,
        location: {
            address: document.getElementById('address').value,
            city: document.getElementById('city').value,
            district: document.getElementById('district').value,
            coordinates: {
                lat: parseFloat(document.getElementById('lat').value) || null,
                lng: parseFloat(document.getElementById('lng').value) || null
            }
        },
        incidentDate: document.getElementById('incidentDate').value,
        isAnonymous: document.getElementById('isAnonymous').checked,
        contactInfo: {
            email: document.getElementById('contactEmail').value,
            phone: document.getElementById('contactPhone').value
        }
    };
    
    // Add form data
    Object.keys(reportData).forEach(key => {
        if (key === 'location') {
            Object.keys(reportData[key]).forEach(subKey => {
                if (subKey === 'coordinates') {
                    Object.keys(reportData[key][subKey]).forEach(coordKey => {
                        if (reportData[key][subKey][coordKey] !== null) {
                            formData.append(`location.${subKey}.${coordKey}`, reportData[key][subKey][coordKey]);
                        }
                    });
                } else {
                    formData.append(`location.${subKey}`, reportData[key][subKey]);
                }
            });
        } else if (key === 'contactInfo') {
            Object.keys(reportData[key]).forEach(subKey => {
                formData.append(`contactInfo.${subKey}`, reportData[key][subKey]);
            });
        } else {
            formData.append(key, reportData[key]);
        }
    });
    
    // Add evidence files
    const evidenceFiles = document.getElementById('evidence').files;
    Array.from(evidenceFiles).forEach(file => {
        formData.append('evidence', file);
    });
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/reports', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(`Laporan berhasil dikirim! ID Laporan: ${data.report.reportId}`, 'success');
            reportForm.reset();
            currentStep = 1;
            updateStepNavigation();
            document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');
            document.querySelectorAll('.form-step').forEach(step => {
                if (step.dataset.step !== '1') step.classList.remove('active');
            });
        } else {
            showMessage(data.message || 'Gagal mengirim laporan', 'error');
        }
    } catch (error) {
        console.error('Report submission error:', error);
        showMessage('Terjadi kesalahan saat mengirim laporan', 'error');
    }
}

async function handleTrack() {
    const trackId = document.getElementById('trackId').value.trim();
    
    if (!trackId) {
        showMessage('Masukkan ID laporan', 'error');
        return;
    }
    
    try {
        const response = await fetch(`/api/reports/${trackId}`);
        const data = await response.json();
        
        if (response.ok) {
            displayTrackResult(data);
        } else {
            showMessage(data.message || 'Laporan tidak ditemukan', 'error');
        }
    } catch (error) {
        console.error('Track error:', error);
        showMessage('Terjadi kesalahan saat melacak laporan', 'error');
    }
}

function displayTrackResult(report) {
    document.getElementById('trackTitle').textContent = report.title;
    document.getElementById('trackStatus').textContent = getStatusText(report.status);
    document.getElementById('trackStatus').className = `status-badge ${report.status}`;
    document.getElementById('trackReportId').textContent = report.reportId;
    document.getElementById('trackCategory').textContent = getCategoryText(report.category);
    document.getElementById('trackDate').textContent = new Date(report.createdAt).toLocaleDateString('id-ID');
    document.getElementById('trackOfficer').textContent = report.assignedOfficer 
        ? `${report.assignedOfficer.name} (${report.assignedOfficer.badgeNumber})`
        : 'Belum ditugaskan';
    
    // Display notes
    const notesContainer = document.getElementById('trackNotes');
    notesContainer.innerHTML = '';
    
    if (report.investigationNotes && report.investigationNotes.length > 0) {
        const notesTitle = document.createElement('h4');
        notesTitle.textContent = 'Catatan Investigasi';
        notesTitle.style.marginBottom = '1rem';
        notesContainer.appendChild(notesTitle);
        
        report.investigationNotes.forEach(note => {
            const noteItem = document.createElement('div');
            noteItem.className = 'note-item';
            
            const noteDate = document.createElement('div');
            noteDate.className = 'note-date';
            noteDate.textContent = new Date(note.addedAt).toLocaleString('id-ID');
            
            const noteContent = document.createElement('div');
            noteContent.className = 'note-content';
            noteContent.textContent = note.note;
            
            noteItem.appendChild(noteDate);
            noteItem.appendChild(noteContent);
            notesContainer.appendChild(noteItem);
        });
    }
    
    trackResult.style.display = 'block';
}

function getStatusText(status) {
    const statusMap = {
        'pending': 'Menunggu',
        'under_investigation': 'Sedang Diselidiki',
        'resolved': 'Selesai',
        'closed': 'Ditutup'
    };
    return statusMap[status] || status;
}

function getCategoryText(category) {
    const categoryMap = {
        'theft': 'Pencurian',
        'assault': 'Penganiayaan',
        'fraud': 'Penipuan',
        'vandalism': 'Vandalisme',
        'domestic_violence': 'KDRT',
        'traffic_violation': 'Pelanggaran Lalu Lintas',
        'drug_related': 'Narkoba',
        'cyber_crime': 'Kejahatan Cyber',
        'missing_person': 'Orang Hilang',
        'other': 'Lainnya'
    };
    return categoryMap[category] || category;
}

function showMessage(message, type) {
    // Remove existing messages
    document.querySelectorAll('.success-message, .error-message').forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = type === 'success' ? 'success-message' : 'error-message';
    messageDiv.textContent = message;
    
    // Insert at the top of the current section
    const currentSection = document.querySelector('.report-form-container, .track-form');
    if (currentSection) {
        currentSection.insertBefore(messageDiv, currentSection.firstChild);
    } else {
        document.body.insertBefore(messageDiv, document.body.firstChild);
    }
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Close modals when clicking outside
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        closeModals();
    }
});

// Initialize step navigation
updateStepNavigation();
