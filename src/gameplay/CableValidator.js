export const WIRE_COLORS = {
  WG: { id: 'WG', code: 'PH', name: 'Putih-Hijau', primary: '#F5F2E8', stripe: '#2FA55B' },
  G: { id: 'G', code: 'H', name: 'Hijau', primary: '#2FA55B', stripe: null },
  WO: { id: 'WO', code: 'PO', name: 'Putih-Oranye', primary: '#F5F2E8', stripe: '#E8862F' },
  B: { id: 'B', code: 'B', name: 'Biru', primary: '#2F63C8', stripe: null },
  WB: { id: 'WB', code: 'PB', name: 'Putih-Biru', primary: '#F5F2E8', stripe: '#2F63C8' },
  O: { id: 'O', code: 'O', name: 'Oranye', primary: '#E8862F', stripe: null },
  WC: { id: 'WC', code: 'PC', name: 'Putih-Cokelat', primary: '#F5F2E8', stripe: '#7A4A28' },
  C: { id: 'C', code: 'C', name: 'Cokelat', primary: '#7A4A28', stripe: null }
};

export const STANDARDS = {
  T568A: ['WG', 'G', 'WO', 'B', 'WB', 'O', 'WC', 'C'],
  T568B: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'WC', 'C']
};

export const CABLE_TYPE_LABELS = {
  straight: 'Straight-Through',
  crossover: 'Crossover',
  invalid: 'Urutan tidak valid'
};

export function wireById(id) {
  return WIRE_COLORS[id];
}

export function orderFromColors(colors) {
  return colors.map((color) => color.id);
}

export function getStandardOf(order) {
  if (sameOrder(order, STANDARDS.T568A)) return 'T568A';
  if (sameOrder(order, STANDARDS.T568B)) return 'T568B';
  return null;
}

export function getCableType(endAOrder, endBOrder) {
  const standardA = getStandardOf(endAOrder);
  const standardB = getStandardOf(endBOrder);
  if (!standardA || !standardB) return 'invalid';
  if (standardA === standardB) return 'straight';
  return 'crossover';
}

export function getTargetOrder(cableType, endKey) {
  if (cableType === 'crossover' && endKey === 'A') {
    return [...STANDARDS.T568A];
  }
  return [...STANDARDS.T568B];
}

export function buildMapping(endAOrder, endBOrder) {
  return endAOrder.map((colorId, index) => {
    const remoteIndex = endBOrder.indexOf(colorId);
    return {
      masterPin: index + 1,
      remotePin: remoteIndex === -1 ? null : remoteIndex + 1,
      colorId
    };
  });
}

export function validateCable({ endAOrder, endBOrder, requiredType }) {
  const standardA = getStandardOf(endAOrder);
  const standardB = getStandardOf(endBOrder);
  const actualType = getCableType(endAOrder, endBOrder);
  const mapping = buildMapping(endAOrder, endBOrder);
  const diagnosis = [];
  const invalidEnds = [];
  const passed = actualType !== 'invalid' && actualType === requiredType;

  if (!standardA) {
    invalidEnds.push('A');
    diagnosis.push(...explainEndMismatch('A', endAOrder, requiredType));
  }

  if (!standardB) {
    invalidEnds.push('B');
    diagnosis.push(...explainEndMismatch('B', endBOrder, requiredType));
  }

  if (actualType !== 'invalid' && actualType !== requiredType) {
    diagnosis.unshift(
      `Kontinuitas terbaca sebagai ${CABLE_TYPE_LABELS[actualType]}, sedangkan kasus ini membutuhkan ${CABLE_TYPE_LABELS[requiredType]}.`
    );
  }

  if (passed) {
    diagnosis.length = 0;
    diagnosis.push(
      `Kedua ujung valid dan membentuk kabel ${CABLE_TYPE_LABELS[actualType]}. Semua jalur pin tersambung berurutan.`
    );
  }

  return {
    passed,
    actualType,
    requiredType,
    standards: { A: standardA, B: standardB },
    mapping,
    invalidEnds,
    diagnosis
  };
}

function explainEndMismatch(endKey, order, cableType) {
  if (!order || order.length !== 8) {
    return [`Ujung ${endKey} belum memiliki 8 inti kabel.`];
  }

  const expected = getTargetOrder(cableType, endKey);
  const mismatches = [];

  for (let index = 0; index < 8; index += 1) {
    if (order[index] !== expected[index]) {
      const actualWire = WIRE_COLORS[order[index]]?.name || 'tidak dikenal';
      const expectedWire = WIRE_COLORS[expected[index]]?.name || 'tidak dikenal';
      mismatches.push(`Pin ${index + 1} ujung ${endKey} berisi ${actualWire}, seharusnya ${expectedWire}.`);
    }
    if (mismatches.length === 3) break;
  }

  if (!mismatches.length) {
    mismatches.push(`Urutan ujung ${endKey} belum membentuk standar T568A atau T568B yang dikenal.`);
  }

  return mismatches;
}

function sameOrder(order, reference) {
  return (
    Array.isArray(order) &&
    order.length === reference.length &&
    order.every((colorId, index) => colorId === reference[index])
  );
}

export function formatStandardName(name) {
  return name || 'Belum valid';
}

export function displayOrder(order) {
  return order.map((id, index) => `${index + 1}. ${WIRE_COLORS[id]?.name || id}`);
}
