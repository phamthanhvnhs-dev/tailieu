// Quản lý trạng thái ứng dụng (State Management)
let documents = JSON.parse(localStorage.getItem('doc_manager_data')) || [];

// Khởi tạo biến DOM
const docList = document.getElementById('doc-list');
const docModal = document.getElementById('doc-modal');
const docForm = document.getElementById('doc-form');
const modalTitle = document.getElementById('modal-title');
const toastContainer = document.getElementById('toast-container');

// Điểm neo KPIs Thống kê
const totalDocsEl = document.getElementById('total-docs');
const criticalUpdatesEl = document.getElementById('critical-updates');

// Sự kiện đóng/mở Modal
document.getElementById('btn-open-modal').addEventListener('click', () => openModal());
document.getElementById('btn-close-modal').addEventListener('click', closeModal);
window.addEventListener('click', (e) => { if (e.target === docModal) closeModal(); });

// Khởi chạy ứng dụng
document.addEventListener('DOMContentLoaded', () => {
    renderDocuments();
});

// Hàm hiển thị danh sách tài liệu
function renderDocuments() {
    docList.innerHTML = '';
    
    if (documents.length === 0) {
        docList.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">description</span>
                <p>Chưa có tài liệu nào được lưu hành.</p>
            </div>`;
        updateDashboard();
        return;
    }

    // Sắp xếp: Mức độ ưu tiên cao hiển thị lên trước
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    documents.sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority]);

    documents.forEach(doc => {
        const card = document.createElement('div');
        card.className = 'doc-card';
        
        let priorityLabel = doc.priority === 'high' ? 'Khẩn cấp' : doc.priority === 'medium' ? 'Cập nhật' : 'Lưu hành';

        card.innerHTML = `
            <span class="doc-badge badge-${doc.priority}">${priorityLabel}</span>
            <span class="doc-code">${doc.code}</span>
            <h3 class="doc-name">${doc.name}</h3>
            <div class="doc-ver-info">
                <strong>Phiên bản:</strong> v${doc.version} | <strong>Cập nhật ngày:</strong> ${doc.date}
            </div>
            ${doc.desc ? `<div class="doc-desc">${doc.desc}</div>` : ''}
            <div class="doc-actions">
                <button class="action-btn edit" onclick="editDoc('${doc.id}')">
                    <span class="material-icons" style="font-size: 16px;">edit</span> Sửa
                </button>
                <button class="action-btn delete" onclick="deleteDoc('${doc.id}')">
                    <span class="material-icons" style="font-size: 16px;">delete</span> Xóa
                </button>
            </div>
        `;
        docList.appendChild(card);
    });

    updateDashboard();
}

// Cập nhật số liệu Header
function updateDashboard() {
    totalDocsEl.textContent = documents.length;
    const criticalCount = documents.filter(d => d.priority === 'high').length;
    criticalUpdatesEl.textContent = criticalCount;
}

// Mở modal dạng form điền thông tin
function openModal(docId = null) {
    docModal.classList.add('active');
    if (docId) {
        const doc = documents.find(d => d.id === docId);
        modalTitle.textContent = 'Cập Nhật Phiên Bản Mới';
        document.getElementById('doc-id').value = doc.id;
        document.getElementById('doc-name').value = doc.name;
        document.getElementById('doc-code').value = doc.code;
        document.getElementById('doc-version').value = doc.version;
        document.getElementById('doc-priority').value = doc.priority;
        document.getElementById('doc-desc').value = doc.desc;
    } else {
        modalTitle.textContent = 'Thêm Tài Liệu Mới';
        docForm.reset();
        document.getElementById('doc-id').value = '';
    }
}

function closeModal() {
    docModal.classList.remove('active');
}

// Xử lý nộp form (Thêm / Sửa / Theo dõi bản cập nhật)
docForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = document.getElementById('doc-id').value;
    const name = document.getElementById('doc-name').value;
    const code = document.getElementById('doc-code').value;
    const version = document.getElementById('doc-version').value;
    const priority = document.getElementById('doc-priority').value;
    const desc = document.getElementById('doc-desc').value;
    
    const currentDate = new Date().toLocaleDateString('vi-VN', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute:'2-digit'
    });

    if (id) {
        // Luồng Cập nhật phiên bản / Theo dõi bản sửa đổi
        const index = documents.findIndex(d => d.id === id);
        const oldVer = documents[index].version;
        
        documents[index] = { id, name, code, version, priority, desc, date: currentDate };
        
        // Phát thông báo dựa theo mức độ ưu tiên của phiên bản mới
        showNotification(`Tài liệu "${code}" đã được nâng cấp (v${oldVer} ➔ v${version})`, priority);
    } else {
        // Luồng tạo mới hoàn toàn
        const newDoc = {
            id: 'doc_' + Date.now(),
            name, code, version, priority, desc,
            date: currentDate
        };
        documents.push(newDoc);
        showNotification(`Đã ban hành tài liệu mới: ${code}`, priority);
    }

    localStorage.setItem('doc_manager_data', JSON.stringify(documents));
    renderDocuments();
    closeModal();
});

// Chức năng sửa/nâng cấp
window.editDoc = function(id) {
    openModal(id);
}

// Chức năng xóa
window.deleteDoc = function(id) {
    if(confirm('Bạn có chắc chắn muốn gỡ bỏ tài liệu này khỏi hệ thống?')) {
        documents = documents.filter(d => d.id !== id);
        localStorage.setItem('doc_manager_data', JSON.stringify(documents));
        renderDocuments();
        showNotification('Đã xóa tài liệu thành công', 'low');
    }
}

// Hệ thống đẩy Thông báo hệ thống (Push Toast Notification) theo độ ưu tiên
function showNotification(message, priority) {
    const toast = document.createElement('div');
    toast.className = `toast ${priority}`;
    
    let icon = 'notifications';
    if(priority === 'high') icon = 'warning';
    if(priority === 'medium') icon = 'info';

    toast.innerHTML = `
        <span class="material-icons">${icon}</span>
        <div>${message}</div>
    `;
    
    toastContainer.appendChild(toast);

    // Tự động xóa thông báo sau 4 giây
    setTimeout(() => {
        toast.remove();
    }, 4000);
}