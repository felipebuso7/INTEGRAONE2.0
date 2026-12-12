export const LEAD_STAGES = ['new', 'qualification', 'diagnosis', 'meeting', 'scope', 'proposal', 'negotiation', 'decision', 'accepted', 'lost', 'postponed'];
export const LEAD_STATUSES = ['active', 'archived'];
export const ACTIVITY_STATUSES = ['planned', 'completed', 'rescheduled', 'cancelled'];
import { parseBrazilCurrency, validateBrazilPhone } from './lead-inputs.js';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLeadPayload(payload) {
  const errors = {};
  if (typeof payload.companyName !== 'string' || payload.companyName.trim().length < 2) errors.companyName = 'Empresa prospectada é obrigatória.';
  if (typeof payload.contactName !== 'string' || payload.contactName.trim().length < 2) errors.contactName = 'Nome do contato é obrigatório.';
  if (payload.email && (typeof payload.email !== 'string' || !emailPattern.test(payload.email))) errors.email = 'E-mail inválido.';
  const phoneError = validateBrazilPhone(payload.phone);
  if (phoneError) errors.phone = phoneError;
  const estimatedText = String(payload.estimatedValue ?? '').trim();
  if (estimatedText && /^-/.test(estimatedText)) errors.estimatedValue = 'Valor estimado não pode ser negativo.';
  else if (payload.estimatedValue !== undefined && parseBrazilCurrency(payload.estimatedValue) === null && estimatedText !== '') errors.estimatedValue = 'Informe um valor válido, como R$ 1.500,50.';
  if (payload.stage && !LEAD_STAGES.includes(payload.stage)) errors.stage = 'Etapa inválida.';
  if (payload.status && !LEAD_STATUSES.includes(payload.status)) errors.status = 'Status inválido.';
  return errors;
}

export function validateActivityPayload(payload) {
  const errors = {};
  if (typeof payload.title !== 'string' || payload.title.trim().length < 2) errors.title = 'Título é obrigatório.';
  if (typeof payload.type !== 'string' || !['call','meeting','video','email','message','visit','diagnosis','proposal','negotiation','follow_up','note'].includes(payload.type)) errors.type = 'Tipo de atividade inválido.';
  if (!payload.scheduledAt || Number.isNaN(Date.parse(payload.scheduledAt))) errors.scheduledAt = 'Data da atividade é obrigatória.';
  if (payload.status && !ACTIVITY_STATUSES.includes(payload.status)) errors.status = 'Status da atividade inválido.';
  return errors;
}
