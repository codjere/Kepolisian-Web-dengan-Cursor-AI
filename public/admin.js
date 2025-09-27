// Admin Dashboard JavaScript
let currentUser = null;
let currentPage = 1;
let totalPages = 1;
let currentFilters = {};

// DOM elements
const navLinks = document.querySelectorAll('.nav-link');
const adminSections = document.querySelectorAll('.admin-section');
const adminLogout = document.getElementById('adminLogout');
const adminName = document.getElementById('adminName');

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
    setupEventListeners();
    loadDashboardData();
});

function setupEventListeners() {
    // Navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            showSection(targetId);
        });
    });
    
    // Logout
    adminLogout.addEventListener('click', logout);
    
    // Filters
    document.getElementById('applyFilters').addEventListener('click', applyFilters);
    
    // Modals
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModals);
    });
    
    // Form submissions
    document.getElementById('assignOfficerForm').addEventListener('submit', handleAssignOfficer);
    document.getElementById('updateStatusForm').addEventListener('submit', handleUpdateStatus);
    
    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModals();
        }
    });
}

async function checkAdminAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }
    
    try {
        const response = await fetch('/api/auth/me', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const user = await response.json();
            if (user.role !== 'police' && user.role !== 'admin') {
                window.location.href = '/';
                return;
            }
            currentUser = user;
            adminName.textContent = user.name;
        } else {
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Auth check error:', error);
        window.location.href = '/';
    }
}

function showSection(sectionId) {
    // Update navigation
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
        }
    });
    
    // Show section
    adminSections.forEach(section => {
        section.classList.remove('active');
        if (section.id === sectionId) {
            section.classList.add('active');
        }
    });
    
    // Load section data
    switch(sectionId) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'reports':
            loadReports();
            break;
        case 'officers':
            loadOfficers();
            break;
        case 'analytics':
            loadAnalytics();
            break;
    }
}

async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/dashboard', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            updateDashboardStats(data.overview);
            updateCharts(data.charts);
            updateRecentReports(data.recentReports);
        }
    } catch (error) {
        console.error('Dashboard data error:', error);
    }
}

function updateDashboardStats(stats) {
    document.getElementById('totalReports').textContent = stats.totalReports || 0;
    document.getElementById('pendingReports').textContent = stats.pendingReports || 0;
    document.getElementById('investigationReports').textContent = stats.monthlyReports || 0;
    document.getElementById('resolvedReports').textContent = stats.resolvedReports || 0;
}

function updateCharts(charts) {
    // Category Chart
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
            labels: charts.byCategory.map(item => getCategoryText(item._id)),
            datasets: [{
                data: charts.byCategory.map(item => item.count),
                backgroundColor: [
                    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
                    '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
    
    // Priority Chart
    const priorityCtx = document.getElementById('priorityChart').getContext('2d');
    new Chart(priorityCtx, {
        type: 'bar',
        data: {
            labels: charts.byPriority.map(item => getPriorityText(item._id)),
            datasets: [{
                label: 'Jumlah Laporan',
                data: charts.byPriority.map(item => item.count),
                backgroundColor: [
                    '#ef4444', '#f59e0b', '#3b82f6', '#10b981'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function updateRecentReports(reports) {
    const tableBody = document.getElementById('recentReportsTable');
    tableBody.innerHTML = '';
    
    reports.forEach(report => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${report.reportId}</td>
            <td>${report.title}</td>
            <td>${getCategoryText(report.category)}</td>
            <td><span class="priority-badge ${report.priority}">${getPriorityText(report.priority)}</span></td>
            <td><span class="status-badge ${report.status}">${getStatusText(report.status)}</span></td>
            <td>${new Date(report.createdAt).toLocaleDateString('id-ID')}</td>
            <td>${report.assignedOfficer ? report.assignedOfficer.name : 'Belum ditugaskan'}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewReportDetail('${report._id}')">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

async function loadReports() {
    try {
        const token = localStorage.getItem('token');
        const queryParams = new URLSearchParams({
            page: currentPage,
            ...currentFilters
        });
        
        const response = await fetch(`/api/admin/reports?${queryParams}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            updateReportsTable(data.reports);
            updatePagination(data.pagination);
        }
    } catch (error) {
        console.error('Load reports error:', error);
    }
}

function updateReportsTable(reports) {
    const tableBody = document.getElementById('reportsTableBody');
    tableBody.innerHTML = '';
    
    reports.forEach(report => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${report.reportId}</td>
            <td>${report.title}</td>
            <td>${getCategoryText(report.category)}</td>
            <td><span class="priority-badge ${report.priority}">${getPriorityText(report.priority)}</span></td>
            <td><span class="status-badge ${report.status}">${getStatusText(report.status)}</span></td>
            <td>${new Date(report.createdAt).toLocaleDateString('id-ID')}</td>
            <td>${report.assignedOfficer ? report.assignedOfficer.name : 'Belum ditugaskan'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-primary" onclick="viewReportDetail('${report._id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline" onclick="assignOfficer('${report._id}')">
                        <i class="fas fa-user-plus"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function updatePagination(pagination) {
    const paginationContainer = document.getElementById('pagination');
    paginationContainer.innerHTML = '';
    
    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.textContent = 'Sebelumnya';
    prevBtn.disabled = pagination.currentPage === 1;
    prevBtn.addEventListener('click', () => {
        if (pagination.currentPage > 1) {
            currentPage = pagination.currentPage - 1;
            loadReports();
        }
    });
    paginationContainer.appendChild(prevBtn);
    
    // Page numbers
    for (let i = 1; i <= pagination.totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = i === pagination.currentPage ? 'active' : '';
        pageBtn.addEventListener('click', () => {
            currentPage = i;
            loadReports();
        });
        paginationContainer.appendChild(pageBtn);
    }
    
    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Selanjutnya';
    nextBtn.disabled = pagination.currentPage === pagination.totalPages;
    nextBtn.addEventListener('click', () => {
        if (pagination.currentPage < pagination.totalPages) {
            currentPage = pagination.currentPage + 1;
            loadReports();
        }
    });
    paginationContainer.appendChild(nextBtn);
}

function applyFilters() {
    currentFilters = {
        status: document.getElementById('statusFilter').value,
        category: document.getElementById('categoryFilter').value,
        priority: document.getElementById('priorityFilter').value,
        search: document.getElementById('searchInput').value
    };
    
    // Remove empty filters
    Object.keys(currentFilters).forEach(key => {
        if (!currentFilters[key]) {
            delete currentFilters[key];
        }
    });
    
    currentPage = 1;
    loadReports();
}

async function loadOfficers() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/officers', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const officers = await response.json();
            updateOfficersGrid(officers);
        }
    } catch (error) {
        console.error('Load officers error:', error);
    }
}

function updateOfficersGrid(officers) {
    const grid = document.getElementById('officersGrid');
    grid.innerHTML = '';
    
    officers.forEach(officer => {
        const card = document.createElement('div');
        card.className = 'officer-card';
        card.innerHTML = `
            <div class="officer-avatar">
                ${officer.name.charAt(0).toUpperCase()}
            </div>
            <div class="officer-name">${officer.name}</div>
            <div class="officer-badge">Badge: ${officer.badgeNumber}</div>
            <div class="officer-department">${officer.department}</div>
            <div class="officer-stats">
                <div class="officer-stat">
                    <div class="officer-stat-number">0</div>
                    <div class="officer-stat-label">Laporan Aktif</div>
                </div>
                <div class="officer-stat">
                    <div class="officer-stat-number">0</div>
                    <div class="officer-stat-label">Selesai</div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

async function loadAnalytics() {
    // Load analytics data and charts
    console.log('Loading analytics...');
}

async function viewReportDetail(reportId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/reports/${reportId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const report = await response.json();
            displayReportDetail(report);
            document.getElementById('reportDetailModal').style.display = 'block';
        }
    } catch (error) {
        console.error('View report detail error:', error);
    }
}

function displayReportDetail(report) {
    const content = document.getElementById('reportDetailContent');
    content.innerHTML = `
        <div class="report-detail">
            <div class="report-detail-section">
                <h3>Informasi Laporan</h3>
                <div class="detail-item">
                    <span class="detail-label">ID Laporan:</span>
                    <span class="detail-value">${report.reportId}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Judul:</span>
                    <span class="detail-value">${report.title}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Kategori:</span>
                    <span class="detail-value">${getCategoryText(report.category)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Prioritas:</span>
                    <span class="detail-value">${getPriorityText(report.priority)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value">${getStatusText(report.status)}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Tanggal Laporan:</span>
                    <span class="detail-value">${new Date(report.createdAt).toLocaleString('id-ID')}</span>
                </div>
            </div>
            
            <div class="report-detail-section">
                <h3>Detail Kejadian</h3>
                <div class="detail-item">
                    <span class="detail-label">Deskripsi:</span>
                    <span class="detail-value">${report.description}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Tanggal Kejadian:</span>
                    <span class="detail-value">${new Date(report.incidentDate).toLocaleString('id-ID')}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Lokasi:</span>
                    <span class="detail-value">${report.location.address}, ${report.location.city}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Petugas Penanggung Jawab:</span>
                    <span class="detail-value">${report.assignedOfficer ? report.assignedOfficer.name : 'Belum ditugaskan'}</span>
                </div>
            </div>
        </div>
        
        ${report.evidence && report.evidence.length > 0 ? `
            <div class="report-detail-section">
                <h3>Bukti</h3>
                <div class="evidence-gallery">
                    ${report.evidence.map(file => `
                        <div class="evidence-item">
                            <i class="fas fa-file"></i>
                            <p>${file.originalName}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}
        
        ${report.investigationNotes && report.investigationNotes.length > 0 ? `
            <div class="investigation-notes">
                <h3>Catatan Investigasi</h3>
                ${report.investigationNotes.map(note => `
                    <div class="note-item">
                        <div class="note-date">${new Date(note.addedAt).toLocaleString('id-ID')}</div>
                        <div class="note-content">${note.note}</div>
                    </div>
                `).join('')}
            </div>
        ` : ''}
    `;
}

function assignOfficer(reportId) {
    // Load officers for assignment
    loadOfficersForAssignment();
    document.getElementById('assignOfficerModal').style.display = 'block';
    document.getElementById('assignOfficerForm').dataset.reportId = reportId;
}

async function loadOfficersForAssignment() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/officers', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const officers = await response.json();
            const select = document.getElementById('officerSelect');
            select.innerHTML = '<option value="">Pilih Petugas</option>';
            
            officers.forEach(officer => {
                const option = document.createElement('option');
                option.value = officer._id;
                option.textContent = `${officer.name} (${officer.badgeNumber}) - ${officer.department}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Load officers for assignment error:', error);
    }
}

async function handleAssignOfficer(e) {
    e.preventDefault();
    
    const reportId = e.target.dataset.reportId;
    const officerId = document.getElementById('officerSelect').value;
    const note = document.getElementById('assignmentNote').value;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/reports/${reportId}/assign`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ officerId, note })
        });
        
        if (response.ok) {
            closeModals();
            showMessage('Petugas berhasil ditugaskan', 'success');
            loadReports();
        } else {
            const data = await response.json();
            showMessage(data.message || 'Gagal menugaskan petugas', 'error');
        }
    } catch (error) {
        console.error('Assign officer error:', error);
        showMessage('Terjadi kesalahan saat menugaskan petugas', 'error');
    }
}

async function handleUpdateStatus(e) {
    e.preventDefault();
    
    const reportId = e.target.dataset.reportId;
    const status = document.getElementById('newStatus').value;
    const note = document.getElementById('statusNote').value;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/reports/${reportId}/status`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status, note })
        });
        
        if (response.ok) {
            closeModals();
            showMessage('Status berhasil diperbarui', 'success');
            loadReports();
        } else {
            const data = await response.json();
            showMessage(data.message || 'Gagal memperbarui status', 'error');
        }
    } catch (error) {
        console.error('Update status error:', error);
        showMessage('Terjadi kesalahan saat memperbarui status', 'error');
    }
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
}

function logout() {
    localStorage.removeItem('token');
    window.location.href = '/';
}

function showMessage(message, type) {
    // Remove existing messages
    document.querySelectorAll('.success-message, .error-message').forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = type === 'success' ? 'success-message' : 'error-message';
    messageDiv.textContent = message;
    
    document.body.insertBefore(messageDiv, document.body.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Helper functions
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

function getPriorityText(priority) {
    const priorityMap = {
        'urgent': 'Mendesak',
        'high': 'Tinggi',
        'medium': 'Sedang',
        'low': 'Rendah'
    };
    return priorityMap[priority] || priority;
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
