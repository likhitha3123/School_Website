let currentPage = 1;
// let limit = 5;
let allStudents = [];
let filteredStudents = [];

async function loadClasses() {
    try {
        const res = await fetch('/admin/get-classes?all=1');
        const data = await res.json();
        const sel = document.getElementById('class_id');
        const cur = sel.value;
        sel.innerHTML = '<option value="">-- Select Class --</option>';
        data.forEach(c => {
            const o = document.createElement('option');
            o.value = c.id; o.textContent = c.class_name;
            sel.appendChild(o);
        });
        if (cur) sel.value = cur;
    } catch (err) {
        console.error('loadClasses error:', err);
    }
}

async function loadTable(page = 1) {
    try {
        // fetch page 1 first to get limit + total
        const firstRes = await fetch(`/admin/get-students?page=1`);
        if (!firstRes.ok) throw new Error(`Server error: ${firstRes.status}`);
        const firstResult = await firstRes.json();
        if (firstResult.status === 'error') throw new Error(firstResult.message);

        limit = firstResult.limit || 5;
        const total = firstResult.total || 0;
        const totalPages = Math.ceil(total / limit);

        // fetch all remaining pages in parallel
        const fetches = [];
        for (let p = 2; p <= totalPages; p++) {
            fetches.push(fetch(`/admin/get-students?page=${p}`).then(r => r.json()));
        }
        const rest = await Promise.all(fetches);

        allStudents = [...firstResult.data];
        rest.forEach(r => { if (r.data) allStudents.push(...r.data); });
        filteredStudents = [...allStudents];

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
        filteredStudents = [...allStudents];
    } else {
        filteredStudents = allStudents.filter(s =>
            (s.name && s.name.toLowerCase().includes(value)) ||
            (s.email && s.email.toLowerCase().includes(value)) ||
            (s.class_name && s.class_name.toLowerCase().includes(value)) ||
            (s.gender && s.gender.toLowerCase().includes(value))
        );
    }
    currentPage = 1;
    renderTable();
});

function renderTable() {
    const c = document.getElementById('table-container');

    if (!filteredStudents.length) {
        c.innerHTML = `<div class="p-4 text-center text-muted"><i class="bi bi-search me-2"></i>No matching students found</div>`;
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    const start = (currentPage - 1) * limit;
    const pageData = filteredStudents.slice(start, start + limit);

    const headers = ['#', 'Name', 'Email', 'Class', 'Gender', 'Actions'];
    let headerRow = '';
    headers.forEach(h => { headerRow += `<th>${h}</th>`; });

    let rows = '';
    pageData.forEach((s, i) => {
        rows += `
        <tr>
            <td>${start + i + 1}</td>
            <td><strong>${s.name}</strong></td>
            <td>${s.email || '—'}</td>
            <td>${s.class_name || '—'}</td>
            <td>${s.gender || '—'}</td>
            <td>
                <button class="btn btn-sm btn-info text-white me-1" onclick="action(${s.id},'V')"><i class="bi bi-eye"></i></button>
                <button class="btn btn-sm btn-warning me-1" onclick="action(${s.id},'E')"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-danger" onclick="action(${s.id},'D')"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`;
    });

    c.innerHTML = `
        <table class="table table-bordered table-hover bg-white">
            <thead class="table-dark"><tr>${headerRow}</tr></thead>
            <tbody>${rows}</tbody>
        </table>`;

    // createPagination is inside renderTable so it always redraws with correct currentPage
    createPagination(filteredStudents.length, limit, currentPage, (p) => {
        currentPage = p;
        renderTable();
    });
}

function openForm() {
    document.getElementById('studentForm').reset();
    document.getElementById('sid').value = '';
    document.getElementById('formTitle').textContent = 'Add Student';
    document.getElementById('pwdField').style.display = 'none';
    document.getElementById('modalErr').style.display = 'none';
    new bootstrap.Modal(document.getElementById('formModal')).show();
}

function openAddClass() {
    document.getElementById('new_class_name').value = '';
    document.getElementById('classAddErr').style.display = 'none';
    new bootstrap.Modal(document.getElementById('addClassModal')).show();
}

async function saveNewClass() {
    try {
        const err = document.getElementById('classAddErr');
        const name = document.getElementById('new_class_name').value.trim();
        if (!name) { err.textContent = 'Enter class name.'; err.style.display = 'block'; return; }
        const res = await fetch('/admin/manage-classes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ class_name: name })
        });
        const d = await res.json();
        if (d.status === 'success') {
            bootstrap.Modal.getInstance(document.getElementById('addClassModal')).hide();
            await loadClasses();
            const sel = document.getElementById('class_id');
            sel.value = sel.options[sel.options.length - 1].value;
        } else { err.textContent = d.message || 'Error.'; err.style.display = 'block'; }
    } catch (err) {
        document.getElementById('classAddErr').textContent = 'Error: ' + err.message;
        document.getElementById('classAddErr').style.display = 'block';
    }
}

async function action(sid, flg) {
    try {
        if (flg === 'D') {
            if (!confirm('Delete this student?')) return;
            const res = await fetch(`/admin/student-action/${sid}`, { method: 'DELETE' });
            const d = await res.json();
            if (d.status === 'success') loadTable(currentPage);
            else alert(d.message || 'Delete failed.');
            return;
        }
        const res = await fetch(`/admin/student-action/${sid}`);
        const s = await res.json();
        if (flg === 'E') {
            document.getElementById('studentForm').reset();
            document.getElementById('sid').value = s.id;
            document.getElementById('fname').value = s.name;
            document.getElementById('mail').value = s.email || '';
            document.getElementById('class_id').value = s.class_id || '';
            document.getElementById('age').value = s.age || '';
            document.getElementById('gender').value = s.gender || '';
            document.getElementById('parent_name').value = s.parent_name || '';
            document.getElementById('parent_phone').value = s.parent_phone || '';
            document.getElementById('address').value = s.address || '';
            document.getElementById('formTitle').textContent = 'Edit Student';
            document.getElementById('pwdField').style.display = '';
            document.getElementById('modalErr').style.display = 'none';
            new bootstrap.Modal(document.getElementById('formModal')).show();
        } else {
            document.getElementById('viewTable').innerHTML = [
                ['Name', s.name], ['Email', s.email || '—'], ['Class', s.class_name || '—'],
                ['Age', s.age || '—'], ['Gender', s.gender || '—'], ['Parent', s.parent_name || '—'],
                ['Parent Phone', s.parent_phone || '—'], ['Address', s.address || '—']
            ].map(([k, v]) => `<tr><th class="bg-light">${k}</th><td>${v}</td></tr>`).join('');
            new bootstrap.Modal(document.getElementById('viewModal')).show();
        }
    } catch (err) { alert('Error: ' + err.message); }
}

function validate() {
    const show = msg => {
        document.getElementById('modalErr').textContent = msg;
        document.getElementById('modalErr').style.display = 'block';
        return false;
    };
    if (!document.getElementById('fname').value.trim()) return show('Please enter name.');
    const mail = document.getElementById('mail').value.trim();
    if (!mail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return show('Please enter a valid email.');
    if (!document.getElementById('class_id').value) return show('Please select a class.');
    document.getElementById('modalErr').style.display = 'none';
    return true;
}

document.getElementById('studentForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!validate()) return;
    try {
        const sid = document.getElementById('sid').value;
        const body = {
            id: sid,
            fname: document.getElementById('fname').value.trim(),
            mail: document.getElementById('mail').value.trim(),
            password: document.getElementById('password') ? document.getElementById('password').value.trim() : '',
            class_id: document.getElementById('class_id').value,
            age: document.getElementById('age').value.trim(),
            gender: document.getElementById('gender').value,
            parent_name: document.getElementById('parent_name').value.trim(),
            parent_phone: document.getElementById('parent_phone').value.trim(),
            address: document.getElementById('address').value.trim()
        };
        const res = await fetch('/admin/manage-students', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const d = await res.json();
        if (d.status === 'success') {
            bootstrap.Modal.getInstance(document.getElementById('formModal')).hide();
            if (d.password) {
                const msg = d.email_sent
                    ? `\n Email sent to ${document.getElementById('mail').value}`
                    : `\n Email failed. Share password manually.`;
                alert(` Student added!\n\nPassword: ${d.password}${msg}`);
            }
            loadTable(currentPage);
        } else {
            document.getElementById('modalErr').textContent = d.message || 'Something went wrong.';
            document.getElementById('modalErr').style.display = 'block';
        }
    } catch (err) {
        document.getElementById('modalErr').textContent = 'Error: ' + err.message;
        document.getElementById('modalErr').style.display = 'block';
    }
});

window.onload = async () => { await loadClasses(); await loadTable(); };