let currentPage = 1;
// const limit = 5;

async function loadTable(page = 1) {
    const res = await fetch(`/admin/get-subjects?page=${page}`);
    const result = await res.json();
    currentPage = page;
    totalRecords = result.total;
    limit = result.limit;
    const c = document.getElementById('table-container');

    if (!result.data.length) {
        c.innerHTML = '<p class="text-muted">No subjects added yet.</p>';
        document.getElementById('pagination').innerHTML = '';
        return;
    }
    const rows = result.data.map((s, i) => `
        <tr>
            <td>${(page - 1) * limit + i + 1}</td><td>${s.subject_name}</td>
            <td>
                <button class="btn btn-sm btn-warning me-1" onclick="editSubject(${s.id},'${s.subject_name}')"><i class="bi bi-pencil"></i></button>
            </td>
        </tr>`).join('');
    c.innerHTML = `<table class="table table-bordered bg-white">
        <thead class="table-dark"><tr><th>#</th><th>Subject Name</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody></table>`;
    createPagination(totalRecords, limit, currentPage, (p) => loadTable(p));
}


function editSubject(sid, name) {
    document.getElementById('subid').value = sid;
    document.getElementById('subject_name').value = name;
    document.getElementById('subBtn').textContent = 'Update';
    document.getElementById('subBtn').className = 'btn btn-success';
    document.getElementById('cancelEditBtn').style.display = '';
    document.getElementById('errMsg').style.display = 'none';
    document.getElementById('subject_name').focus();
}

function cancelEdit() {
    document.getElementById('subid').value = '';
    document.getElementById('subject_name').value = '';
    document.getElementById('subBtn').textContent = 'Add';
    document.getElementById('subBtn').className = 'btn btn-primary';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('errMsg').style.display = 'none';
}

document.getElementById('subjectForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const err = document.getElementById('errMsg');
    const name = document.getElementById('subject_name').value.trim();
    const sid = document.getElementById('subid').value;
    if (!name) { err.textContent = 'Please enter a subject name.'; err.style.display = 'block'; return; }
    err.style.display = 'none';
    const res = await fetch('/admin/manage-subjects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: sid || null, subject_name: name }) });
    const d = await res.json();
    if (d.status === 'success') { cancelEdit(); loadTable(currentPage); }
    else { err.textContent = d.message; err.style.display = 'block'; }
});

async function deleteSubject(sid) {
    if (!confirm('Delete this subject?')) return;
    const d = await (await fetch(`/admin/subject-action/${sid}`, { method: 'DELETE' })).json();
    if (d.status === 'success') loadTable(currentPage);
}

window.onload = () => loadTable();
