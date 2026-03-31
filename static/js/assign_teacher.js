let currentPage = 1;
let allAssignments = [];
let filteredAssignments = [];

function fillSelect(id, items, valKey, labelKey) {
    const sel = document.getElementById(id);
    const cur = sel.value;
    sel.innerHTML = `<option value="">-- Select --</option>`;
    items.forEach(item => {
        const o = document.createElement('option');
        o.value = item[valKey]; o.textContent = item[labelKey];
        sel.appendChild(o);
    });
    if (cur) sel.value = cur;
}

async function loadDropdowns() {
    try {
        const [tRes, cRes, sRes] = await Promise.all([
            fetch('/admin/get-teachers?all=1').then(r => r.json()),
            fetch('/admin/get-classes?all=1').then(r => r.json()),
            fetch('/admin/get-subjects?all=1').then(r => r.json())
        ]);
        // get-teachers?all=1 returns {data, total, limit} — extract .data
        const teachers = tRes.data || tRes;
        fillSelect('teacher_id', teachers, 'id', 'name');
        fillSelect('class_id', cRes, 'id', 'class_name');
        fillSelect('subject_id', sRes, 'id', 'subject_name');
    } catch (err) {
        console.error('loadDropdowns error:', err);
    }
}

async function loadTable(page = 1) {
    try {
        // fetch page 1 to get limit + total
        const firstRes = await fetch(`/admin/get-assignments?page=1`);
        if (!firstRes.ok) throw new Error(`Server error: ${firstRes.status}`);
        const firstResult = await firstRes.json();
        if (firstResult.status === 'error') throw new Error(firstResult.message);

        limit = firstResult.limit || 5;
        const total = firstResult.total || 0;
        const totalPages = Math.ceil(total / limit);

        // fetch all remaining pages in parallel
        const fetches = [];
        for (let p = 2; p <= totalPages; p++) {
            fetches.push(fetch(`/admin/get-assignments?page=${p}`).then(r => r.json()));
        }
        const rest = await Promise.all(fetches);

        allAssignments = [...firstResult.data];
        rest.forEach(r => { if (r.data) allAssignments.push(...r.data); });
        filteredAssignments = [...allAssignments];

        currentPage = page;
        renderTable();
    } catch (err) {
        document.getElementById('table-container').innerHTML =
            `<div class="alert alert-danger m-3"><i class="bi bi-exclamation-triangle me-2"></i>${err.message}</div>`;
    }
}

document.getElementById('searchInput').addEventListener('input', function () {
    const value = this.value.toLowerCase().trim();
    if (value === '') {
        filteredAssignments = [...allAssignments];
    } else {
        filteredAssignments = allAssignments.filter(a =>
            (a.teacher_name && a.teacher_name.toLowerCase().includes(value)) ||
            (a.class_name && a.class_name.toLowerCase().includes(value)) ||
            (a.subject_name && a.subject_name.toLowerCase().includes(value))
        );
    }
    currentPage = 1;
    renderTable();
});

function renderTable() {
    const c = document.getElementById('table-container');

    if (!filteredAssignments.length) {
        c.innerHTML = `<div class="p-4 text-center text-muted"><i class="bi bi-search me-2"></i>No matching assignments found</div>`;
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    const start = (currentPage - 1) * limit;
    const pageData = filteredAssignments.slice(start, start + limit);

    const headers = ['#', 'Teacher', 'Class', 'Subject', 'Actions'];
    let headerRow = '';
    headers.forEach(h => { headerRow += `<th>${h}</th>`; });

    let rows = '';
    pageData.forEach((a, i) => {
        rows += `
        <tr>
            <td>${start + i + 1}</td>
            <td><strong>${a.teacher_name || '—'}</strong></td>
            <td>${a.class_name || '—'}</td>
            <td>${a.subject_name || '—'}</td>
            <td>
                <button class="btn btn-sm btn-warning me-1"
                    onclick="editAssignment(${a.id},${a.teacher_id},${a.class_id},${a.subject_id})">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="remove(${a.id})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>`;
    });

    c.innerHTML = `
        <table class="table table-bordered bg-white">
            <thead class="table-dark"><tr>${headerRow}</tr></thead>
            <tbody>${rows}</tbody>
        </table>`;

    // createPagination is inside renderTable so it always redraws with correct currentPage
    createPagination(filteredAssignments.length, limit, currentPage, (p) => {
        currentPage = p;
        renderTable();
    });
}

function editAssignment(aid, tid, cid, sid) {
    document.getElementById('aid').value = aid;
    document.getElementById('teacher_id').value = tid;
    document.getElementById('class_id').value = cid;
    document.getElementById('subject_id').value = sid;
    document.getElementById('assignBtn').innerHTML = '<i class="bi bi-check me-1"></i>Update';
    document.getElementById('assignBtn').className = 'btn btn-success';
    document.getElementById('cancelEditBtn').style.display = '';
    document.getElementById('formHeading').innerHTML = '<i class="bi bi-pencil-square me-2"></i>Edit Assignment';
    document.getElementById('errMsg').style.display = 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
    document.getElementById('assignForm').reset();
    document.getElementById('aid').value = '';
    document.getElementById('assignBtn').innerHTML = '<i class="bi bi-link-45deg me-1"></i>Assign';
    document.getElementById('assignBtn').className = 'btn btn-primary';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('formHeading').innerHTML = '<i class="bi bi-plus-circle me-2"></i>Assign Teacher to Class & Subject';
    document.getElementById('errMsg').style.display = 'none';
}

document.getElementById('assignForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const err = document.getElementById('errMsg');
    try {
        const aid = document.getElementById('aid').value;
        const tid = document.getElementById('teacher_id').value;
        const cid = document.getElementById('class_id').value;
        const sid = document.getElementById('subject_id').value;
        if (!tid) { err.textContent = 'Please select a teacher.'; err.style.display = 'block'; return; }
        if (!cid) { err.textContent = 'Please select a class.'; err.style.display = 'block'; return; }
        if (!sid) { err.textContent = 'Please select a subject.'; err.style.display = 'block'; return; }
        err.style.display = 'none';

        const res = await fetch('/admin/teacher-assignments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: aid || null, teacher_id: tid, class_id: cid, subject_id: sid })
        });
        const d = await res.json();
        if (d.status === 'success') {
            cancelEdit();
            await loadDropdowns();
            loadTable(currentPage);
        } else {
            err.textContent = d.message || 'Something went wrong.';
            err.style.display = 'block';
        }
    } catch (e) {
        err.textContent = 'Error: ' + e.message;
        err.style.display = 'block';
    }
});

async function remove(aid) {
    try {
        if (!confirm('Remove this assignment?')) return;
        const res = await fetch(`/admin/assignment-action/${aid}`, { method: 'DELETE' });
        const d = await res.json();
        if (d.status === 'success') loadTable(currentPage);
        else alert(d.message || 'Delete failed.');
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

window.onload = async () => { await loadDropdowns(); await loadTable(); };