import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export const ROLES = ['admin', 'manager', 'commercial', 'operational', 'viewer'];
export const PERMISSIONS = {
  admin: ['organization.read', 'organization.update', 'members.manage', 'roles.manage', 'data.read', 'data.create', 'data.update', 'data.archive', 'catalog.services.read', 'catalog.services.create', 'catalog.services.update', 'catalog.services.archive', 'catalog.services.price_override', 'contracts.read', 'contracts.manage', 'contracts.price_override', 'standards.read', 'standards.manage', 'projects.read', 'projects.manage', 'implementations.read', 'implementations.manage', 'crm.leads.read', 'crm.leads.create', 'crm.leads.update', 'crm.leads.archive', 'crm.leads.transfer', 'crm.leads.convert', 'crm.customers.read', 'crm.customers.create', 'crm.customers.update', 'crm.customers.archive', 'crm.customers.delete', 'crm.contacts.manage'],
  manager: ['organization.read', 'organization.update', 'members.manage', 'data.read', 'data.create', 'data.update', 'data.archive', 'catalog.services.read', 'catalog.services.create', 'catalog.services.update', 'catalog.services.archive', 'catalog.services.price_override', 'contracts.read', 'contracts.manage', 'standards.read', 'standards.manage', 'projects.read', 'projects.manage', 'implementations.read', 'implementations.manage', 'crm.leads.read', 'crm.leads.create', 'crm.leads.update', 'crm.leads.archive', 'crm.leads.transfer', 'crm.leads.convert', 'crm.customers.read', 'crm.customers.create', 'crm.customers.update', 'crm.customers.archive', 'crm.customers.delete', 'crm.contacts.manage'],
  commercial: ['organization.read', 'data.read', 'catalog.services.read', 'contracts.read', 'crm.leads.read', 'crm.leads.create', 'crm.leads.update', 'crm.leads.archive', 'crm.leads.convert', 'crm.customers.read', 'crm.customers.create', 'crm.customers.update', 'crm.customers.archive', 'crm.contacts.manage'],
  operational: ['organization.read', 'data.read', 'catalog.services.read', 'contracts.read', 'standards.read', 'projects.read', 'projects.manage', 'implementations.read', 'implementations.manage', 'data.create', 'data.update'],
  viewer: ['organization.read', 'data.read', 'catalog.services.read', 'contracts.read', 'standards.read', 'crm.leads.read', 'crm.customers.read']
};
for (const role of Object.keys(PERMISSIONS)) PERMISSIONS[role].push('catalog.execution_models.read');
PERMISSIONS.admin.push('catalog.execution_models.manage');
PERMISSIONS.manager.push('catalog.execution_models.manage');
PERMISSIONS.admin.push('training.read', 'training.manage');
PERMISSIONS.manager.push('training.read', 'training.manage');
PERMISSIONS.operational.push('training.read', 'training.manage');
PERMISSIONS.viewer.push('training.read');
PERMISSIONS.admin.push('agenda.read', 'agenda.manage');
PERMISSIONS.manager.push('agenda.read', 'agenda.manage');
PERMISSIONS.operational.push('agenda.read', 'agenda.manage');
PERMISSIONS.viewer.push('agenda.read');
PERMISSIONS.commercial.push('agenda.read');
PERMISSIONS.finance = [...(PERMISSIONS.finance || []), 'agenda.read'];
PERMISSIONS.admin.push('allocation.read', 'allocation.manage');
PERMISSIONS.manager.push('allocation.read', 'allocation.manage');
PERMISSIONS.operational.push('allocation.read', 'allocation.manage');
PERMISSIONS.viewer.push('allocation.read');
PERMISSIONS.admin.push('documents.read', 'documents.manage', 'documents.approve');
PERMISSIONS.manager.push('documents.read', 'documents.manage', 'documents.approve');
PERMISSIONS.operational.push('documents.read', 'documents.manage');
PERMISSIONS.viewer.push('documents.read');
PERMISSIONS.admin.push('measurements.read', 'measurements.manage', 'measurements.review');
PERMISSIONS.manager.push('measurements.read', 'measurements.manage', 'measurements.review');
PERMISSIONS.operational.push('measurements.read', 'measurements.manage');
PERMISSIONS.viewer.push('measurements.read');
PERMISSIONS.admin.push('service_operations.read', 'service_operations.manage');
PERMISSIONS.manager.push('service_operations.read', 'service_operations.manage');
PERMISSIONS.operational.push('service_operations.read', 'service_operations.manage');
PERMISSIONS.viewer.push('service_operations.read');

// Matriz canônica de perfis. `persistedRole` identifica a chave atualmente
// suportada por organization_members; perfis sem essa chave não são atribuídos
// por alias e permanecem bloqueados até uma migration de catálogo de perfis.
export const PROFILE_MATRIX = {
  master_admin: {
    label: 'Administrador Master', persistedRole: 'admin', scope: 'authorized_tenants',
    permissions: [...PERMISSIONS.admin], enforcement: 'backend_and_rls'
  },
  organization_admin: {
    label: 'Administrador da organização', persistedRole: 'admin', scope: 'active_tenant',
    permissions: [...PERMISSIONS.admin], enforcement: 'backend_and_rls'
  },
  commercial: {
    label: 'Comercial', persistedRole: 'commercial', scope: 'assigned_or_tenant_crm',
    permissions: [...PERMISSIONS.commercial], enforcement: 'backend_and_rls'
  },
  finance: {
    label: 'Financeiro', persistedRole: 'profile_assignment', scope: 'active_tenant',
    permissions: ['contracts.read', 'catalog.services.read', 'measurements.read', 'measurements.manage', 'measurements.review', 'allocation.read', 'documents.read'],
    enforcement: 'backend_and_rls'
  },
  consultant: {
    label: 'Consultor', persistedRole: 'profile_assignment', scope: 'assigned_records',
    permissions: ['crm.customers.read', 'projects.read', 'implementations.read', 'implementations.manage', 'standards.read', 'documents.read', 'documents.manage', 'agenda.read', 'agenda.manage', 'training.read', 'training.manage'],
    enforcement: 'backend_and_rls'
  },
  auditor: {
    label: 'Auditor', persistedRole: 'profile_assignment', scope: 'assigned_records',
    permissions: ['crm.customers.read', 'projects.read', 'implementations.read', 'standards.read', 'documents.read', 'agenda.read'],
    enforcement: 'backend_and_rls'
  },
  project_manager: {
    label: 'Gestor de Projetos', persistedRole: 'profile_assignment', scope: 'assigned_records',
    permissions: ['crm.customers.read', 'projects.read', 'projects.manage', 'agenda.read', 'agenda.manage', 'allocation.read', 'service_operations.read'],
    enforcement: 'backend_and_rls'
  },
  client_viewer: {
    label: 'Cliente/Visualizador', persistedRole: 'profile_assignment', scope: 'portal_customer_only',
    permissions: ['agenda.read', 'implementations.read', 'documents.read'], enforcement: 'backend_and_rls'
  },
  operational: {
    label: 'Operacional', persistedRole: 'operational', scope: 'assigned_or_tenant_operation',
    permissions: [...PERMISSIONS.operational], enforcement: 'backend_and_rls'
  }
};

// Perfis novos são chaves reais quando a migration 031 estiver aplicada;
// enquanto isso, continuam sem alias automático para papéis legados.
for (const [profileCode, profile] of Object.entries(PROFILE_MATRIX)) {
  if (!PERMISSIONS[profileCode]) PERMISSIONS[profileCode] = [...profile.permissions];
}

export function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 12) throw new Error('A senha deve possuir pelo menos 12 caracteres.');
  const salt = randomBytes(16).toString('hex');
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password, encoded) {
  const [, salt, expected] = String(encoded).split(':');
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64).toString('hex');
  return timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}
export function token() { return randomBytes(32).toString('hex'); }
export function id() { return randomUUID(); }
export function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
export function now() { return new Date().toISOString(); }
export function slugify(value) { return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

for(const role of ['admin','manager','auditor']) PERMISSIONS[role].push('audit.read');
