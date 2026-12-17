const DEFAULT_WHATSAPP_TEMPLATE =
    'Hola {cliente}, te escribo para confirmar tu entrega de *{producto}* en *{punto}* el {fecha} a las {hora}. ¿Me confirmas si nos vemos por allá?';

const DAY_NAMES_ES = [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado'
];

const DEFAULT_DELIVERY_POINTS = [
    {
        id: 'dp_plaza_toros',
        name: 'Adelante de Plaza de Toros',
        defaultDay: null,
        defaultTime: null,
        isFlexible: true,
        notes: 'Cualquier día, horario a acordar',
        messageTemplate: DEFAULT_WHATSAPP_TEMPLATE
    },
    {
        id: 'dp_alameda',
        name: 'Alameda',
        defaultDay: 6,
        defaultTime: '16:00',
        isFlexible: false,
        notes: '',
        messageTemplate: DEFAULT_WHATSAPP_TEMPLATE
    },
    {
        id: 'dp_plaza_parque',
        name: 'Plaza del Parque',
        defaultDay: 6,
        defaultTime: '17:15',
        isFlexible: false,
        notes: '',
        messageTemplate: DEFAULT_WHATSAPP_TEMPLATE
    },
    {
        id: 'dp_antea',
        name: 'Antea',
        defaultDay: 0,
        defaultTime: '16:00',
        isFlexible: false,
        notes: '',
        messageTemplate: DEFAULT_WHATSAPP_TEMPLATE
    },
    {
        id: 'dp_plaza_patio',
        name: 'Plaza Patio',
        defaultDay: 0,
        defaultTime: '17:00',
        isFlexible: false,
        notes: '',
        messageTemplate: DEFAULT_WHATSAPP_TEMPLATE
    }
];

function normalizeMexicoPhone(rawPhone) {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return '52' + digits;
    if (digits.startsWith('52')) return digits;
    return digits;
}

function buildWhatsAppUrl(phone, message) {
    const normalized = normalizeMexicoPhone(phone);
    if (!normalized) return '';
    return `https://wa.me/${normalized}?text=${encodeURIComponent(message || '')}`;
}

function formatDeliveryDate(isoDateTime) {
    if (!isoDateTime) return '';
    const dt = new Date(isoDateTime);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleDateString('es-MX', {
        weekday: 'long',
        day: '2-digit',
        month: 'short'
    });
}

function formatDeliveryTime(isoDateTime) {
    if (!isoDateTime) return '';
    const dt = new Date(isoDateTime);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function renderDeliveryMessage(template, delivery, fallbackPointName) {
    const baseTemplate = (template && template.trim()) || DEFAULT_WHATSAPP_TEMPLATE;
    const pointName = delivery.deliveryPointName || fallbackPointName || 'punto acordado';
    const replacements = {
        '{cliente}': delivery.clientName || '',
        '{producto}': delivery.models || '',
        '{punto}': pointName,
        '{fecha}': formatDeliveryDate(delivery.deliveryDateTime),
        '{hora}': formatDeliveryTime(delivery.deliveryDateTime)
    };

    return Object.entries(replacements).reduce(
        (text, [token, value]) => text.split(token).join(value),
        baseTemplate
    );
}

function getNextDateForDayOfWeek(targetDay, defaultTime) {
    const now = new Date();
    const result = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let daysAhead = (targetDay - now.getDay() + 7) % 7;

    if (daysAhead === 0 && defaultTime) {
        const [hours, minutes] = defaultTime.split(':').map(Number);
        const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours || 0, minutes || 0);
        if (candidate <= now) {
            daysAhead = 7;
        }
    }

    result.setDate(result.getDate() + daysAhead);
    const yyyy = result.getFullYear();
    const mm = String(result.getMonth() + 1).padStart(2, '0');
    const dd = String(result.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function formatPointScheduleLabel(point) {
    if (!point || point.isFlexible || (point.defaultDay === null && !point.defaultTime)) {
        return 'Cualquier día, horario a acordar';
    }
    const dayLabel = point.defaultDay !== null && point.defaultDay !== undefined
        ? DAY_NAMES_ES[point.defaultDay] || ''
        : 'Cualquier día';
    const timeLabel = point.defaultTime || 'Hora a acordar';
    return `${dayLabel} · ${timeLabel}`;
}

function toLocalDateInputValue(isoDateTime) {
    if (!isoDateTime) return '';
    const dt = new Date(isoDateTime);
    if (Number.isNaN(dt.getTime())) return '';
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function toLocalTimeInputValue(isoDateTime) {
    if (!isoDateTime) return '';
    const dt = new Date(isoDateTime);
    if (Number.isNaN(dt.getTime())) return '';
    const hh = String(dt.getHours()).padStart(2, '0');
    const min = String(dt.getMinutes()).padStart(2, '0');
    return `${hh}:${min}`;
}
