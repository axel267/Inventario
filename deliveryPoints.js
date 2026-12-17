let deliveryPoints = [];
let _deliveryPointsSeeded = false;

function initDeliveryPointsListener() {
    db.collection('deliveryPoints').onSnapshot(async (snapshot) => {
        if (snapshot.empty && !_deliveryPointsSeeded) {
            _deliveryPointsSeeded = true;
            await seedDefaultDeliveryPoints();
            return;
        }

        deliveryPoints = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'));

        populateDeliveryPointSelect();
        renderDeliveryPointsList();
        renderDeliveries();
    }, err => {
        console.error('[ERROR] Reading deliveryPoints:', err);
    });
}

async function seedDefaultDeliveryPoints() {
    try {
        const batch = db.batch();
        DEFAULT_DELIVERY_POINTS.forEach(point => {
            const ref = db.collection('deliveryPoints').doc(point.id);
            batch.set(ref, point, { merge: true });
        });
        await batch.commit();
    } catch (err) {
        console.error('[ERROR] Seeding deliveryPoints:', err);
    }
}

function getDeliveryPointById(id) {
    if (!id) return null;
    return deliveryPoints.find(p => p.id === id) || null;
}

function bindDeliveryPointsEvents() {
    const openBtn = $('#btnOpenDeliveryPointsModal');
    if (openBtn) openBtn.addEventListener('click', openDeliveryPointsModal);

    $('#btnCloseDeliveryPointsModal').addEventListener('click', () => closeModal($('#deliveryPointsModalOverlay')));
    $('#deliveryPointForm').addEventListener('submit', handleDeliveryPointSubmit);
    $('#btnCancelPointEdit').addEventListener('click', resetDeliveryPointForm);
    $('#dpIsFlexible').addEventListener('change', syncPointFlexibleFields);
}

function openDeliveryPointsModal() {
    resetDeliveryPointForm();
    renderDeliveryPointsList();
    openModal($('#deliveryPointsModalOverlay'));
}

function resetDeliveryPointForm() {
    $('#deliveryPointForm').reset();
    $('#dpEditId').value = '';
    $('#dpMessageTemplate').value = DEFAULT_WHATSAPP_TEMPLATE;
    $('#dpFormTitle').textContent = 'Agregar Punto de Entrega';
    $('#btnSavePoint').textContent = 'Guardar Punto';
    $('#btnCancelPointEdit').style.display = 'none';
    syncPointFlexibleFields();
}

function syncPointFlexibleFields() {
    const isFlexible = $('#dpIsFlexible').checked;
    const dayEl = $('#dpDefaultDay');
    const timeEl = $('#dpDefaultTime');
    dayEl.disabled = isFlexible;
    timeEl.disabled = isFlexible;
    if (isFlexible) {
        dayEl.value = '';
        timeEl.value = '';
    }
}

function editDeliveryPoint(id) {
    const point = getDeliveryPointById(id);
    if (!point) return;

    $('#dpEditId').value = point.id;
    $('#dpName').value = point.name || '';
    $('#dpIsFlexible').checked = Boolean(point.isFlexible);
    $('#dpDefaultDay').value = point.defaultDay !== null && point.defaultDay !== undefined ? String(point.defaultDay) : '';
    $('#dpDefaultTime').value = point.defaultTime || '';
    $('#dpNotes').value = point.notes || '';
    $('#dpMessageTemplate').value = point.messageTemplate || DEFAULT_WHATSAPP_TEMPLATE;
    $('#dpFormTitle').textContent = 'Editar Punto de Entrega';
    $('#btnSavePoint').textContent = 'Actualizar Punto';
    $('#btnCancelPointEdit').style.display = 'inline-flex';
    syncPointFlexibleFields();

    const formEl = $('#deliveryPointForm');
    if (formEl) formEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function handleDeliveryPointSubmit(e) {
    e.preventDefault();

    const name = $('#dpName').value.trim();
    const isFlexible = $('#dpIsFlexible').checked;
    const rawDay = $('#dpDefaultDay').value;
    const rawTime = $('#dpDefaultTime').value;
    const notes = $('#dpNotes').value.trim();
    const messageTemplate = $('#dpMessageTemplate').value.trim() || DEFAULT_WHATSAPP_TEMPLATE;
    const editId = $('#dpEditId').value;

    if (!name) {
        showToast('El nombre del punto es obligatorio', 'error');
        return;
    }

    const pointData = {
        id: editId || 'dp_' + generateId(),
        name,
        isFlexible,
        defaultDay: isFlexible || rawDay === '' ? null : Number(rawDay),
        defaultTime: isFlexible || !rawTime ? null : rawTime,
        notes,
        messageTemplate
    };

    try {
        await db.collection('deliveryPoints').doc(pointData.id).set(pointData);
        showToast(editId ? 'Punto de entrega actualizado' : 'Punto de entrega creado', 'success');
        resetDeliveryPointForm();
    } catch (err) {
        console.error('[ERROR] Saving delivery point:', err);
        showToast('Error al guardar el punto de entrega', 'error');
    }
}

async function deleteDeliveryPoint(id) {
    const point = getDeliveryPointById(id);
    if (!point) return;
    if (!confirm(`¿Eliminar el punto de entrega "${point.name}"? Las entregas existentes conservarán su nombre.`)) {
        return;
    }

    try {
        await db.collection('deliveryPoints').doc(id).delete();
        if (activeDeliveryPointFilter === id) {
            activeDeliveryPointFilter = 'all';
        }
        showToast('Punto de entrega eliminado', 'info');
    } catch (err) {
        console.error('[ERROR] Deleting delivery point:', err);
        showToast('Error al eliminar el punto de entrega', 'error');
    }
}

function renderDeliveryPointsList() {
    const container = $('#deliveryPointsList');
    if (!container) return;

    if (deliveryPoints.length === 0) {
        container.innerHTML = '<p class="chart-empty">No hay puntos de entrega registrados.</p>';
        return;
    }

    container.innerHTML = deliveryPoints.map(point => `
        <div class="dp-list-item">
            <div class="dp-list-info">
                <div class="dp-list-name">${escapeHtml(point.name)}</div>
                <div class="dp-list-schedule">${escapeHtml(formatPointScheduleLabel(point))}</div>
                ${point.notes ? `<div class="dp-list-notes">${escapeHtml(point.notes)}</div>` : ''}
            </div>
            <div class="dp-list-actions">
                <button type="button" class="card-action-btn edit" onclick="editDeliveryPoint('${point.id}')" title="Editar punto">Editar</button>
                <button type="button" class="card-action-btn delete" onclick="deleteDeliveryPoint('${point.id}')" title="Eliminar punto">Eliminar</button>
            </div>
        </div>
    `).join('');
}
