function createPagination(total, limit, currentPage, onPageClick) {

    const pages = Math.ceil(total / limit);
    const container = document.getElementById('pagination');

    if (!container) return;

    container.innerHTML = '';

    if (pages <= 1) return;

    const prev = document.createElement('button');
    prev.innerText = '«';
    prev.className = 'pg-btn';
    prev.disabled = currentPage === 1;
    prev.onclick = () => onPageClick(currentPage - 1);
    container.appendChild(prev);

    for (let i = 1; i <= pages; i++) {
        const btn = document.createElement('button');
        btn.innerText = i;
        btn.className = `pg-btn ${i === currentPage ? 'active' : ''}`;
        btn.disabled = i === currentPage;
        btn.onclick = () => onPageClick(i);
        container.appendChild(btn);
    }

    const next = document.createElement('button');
    next.innerText = '»';
    next.className = 'pg-btn';
    next.disabled = currentPage === pages;
    next.onclick = () => onPageClick(currentPage + 1);
    container.appendChild(next);
}