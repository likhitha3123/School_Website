async function loadDashboard() {
    try {
        const res1 = await fetch('/student/get-details');
        const student = await res1.json();

        document.getElementById('studentName').textContent ='Welcome '+ student.name;
        document.getElementById('className').textContent = student.class_name || '—';
        document.getElementById('parentName').textContent = student.parent_name || '—';

        const res2 = await fetch('/student/get-marks');
        const marks = await res2.json();

        const container = document.getElementById('marksContainer');

        if (!marks.length) {
            container.innerHTML = "<p class='text-muted'>No marks available</p>";
            return;
        }

        let rows = marks.map(m => `
            <tr>
                <td>${m.subject_name}</td>
                <td>${m.marks}</td>
                <td>${m.teacher_name}</td>
            </tr>
        `).join('');

        container.innerHTML = `
            <table class="table table-bordered table-sm">
                <thead class="table-light">
                    <tr>
                        <th>Subject</th>
                        <th>Marks</th>
                        <th>Teacher</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;

    } catch (err) {
        console.error(err);
    }
}

loadDashboard();