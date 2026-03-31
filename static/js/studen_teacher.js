// ================= GLOBAL VARIABLES =================
let allRows = [];
let filteredRows = [];
let currentPage = 1;
let currentRow = null;

// ================= LOAD DATA =================
async function loadData(page = 1) {
    try {

        const res = await fetch(`/teacher/get-students-data`);
        if (!res.ok) throw new Error(`Server error: ${res.status}`);

        const data = await res.json();
        if (data.status === 'error') throw new Error(data.message);

        if (data.limit) limit = data.limit;

        allRows = data.rows;
        filteredRows = [...allRows];

        fillFilters(data);
        applyFilters();

    } catch (err) {
        document.getElementById('table-container').innerHTML =
            `<div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle me-2"></i>${err.message}
            </div>`;
    }
}

// ================= FILL DROPDOWNS =================
function fillFilters(data) {
    const cf = document.getElementById('classFilter');
    const sf = document.getElementById('subjectFilter');

    const cv = cf.value;
    const sv = sf.value;

    cf.innerHTML = '<option value="all">All</option>';
    data.classes.forEach(c => {
        cf.innerHTML += `<option value="${c.id}">${c.class_name}</option>`;
    });

    sf.innerHTML = '<option value="all">All</option>';
    data.subjects.forEach(s => {
        sf.innerHTML += `<option value="${s.id}">${s.subject_name}</option>`;
    });

    cf.value = cv || 'all';
    sf.value = sv || 'all';
}

// ================= SEARCH + FILTER =================
function applyFilters() {
    const search = document.getElementById('searchInput').value.toLowerCase().trim();
    const classVal = document.getElementById('classFilter').value;
    const subjectVal = document.getElementById('subjectFilter').value;

    filteredRows = allRows.filter(r => {
        if (classVal !== 'all' && String(r.class_id) !== classVal) return false;
        if (subjectVal !== 'all' && String(r.subject_id) !== subjectVal) return false;
        if (search) {
            return (
                (r.student_name && r.student_name.toLowerCase().includes(search)) ||
                (r.class_name && r.class_name.toLowerCase().includes(search)) ||
                (r.subject_name && r.subject_name.toLowerCase().includes(search))
            );
        }
        return true;
    });
    currentPage = 1;
    renderTable();
}

// ================= RENDER TABLE =================
function renderTable() {
    const c = document.getElementById('table-container');

    if (!filteredRows.length) {
        c.innerHTML = `
            <div class="p-4 text-center text-muted">
                <i class="bi bi-inbox me-2"></i>No matching students found
            </div>`;
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    const start = (currentPage - 1) * limit;
    const pageData = filteredRows.slice(start, start + limit);

    const headers = ["Name", "Class", "Subject", "Marks", "Actions"];
    let headerRow = "";
    headers.forEach(h => headerRow += `<th>${h}</th>`);

    let rows = "";
    pageData.forEach((r) => {

        let marksCell = "";
        let actionCell = "";

        if (r.marks_val !== null) {
            marksCell = `
                <span class="fw-bold me-2"
                    style="color:${r.marks_val >= 75 ? '#1cc88a' : r.marks_val >= 50 ? '#f6c23e' : '#e74a3b'};">
                    ${r.marks_val}
                </span>`;
            actionCell = `
                <button class="btn btn-sm btn-warning"
                    onclick="openMarksModal(${allRows.indexOf(r)})">
                    <i class="bi bi-pencil"></i></button>`;
        } else {
            marksCell = `
                <button class="btn btn-sm btn-outline-primary"
                    onclick="openMarksModal(${allRows.indexOf(r)})">
                    <i class="bi bi-plus me-1"></i>Add
                </button>`;
            actionCell = `—`;
        }

        rows += `
        <tr>
            <td><strong>${r.student_name}</strong></td>
            <td>${r.class_name}</td>
            <td>${r.subject_name}</td>
            <td>${marksCell}</td>
            <td>${actionCell}</td>
        </tr>`;
    });

    c.innerHTML = `
        <table class="table table-bordered table-hover bg-white">
            <thead class="table-dark"><tr>${headerRow}</tr></thead>
            <tbody>${rows}</tbody>
        </table>`;

    // createPagination is inside renderTable — redraws every time with correct currentPage
    createPagination(filteredRows.length, limit, currentPage, (p) => {
        currentPage = p;
        renderTable();
    });
}

// ================= OPEN MODAL =================
function openMarksModal(index) {
    const row = allRows[index];
    currentRow = row;
    document.getElementById('m_marks').value =
        row.marks_val !== null ? row.marks_val : '';

    document.getElementById('marksModalTitle').textContent =
        (row.marks_id ? 'Edit' : 'Add') + ' Marks — ' + row.student_name;

    document.getElementById('marksErr').style.display = 'none';

    new bootstrap.Modal(document.getElementById('marksModal')).show();
}

// ================= SUBMIT MARKS =================
document.getElementById('submitMarksBtn').addEventListener('click', async function () {

    const err = document.getElementById('marksErr');
    const marksVal = document.getElementById('m_marks').value.trim();
    if (marksVal === '') {
        err.textContent = 'Please enter marks.';
        err.style.display = 'block';
        return;
    }
    if (isNaN(marksVal) || Number(marksVal) < 0 || Number(marksVal) > 100) {
        err.textContent = 'Marks must be between 0 and 100.';
        err.style.display = 'block';
        return;
    }
    err.style.display = 'none';
    try {
        const body = {
            student_id: currentRow.student_id,
            assignment_id: currentRow.assignment_id,
            marks_id: currentRow.marks_id || null,
            marks: Number(marksVal)
        };

        const res = await fetch('/teacher/managing-students', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const d = await res.json();
        if (d.status === 'success') {
            bootstrap.Modal.getInstance(
                document.getElementById('marksModal')
            ).hide();
            loadData(currentPage);
        } else {
            err.textContent = d.message || 'Something went wrong.';
            err.style.display = 'block';
        }

    } catch (e) {
        err.textContent = 'Error: ' + e.message;
        err.style.display = 'block';
    }
});

// ================= EVENTS =================
document.getElementById('searchInput').addEventListener('input', applyFilters);
document.getElementById('classFilter').addEventListener('change', applyFilters);
document.getElementById('subjectFilter').addEventListener('change', applyFilters);

// ================= INIT =================
window.onload = () => loadData();