
let currentPage = 1;
// const limit = 5;

async function loadTable(page = 1) {
    const res = await fetch(`/admin/get-classes?page=${page}`);
    const result = await res.json();

    currentPage = page;
    totalRecords = result.total;
    limit = result.limit;

    const c = document.getElementById('table-container');

    if (!result.data.length) {
        c.innerHTML = '<p class="text-muted">No classes added yet.</p>';
        document.getElementById('pagination').innerHTML = '';
        return;
    }
    const rows = result.data.map((cl, i) => `
        <tr>
            <td>${(page - 1) * limit + i + 1}</td><td>${cl.class_name}</td>
            <td>
                <button class="btn btn-sm btn-warning me-1" onclick="editClass(${cl.id},'${cl.class_name}')"><i class="bi bi-pencil"></i></button>
            </td>
        </tr>`).join('');
    c.innerHTML = `<table class="table table-bordered bg-white">
        <thead class="table-dark"><tr><th>#</th><th>Class Name</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody></table>`;
    createPagination(totalRecords, limit, currentPage, (p) => loadTable(p))
}


function editClass(cid, name) {
    document.getElementById('cid').value = cid;
    document.getElementById('class_name').value = name;
    document.getElementById('classBtn').textContent = 'Update';
    document.getElementById('classBtn').className = 'btn btn-success';
    document.getElementById('cancelEditBtn').style.display = '';
    document.getElementById('errMsg').style.display = 'none';
    document.getElementById('class_name').focus();
}

function cancelEdit() {
    document.getElementById('cid').value = '';
    document.getElementById('class_name').value = '';
    document.getElementById('classBtn').textContent = 'Add';
    document.getElementById('classBtn').className = 'btn btn-primary';
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('errMsg').style.display = 'none';
}

document.getElementById('classForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const err = document.getElementById('errMsg');
    const name = document.getElementById('class_name').value.trim();
    const cid = document.getElementById('cid').value;
    if (!name) { err.textContent = 'Please enter a class name.'; err.style.display = 'block'; return; }
    err.style.display = 'none';
    const res = await fetch('/admin/manage-classes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: cid || null, class_name: name }) });
    const d = await res.json();
    if (d.status === 'success') { cancelEdit(); loadTable(currentPage); }
    else { err.textContent = d.message; err.style.display = 'block'; }
});


window.onload = () => loadTable();

