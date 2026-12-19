let activeDeliveryPointFilter = 'all';
let batchSelectedIds = new Set();
let batchActivePointId = null;

const WA_ICON_SVG = `<svg class="wa-icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.6 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.55 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42Zm-8.46 18.3h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.84 9.84 0 0 1-1.51-5.24c0-5.44 4.43-9.87 9.88-9.87 2.64 0 5.12 1.03 6.98 2.9a9.8 9.8 0 0 1 2.89 6.98c0 5.44-4.43 9.87-9.84 9.87Zm5.41-7.39c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.75-.72 2-1.41.24-.7.24-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>`;

const CHECK_ICON_SVG = `<svg class="inline-svg-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10.5L8.2 14.2L15.5 6.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const PIN_ICON_SVG = `<svg class="inline-svg-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 17.5C10 17.5 15.5 12.6 15.5 8.2C15.5 5.1 13 2.5 10 2.5C7 2.5 4.5 5.1 4.5 8.2C4.5 12.6 10 17.5 10 17.5Z" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="8.2" r="2.1" fill="currentColor"/></svg>`;

const EDIT_ICON_SVG = `<svg class="inline-svg-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M13.8 3.6L16.4 6.2L7.2 15.4L3.5 16.5L4.6 12.8L13.8 3.6Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

function bindDeliveriesModuleEvents() {
    const pointSelect = $('#deliveryPointSelect');
    if (pointSelect) {
        pointSelect.addEventListener('change', handleDeliveryPointSelectChange);
    }

    const batchOpenBtn = $('#btnOpenBatchWhatsApp');
    if (batchOpenBtn) {
        batchOpenBtn.addEventListener('click', openBatchWhatsAppModal);
    }

    const closeBatchBtn = $('#btnCloseBatchModal');
    if (closeBatchBtn) {
        closeBatchBtn.addEventListener('click', () => closeModal($('#whatsappBatchModalOverlay')));
    }

    const sendNextBtn = $('#btnBatchSendNext');
    if (sendNextBtn) {
        sendNextBtn.addEventListener('click', handleBatchSendNext);
    }

    const saveTplBtn = $('#btnSaveBatchTemplate');
    if (saveTplBtn) {
        saveTplBtn.addEventListener('click', handleSaveBatchTemplateToPoint);
    }
}

function populateDeliveryPointSelect(selectedValue) {
    const select = $('#deliveryPointSelect');
    if (!select) return;

    const currentVal = selectedValue !== undefined ? selectedValue : select.value;
    const optionsHtml = [
        '<option value="">-- Seleccionar punto de entrega --</option>',
        ...deliveryPoints.map(point => {
            const schedule = formatPointScheduleLabel(point);
            return `<option value="${escapeHtml(point.id)}">${escapeHtml(point.name)} (${escapeHtml(schedule)})</option>`;
        }),
        '<option value="__custom__">Otro / Personalizado</option>'
    ].join('');

    select.innerHTML = optionsHtml;
    if (currentVal && [...select.options].some(o => o.value === currentVal)) {
        select.value = currentVal;
    }
}

function handleDeliveryPointSelectChange() {
    const selectVal = $('#deliveryPointSelect').value;
    const customWrap = $('#deliveryCustomPointGroup');
    const customInput = $('#deliveryCustomPointName');
    const hintEl = $('#deliveryPointAutoHint');

    if (selectVal === '__custom__') {
        customWrap.style.display = 'block';
        if (hintEl) hintEl.textContent = 'Captura manualmente la fecha y hora para este punto.';
        return;
    }

    customWrap.style.display = 'none';
    if (customInput) customInput.value = '';

    const point = getDeliveryPointById(selectVal);
    if (!point) {
        if (hintEl) hintEl.textContent = '';
        return;
    }

    if (!point.isFlexible && point.defaultDay !== null && point.defaultDay !== undefined && point.defaultTime) {
        $('#deliveryDate').value = getNextDateForDayOfWeek(point.defaultDay, point.defaultTime);
        $('#deliveryTime').value = point.defaultTime;
        if (hintEl) {
            hintEl.textContent = `Horario sugerido: ${formatPointScheduleLabel(point)} (editable).`;
        }
    } else if (hintEl) {
        hintEl.textContent = point.notes || 'Punto con horario flexible. Captura fecha y hora manualmente.';
    }
}

function openDeliveryModal() {
    $('#deliveryForm').reset();
    $('#editDeliveryId').value = '';
    $('#deliveryModalTitle').textContent = 'Programar Entrega';
    $('#btnSaveDelivery').textContent = 'Guardar Entrega';
    $('#deliveryImageUploadArea').classList.remove('has-image');
    $('#deliveryImagePreview').src = '';
    $('#deliveryCustomPointGroup').style.display = 'none';
    $('#deliveryPointAutoHint').textContent = '';
    populateDeliveryPointSelect('');
    openModal($('#deliveryModalOverlay'));
}

function openEditDeliveryModal(id) {
    const d = deliveries.find(x => x.id === id);
    if (!d) return;

    $('#deliveryForm').reset();
    $('#editDeliveryId').value = d.id;
    $('#deliveryModalTitle').textContent = 'Editar Entrega';
    $('#btnSaveDelivery').textContent = 'Actualizar Entrega';
    $('#deliveryModels').value = d.models || '';
    $('#deliveryClientName').value = d.clientName || '';
    $('#deliveryClientPhone').value = d.clientPhone || '';
    $('#deliveryDate').value = toLocalDateInputValue(d.deliveryDateTime);
    $('#deliveryTime').value = toLocalTimeInputValue(d.deliveryDateTime);
    $('#deliveryPointAutoHint').textContent = '';

    const existingPoint = getDeliveryPointById(d.deliveryPointId);
    if (existingPoint) {
        populateDeliveryPointSelect(existingPoint.id);
        $('#deliveryCustomPointGroup').style.display = 'none';
    } else if (d.deliveryPointName) {
        populateDeliveryPointSelect('__custom__');
        $('#deliveryCustomPointGroup').style.display = 'block';
        $('#deliveryCustomPointName').value = d.deliveryPointName;
    } else {
        populateDeliveryPointSelect('');
        $('#deliveryCustomPointGroup').style.display = 'none';
    }

    if (d.image) {
        $('#deliveryImagePreview').src = d.image;
        $('#deliveryImageUploadArea').classList.add('has-image');
    } else {
        $('#deliveryImagePreview').src = '';
        $('#deliveryImageUploadArea').classList.remove('has-image');
    }

    openModal($('#deliveryModalOverlay'));
}

async function handleDeliverySubmit(e) {
    e.preventDefault();
    const models = $('#deliveryModels').value.trim();
    const clientName = $('#deliveryClientName').value.trim();
    const clientPhone = $('#deliveryClientPhone').value.trim();
    const date = $('#deliveryDate').value;
    const time = $('#deliveryTime').value;
    const image = $('#deliveryImagePreview').src || '';
    const selectVal = $('#deliveryPointSelect').value;
    const customPointName = ($('#deliveryCustomPointName').value || '').trim();

    if (!models || !clientName || !clientPhone || !date || !time) {
        showToast('Completa todos los campos obligatorios', 'error');
        return;
    }

    let deliveryPointId = null;
    let deliveryPointName = '';

    if (selectVal === '__custom__') {
        deliveryPointId = null;
        deliveryPointName = customPointName || 'Personalizado';
    } else if (selectVal) {
        const point = getDeliveryPointById(selectVal);
        if (point) {
            deliveryPointId = point.id;
            deliveryPointName = point.name;
        }
    }

    const deliveryDateTime = new Date(`${date}T${time}`).toISOString();
    const editId = $('#editDeliveryId').value;
    const existing = editId ? deliveries.find(x => x.id === editId) : null;

    const delivery = {
        id: editId || generateId(),
        models,
        clientName,
        clientPhone,
        deliveryDateTime,
        deliveryPointId,
        deliveryPointName,
        confirmationSent: existing ? Boolean(existing.confirmationSent) : false,
        clientConfirmed: existing ? Boolean(existing.clientConfirmed) : false,
        inBag: existing ? Boolean(existing.inBag) : false,
        image: image.startsWith('data:') ? image : '',
        notified: existing ? Boolean(existing.notified) : false,
        completed: existing ? Boolean(existing.completed) : false,
        createdAt: existing && existing.createdAt ? existing.createdAt : new Date().toISOString()
    };

    try {
        await db.collection('deliveries').doc(delivery.id).set(delivery);
        showToast(editId ? 'Entrega actualizada' : 'Entrega programada', 'success');
        closeModal($('#deliveryModalOverlay'));
    } catch (err) {
        console.error('[ERROR] Saving delivery:', err);
        showToast('Error al guardar entrega', 'error');
    }
}

function isDeliveryUnassigned(delivery) {
    if (!delivery.deliveryPointId) return true;
    return !getDeliveryPointById(delivery.deliveryPointId);
}

function getPendingDeliveries() {
    return deliveries.filter(d => !d.completed);
}

function getFilteredPendingDeliveries(filterKey) {
    const key = filterKey !== undefined ? filterKey : activeDeliveryPointFilter;
    const pending = getPendingDeliveries();
    if (key === 'all') return pending;
    if (key === '__unassigned__') return pending.filter(isDeliveryUnassigned);
    return pending.filter(d => d.deliveryPointId === key);
}

function setDeliveryPointFilter(filterKey) {
    activeDeliveryPointFilter = filterKey;
    renderDeliveries();
}

function renderDeliveryFilterChips(pending) {
    const bar = $('#deliveryFilterChips');
    if (!bar) return;

    const unassignedCount = pending.filter(isDeliveryUnassigned).length;
    const chips = [
        {
            key: 'all',
            label: 'Todos',
            count: pending.length
        },
        ...deliveryPoints.map(point => ({
            key: point.id,
            label: point.name,
            count: pending.filter(d => d.deliveryPointId === point.id).length
        })),
        {
            key: '__unassigned__',
            label: 'Sin asignar',
            count: unassignedCount
        }
    ];

    bar.innerHTML = chips.map(chip => {
        const isActive = activeDeliveryPointFilter === chip.key;
        return `
            <button type="button"
                class="dp-filter-chip ${isActive ? 'active' : ''}"
                onclick="setDeliveryPointFilter('${escapeHtml(chip.key)}')">
                <span>${escapeHtml(chip.label)}</span>
                <span class="dp-chip-count">${chip.count}</span>
            </button>
        `;
    }).join('');
}

function updateBatchWhatsAppButton(filtered) {
    const btn = $('#btnOpenBatchWhatsApp');
    if (!btn) return;

    if (filtered.length === 0) {
        btn.style.display = 'none';
        return;
    }

    const pendingToConfirm = filtered.filter(d => !d.confirmationSent).length;
    const activePoint = activeDeliveryPointFilter !== 'all' && activeDeliveryPointFilter !== '__unassigned__'
        ? getDeliveryPointById(activeDeliveryPointFilter)
        : null;

    const scopeLabel = activePoint
        ? activePoint.name
        : activeDeliveryPointFilter === '__unassigned__'
            ? 'Sin asignar'
            : 'Filtradas';

    btn.style.display = 'inline-flex';
    btn.innerHTML = `${WA_ICON_SVG}<span>Confirmar por WhatsApp: ${escapeHtml(scopeLabel)} (${pendingToConfirm}/${filtered.length})</span>`;
}

function renderDeliveries() {
    const container = $('#deliveriesList');
    if (!container) return;

    const pending = getPendingDeliveries();
    renderDeliveryFilterChips(pending);

    const filtered = getFilteredPendingDeliveries();
    updateBatchWhatsAppButton(filtered);

    if ($('#whatsappBatchModalOverlay')?.classList.contains('active')) {
        renderBatchModalList();
    }

    if (pending.length === 0) {
        container.innerHTML = '<p class="chart-empty">No hay entregas programadas.</p>';
        return;
    }

    if (filtered.length === 0) {
        container.innerHTML = '<p class="chart-empty">No hay entregas pendientes en este punto.</p>';
        return;
    }

    container.innerHTML = filtered.map(renderDeliveryCard).join('');
}

function renderDeliveryCard(d) {
    const dt = new Date(d.deliveryDateTime);
    const dateStr = dt.toLocaleDateString('es-MX', { weekday: 'short', day: '2-digit', month: 'short' });
    const timeStr = dt.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    const isPast = dt < new Date();
    const point = getDeliveryPointById(d.deliveryPointId);
    const pointLabel = (point && point.name) || d.deliveryPointName || 'Sin asignar';
    const isUnassigned = !d.deliveryPointId && !d.deliveryPointName;
    const isConfirmed = Boolean(d.confirmationSent);
    const isClientConfirmed = Boolean(d.clientConfirmed);
    const isInBag = Boolean(d.inBag);

    return `
        <div class="delivery-card ${isPast ? 'delivery-past' : ''} ${isConfirmed ? 'delivery-confirmed' : ''}">
            <div class="delivery-card-main">
                <div class="delivery-info">
                    <div class="delivery-badges-row">
                        <span class="delivery-point-badge ${isUnassigned ? 'unassigned' : ''}">
                            ${PIN_ICON_SVG}
                            <span>${escapeHtml(pointLabel)}</span>
                        </span>
                        <button type="button"
                            class="delivery-confirm-badge ${isConfirmed ? 'sent' : 'pending'}"
                            onclick="toggleDeliveryConfirmation('${d.id}')"
                            title="Haz clic para cambiar estado de confirmación">
                            ${isConfirmed ? CHECK_ICON_SVG : ''}
                            <span>${isConfirmed ? 'Confirmación enviada' : 'Sin confirmar'}</span>
                        </button>
                    </div>
                    <span class="delivery-models">${escapeHtml(d.models)}</span>
                    <span class="delivery-client">${escapeHtml(d.clientName)} · ${escapeHtml(d.clientPhone)}</span>
                    <span class="delivery-datetime">${dateStr} a las ${timeStr}</span>
                </div>
                <div class="delivery-actions">
                    <button type="button" class="card-action-btn whatsapp" onclick="sendSingleWhatsAppConfirmation('${d.id}')" title="Confirmar por WhatsApp">
                        ${WA_ICON_SVG}
                    </button>
                    <button type="button" class="card-action-btn edit" onclick="openEditDeliveryModal('${d.id}')" title="Editar entrega">
                        ${EDIT_ICON_SVG}
                    </button>
                    ${d.image ? `<button type="button" class="card-action-btn" onclick="viewDeliveryImage('${d.id}')" title="Ver captura">Foto</button>` : ''}
                    <button type="button" class="card-action-btn stock-adj" onclick="completeDelivery('${d.id}')" title="Marcar completada">${CHECK_ICON_SVG}</button>
                    <button type="button" class="card-action-btn delete" onclick="deleteDelivery('${d.id}')" title="Eliminar">✕</button>
                </div>
            </div>
            <div class="delivery-status-controls">
                <div class="delivery-dropdown-wrap">
                    <label class="delivery-dropdown-label" for="clientConf_${d.id}">Asistencia</label>
                    <div class="delivery-select-box ${isClientConfirmed ? 'is-client-confirmed' : ''}">
                        ${isClientConfirmed ? CHECK_ICON_SVG : ''}
                        <select id="clientConf_${d.id}"
                            class="delivery-status-select"
                            aria-label="Confirmación del cliente"
                            onchange="updateDeliveryStatusField('${d.id}', 'clientConfirmed', this.value === 'true')">
                            <option value="false" ${!isClientConfirmed ? 'selected' : ''}>No confirmada</option>
                            <option value="true" ${isClientConfirmed ? 'selected' : ''}>Confirmada</option>
                        </select>
                    </div>
                </div>
                <div class="delivery-dropdown-wrap">
                    <label class="delivery-dropdown-label" for="inBag_${d.id}">Bolsa</label>
                    <div class="delivery-select-box ${isInBag ? 'is-in-bag' : ''}">
                        ${isInBag ? CHECK_ICON_SVG : ''}
                        <select id="inBag_${d.id}"
                            class="delivery-status-select"
                            aria-label="Estado en bolsa"
                            onchange="updateDeliveryStatusField('${d.id}', 'inBag', this.value === 'true')">
                            <option value="false" ${!isInBag ? 'selected' : ''}>No en bolsa</option>
                            <option value="true" ${isInBag ? 'selected' : ''}>En bolsa</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function updateDeliveryStatusField(id, field, value) {
    if (field !== 'clientConfirmed' && field !== 'inBag') return;
    const target = deliveries.find(x => x.id === id);
    if (!target) return;

    const boolVal = Boolean(value);
    target[field] = boolVal;
    renderDeliveries();

    try {
        await db.collection('deliveries').doc(id).set({ [field]: boolVal }, { merge: true });
        const label = field === 'clientConfirmed'
            ? (boolVal ? 'Cliente confirmado' : 'Cliente sin confirmar')
            : (boolVal ? 'Pedido en bolsa' : 'Pedido fuera de bolsa');
        showToast(label, boolVal ? 'success' : 'info');
    } catch (err) {
        console.error(`[ERROR] Updating ${field}:`, err);
        showToast('Error al actualizar el estado de la entrega', 'error');
    }
}

async function markDeliveryConfirmation(id, value) {
    const target = deliveries.find(x => x.id === id);
    if (!target) return;
    target.confirmationSent = Boolean(value);

    try {
        await db.collection('deliveries').doc(id).set({ ...target, confirmationSent: Boolean(value) }, { merge: true });
    } catch (err) {
        console.error('[ERROR] Updating confirmationSent:', err);
        showToast('Error al actualizar confirmación', 'error');
    }
}

async function toggleDeliveryConfirmation(id) {
    const target = deliveries.find(x => x.id === id);
    if (!target) return;
    const nextState = !Boolean(target.confirmationSent);
    await markDeliveryConfirmation(id, nextState);
    renderDeliveries();
    showToast(nextState ? 'Marcada como confirmada' : 'Marcada como pendiente de confirmar', 'info');
}

async function sendSingleWhatsAppConfirmation(id, customTemplate) {
    const target = deliveries.find(x => x.id === id);
    if (!target) return;

    const point = getDeliveryPointById(target.deliveryPointId);
    const template = customTemplate !== undefined
        ? customTemplate
        : (point && point.messageTemplate) || DEFAULT_WHATSAPP_TEMPLATE;

    const message = renderDeliveryMessage(template, target, point ? point.name : '');
    const url = buildWhatsAppUrl(target.clientPhone, message);

    if (!url) {
        showToast('Teléfono inválido para WhatsApp', 'error');
        return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
    await markDeliveryConfirmation(target.id, true);
    renderDeliveries();
}

function openBatchWhatsAppModal() {
    const filtered = getFilteredPendingDeliveries();
    if (filtered.length === 0) {
        showToast('No hay entregas pendientes para confirmar', 'info');
        return;
    }

    const activePoint = activeDeliveryPointFilter !== 'all' && activeDeliveryPointFilter !== '__unassigned__'
        ? getDeliveryPointById(activeDeliveryPointFilter)
        : null;

    batchActivePointId = activePoint ? activePoint.id : null;

    const titleScope = activePoint
        ? activePoint.name
        : activeDeliveryPointFilter === '__unassigned__'
            ? 'Sin asignar'
            : 'Todas las entregas';

    $('#batchModalTitle').textContent = `Confirmar entregas: ${titleScope} (${filtered.length})`;
    $('#batchMessageTemplate').value = (activePoint && activePoint.messageTemplate) || DEFAULT_WHATSAPP_TEMPLATE;

    const saveTplBtn = $('#btnSaveBatchTemplate');
    if (saveTplBtn) {
        saveTplBtn.style.display = activePoint ? 'inline-flex' : 'none';
    }

    batchSelectedIds = new Set(filtered.filter(d => !d.confirmationSent).map(d => d.id));
    renderBatchModalList();
    openModal($('#whatsappBatchModalOverlay'));
}

function toggleBatchClientSelection(id, checked) {
    if (checked) {
        batchSelectedIds.add(id);
    } else {
        batchSelectedIds.delete(id);
    }
    updateBatchNextButton();
}

function getBatchTargets() {
    return getFilteredPendingDeliveries();
}

function updateBatchNextButton() {
    const btn = $('#btnBatchSendNext');
    if (!btn) return;

    const targets = getBatchTargets();
    const remaining = targets.filter(d => batchSelectedIds.has(d.id) && !d.confirmationSent);

    if (remaining.length === 0) {
        btn.disabled = true;
        btn.innerHTML = `${CHECK_ICON_SVG}<span>Todos los seleccionados confirmados (0 restantes)</span>`;
    } else {
        btn.disabled = false;
        btn.innerHTML = `${WA_ICON_SVG}<span>Enviar siguiente pendiente (${remaining.length} restante${remaining.length === 1 ? '' : 's'})</span>`;
    }
}

function renderBatchModalList() {
    const listEl = $('#batchClientsList');
    if (!listEl) return;

    const targets = getBatchTargets();
    if (targets.length === 0) {
        listEl.innerHTML = '<p class="chart-empty">No hay entregas pendientes en este filtro.</p>';
        updateBatchNextButton();
        return;
    }

    listEl.innerHTML = targets.map(d => {
        const isConfirmed = Boolean(d.confirmationSent);
        const isChecked = batchSelectedIds.has(d.id);
        return `
            <div class="batch-client-row ${isConfirmed ? 'is-sent' : ''}">
                <label class="batch-check-wrap">
                    <input type="checkbox"
                        ${isChecked ? 'checked' : ''}
                        onchange="toggleBatchClientSelection('${d.id}', this.checked)">
                    <div class="batch-client-meta">
                        <span class="batch-client-name">${escapeHtml(d.clientName)}</span>
                        <span class="batch-client-sub">${escapeHtml(d.models)} · ${escapeHtml(d.clientPhone)}</span>
                    </div>
                </label>
                <div class="batch-row-right">
                    <span class="batch-status-pill ${isConfirmed ? 'sent' : 'pending'}">
                        ${isConfirmed ? 'Enviado' : 'Pendiente'}
                    </span>
                    <button type="button"
                        class="card-action-btn whatsapp batch-row-send-btn"
                        onclick="handleBatchSendSingle('${d.id}')"
                        title="${isConfirmed ? 'Reenviar por WhatsApp' : 'Enviar por WhatsApp'}">
                        ${WA_ICON_SVG}
                        <span>${isConfirmed ? 'Reenviar' : 'Enviar'}</span>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    updateBatchNextButton();
}

async function handleBatchSendNext() {
    const targets = getBatchTargets();
    const nextDelivery = targets.find(d => batchSelectedIds.has(d.id) && !d.confirmationSent);
    if (!nextDelivery) {
        showToast('No quedan clientes pendientes seleccionados', 'info');
        updateBatchNextButton();
        return;
    }

    const template = $('#batchMessageTemplate').value;
    await sendSingleWhatsAppConfirmation(nextDelivery.id, template);
    renderBatchModalList();
}

async function handleBatchSendSingle(id) {
    const template = $('#batchMessageTemplate').value;
    await sendSingleWhatsAppConfirmation(id, template);
    renderBatchModalList();
}

async function handleSaveBatchTemplateToPoint() {
    if (!batchActivePointId) return;
    const point = getDeliveryPointById(batchActivePointId);
    if (!point) return;

    const newTemplate = $('#batchMessageTemplate').value.trim() || DEFAULT_WHATSAPP_TEMPLATE;
    try {
        await db.collection('deliveryPoints').doc(point.id).set({ ...point, messageTemplate: newTemplate }, { merge: true });
        showToast(`Plantilla guardada para ${point.name}`, 'success');
    } catch (err) {
        console.error('[ERROR] Saving point template:', err);
        showToast('Error al guardar la plantilla', 'error');
    }
}
