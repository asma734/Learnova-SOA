const { XMLParser } = require('fast-xml-parser');
const HttpError = require('../utils/http-error');

const parser = new XMLParser({ removeNSPrefix: true, parseTagValue: false });
const escapeXml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
})[char]);

async function invoke(operation, fields) {
  const url = process.env.CERT_SOAP_URL || 'http://localhost:8086/certificates';
  const parameters = Object.entries(fields)
    .map(([name, value]) => `<${name}>${escapeXml(value)}</${name}>`).join('');
  const envelope = `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><c:${operation} xmlns:c="http://cert.formation.tn/">${parameters}</c:${operation}></s:Body></s:Envelope>`;
  let response, body;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: '""' },
      body: envelope,
      signal: AbortSignal.timeout(7000)
    });
    body = parser.parse(await response.text())?.Envelope?.Body;
  } catch {
    throw new HttpError(503, 'Service de certification indisponible');
  }
  if (!response.ok || body?.Fault) {
    const fault = JSON.stringify(body?.Fault || {});
    if (fault.includes('ALREADY_EXISTS')) throw new HttpError(409, 'Certificat déjà généré');
    if (fault.includes('NOT_COMPLETED')) throw new HttpError(422, 'Cours ou quiz non validé');
    if (fault.includes('NOT_FOUND') || fault.includes('INVALID_ID')) throw new HttpError(404, 'Certificat ou progression introuvable');
    if (fault.includes('INVALID_INPUT')) throw new HttpError(400, 'Données de certification invalides');
    throw new HttpError(503, 'Service de certification indisponible');
  }
  const responseName = `${operation}Response`;
  if (!body || !Object.prototype.hasOwnProperty.call(body, responseName))
    throw new HttpError(503, 'Réponse de certification invalide');
  return body[responseName]?.return;
}

module.exports = {
  generate: (studentId, courseId) => invoke('generateCertificate', { studentId, courseId }),
  get: id => invoke('getCertificate', { certificateId: id }),
  list: async studentId => {
    const result = await invoke('listCertificates', { studentId });
    return result == null || result === '' ? [] : Array.isArray(result) ? result : [result];
  },
  verify: async code => (await invoke('verifyCertificate', { certificateCode: code })) === 'true'
};
