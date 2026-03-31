let currentPage = 1;
// let limit = 5;
let allTeachers = [];
let filteredTeachers = [];

async function loadTable(page = 1) {
    try {
        const res = await fetch(`/admin/get-teachers?all=1`);
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const result = await res.json();
        if (result.status === 'error') throw new Error(result.message);

        limit = result.limit || 5;
        allTeachers = result.data || [];
        filteredTeachers = [...allTeachers];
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
        filteredTeachers = [...allTeachers];
    } else {
        filteredTeachers = allTeachers.filter(t =>
            (t.name && t.name.toLowerCase().includes(value)) ||
            (t.email && t.email.toLowerCase().includes(value))
        );
    }
    currentPage = 1;
    renderTable();
});

function renderTable() {
    const c = document.getElementById('table-container');

    if (!filteredTeachers.length) {
        c.innerHTML = `<div class="p-4 text-center text-muted"><i class="bi bi-search me-2"></i>No matching teachers found</div>`;
        document.getElementById('pagination').innerHTML = '';
        return;
    }

    const start = (currentPage - 1) * limit;
    const pageData = filteredTeachers.slice(start, start + limit);

    let rows = '';
    pageData.forEach((t) => {
        rows += `
        <tr>
            <td><strong>${t.name}</strong></td>
            <td>${t.email}</td>
            <td>${t.phone || '—'}</td>
            <td>${t.qualification || '—'}</td>
            <td>
                <button class="btn btn-sm btn-info text-white me-1" onclick="action(${t.id},'V')"><i class="bi bi-eye"></i></button>
                <button class="btn btn-sm btn-warning me-1" onclick="action(${t.id},'E')"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-sm btn-danger" onclick="action(${t.id},'D')"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`;
    });

    c.innerHTML = `
        <table class="table table-bordered table-hover bg-white">
            <thead class="table-dark">
                <tr><th>Name</th><th>Email</th><th>Phone</th><th>Qualification</th><th>Actions</th></tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>`;

    // createPagination is inside renderTable so it always redraws with correct currentPage
    createPagination(filteredTeachers.length, limit, currentPage, (p) => {
        currentPage = p;
        renderTable();
    });
}

function openForm() {
    document.getElementById('teacherForm').reset();
    document.getElementById('tid').value = '';
    document.getElementById('photoPreview').style.display = 'none';
    document.getElementById('formTitle').textContent = 'Add Teacher';
    document.getElementById('pwdField').style.display = 'none';
    document.getElementById('modalErr').style.display = 'none';
    new bootstrap.Modal(document.getElementById('formModal')).show();
}

async function action(tid, flg) {
    try {
        if (flg === 'D') {
            if (!confirm('Delete this teacher?')) return;
            const res = await fetch(`/admin/teacher-action/${tid}`, { method: 'DELETE' });
            const d = await res.json();
            if (d.status === 'success') loadTable(currentPage);
            else alert(d.message || 'Delete failed.');
            return;
        }
        const res = await fetch(`/admin/teacher-action/${tid}`);
        const t = await res.json();
        if (flg === 'E') {
            document.getElementById('teacherForm').reset();
            document.getElementById('tid').value = t.id;
            document.getElementById('fname').value = t.name;
            document.getElementById('mail').value = t.email;
            document.getElementById('phone').value = t.phone || '';
            document.getElementById('qualification').value = t.qualification || '';
            document.getElementById('experience').value = t.experience || '';
            document.getElementById('address').value = t.address || '';
            document.getElementById('formTitle').textContent = 'Edit Teacher';
            document.getElementById('pwdField').style.display = '';
            document.getElementById('modalErr').style.display = 'none';
            const prev = document.getElementById('photoPreview');
            if (t.photo) { prev.src = `/static/uploads/${t.photo}`; prev.style.display = 'block'; }
            else prev.style.display = 'none';
            new bootstrap.Modal(document.getElementById('formModal')).show();
        } else {
            document.getElementById('v_photo').src = t.photo ? `/static/uploads/${t.photo}` : '';
            document.getElementById('viewTable').innerHTML = [
                ['Name', t.name], ['Email', t.email], ['Phone', t.phone || '—'],
                ['Qualification', t.qualification || '—'],
                ['Experience', t.experience != null ? t.experience + ' yrs' : '—'],
                ['Address', t.address || '—']
            ].map(([k, v]) => `<tr><th class="bg-light">${k}</th><td>${v}</td></tr>`).join('');
            new bootstrap.Modal(document.getElementById('viewModal')).show();
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

function validate() {
    const show = msg => {
        document.getElementById('modalErr').textContent = msg;
        document.getElementById('modalErr').style.display = 'block';
        return false;
    };
    if (!document.getElementById('fname').value.trim()) return show('Please enter full name.');
    const mail = document.getElementById('mail').value.trim();
    if (!mail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return show('Please enter a valid email.');
    const phone = document.getElementById('phone').value.trim();
    if (!phone) return show('Please enter phone number.');
    if (!/^\d{10}$/.test(phone)) return show('Phone must be exactly 10 digits.');
    if (!document.getElementById('qualification').value.trim()) return show('Please enter qualification.');
    const exp = document.getElementById('experience').value.trim();
    if (!exp) return show('Please enter experience.');
    if (isNaN(exp) || Number(exp) < 0) return show('Experience must be a valid number.');
    document.getElementById('modalErr').style.display = 'none';
    return true;
}

document.getElementById('teacherForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!validate()) return;
    try {
        const res = await fetch('/admin/manage-teachers', { method: 'POST', body: new FormData(e.target) });
        const d = await res.json();
        if (d.status === 'success') {
            bootstrap.Modal.getInstance(document.getElementById('formModal')).hide();
            if (d.password) {
                const msg = d.email_sent
                    ? `\n Email sent to ${document.getElementById('mail').value}`
                    : `\n Email failed. Share password manually.`;
                alert(` Teacher added!\n\nPassword: ${d.password}${msg}`);
            }
            loadTable(1);
        } else {
            document.getElementById('modalErr').textContent = d.message || 'Something went wrong.';
            document.getElementById('modalErr').style.display = 'block';
        }
    } catch (err) {
        document.getElementById('modalErr').textContent = 'Error: ' + err.message;
        document.getElementById('modalErr').style.display = 'block';
    }
});

document.getElementById('photo').addEventListener('change', function () {
    const prev = document.getElementById('photoPreview');
    if (this.files[0]) { prev.src = URL.createObjectURL(this.files[0]); prev.style.display = 'block'; }
});

window.onload = () => loadTable();