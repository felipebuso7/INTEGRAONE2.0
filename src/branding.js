import { randomUUID } from 'node:crypto';

const q = (value) => encodeURIComponent(String(value));
const hex = (value) => typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
const allowed = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp']
]);
const maxLogoBytes = 2 * 1024 * 1024;

function logoPayload(body) {
  if (!body.logoBase64) return null;
  const extension = allowed.get(body.logoContentType);
  if (!extension || typeof body.logoFileName !== 'string') return null;
  const content = Buffer.from(body.logoBase64, 'base64');
  if (!content.length || content.length > maxLogoBytes) return null;
  const valid = body.logoContentType === 'image/png'
    ? content.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : body.logoContentType === 'image/jpeg'
      ? content.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
      : content.subarray(0, 4).toString() === 'RIFF' && content.subarray(8, 12).toString() === 'WEBP';
  return valid ? { content, contentType: body.logoContentType, extension } : null;
}

function brandingSchemaMissing(cause) {
  return cause?.status === 400 && /column organizations\.(display_name|logo_path|primary_color|secondary_color|institutional_data|document_settings) does not exist/i.test(cause.message || '');
}

function createBrandingRoutes({ supabase, requirePermission, requireOrganization, readBody, error, failure, requestId, now }) {
  async function branding(current, organizationId) {
    const row = (await supabase.table(`organizations?id=eq.${q(organizationId)}&select=id,name,display_name,logo_path,primary_color,secondary_color,institutional_data,document_settings`, { token: current.token }))[0];
    if (!row) return null;
    if (row.logo_path) {
      try { const signed = await supabase.storageSignedUrl('integralone-documents', row.logo_path, 300, current.token); row.logo_url = signed.signedURL || signed.signedUrl; row.logo_url_expires_in = 300; } catch { row.logo_url = null; }
    }
    return row;
  }
  return {
    'GET /api/organizations/branding': async (req, res) => { const current = await requirePermission(req, res, 'organization.read'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization) return; try { return json(res, 200, { branding: await branding(current, organization.id) }); } catch (cause) { if (brandingSchemaMissing(cause)) return json(res, 200, { branding: null, unavailable: 'branding_migration_pending' }); return failure(res, cause); } },
    'PATCH /api/organizations/:id/branding': async (req, res, params) => { const current = await requirePermission(req, res, 'organization.update'); if (!current) return; const organization = await requireOrganization(current, res); if (!organization || organization.id !== params.id) return error(res, 404, 'Organização não encontrada.', requestId()); const body = await readBody(req); if (body.primaryColor !== undefined && !hex(body.primaryColor)) return error(res, 400, 'A cor primária deve estar no formato #RRGGBB.', requestId()); if (body.secondaryColor !== undefined && !hex(body.secondaryColor)) return error(res, 400, 'A cor secundária deve estar no formato #RRGGBB.', requestId()); const logo = logoPayload(body); if (body.logoBase64 && !logo) return error(res, 400, 'Logo inválido. Use PNG, JPEG ou WebP de até 2 MB.', requestId()); try { const currentBranding = await branding(current, organization.id); let logoPath = currentBranding?.logo_path || null; if (logo) { logoPath = `${organization.id}/branding/${randomUUID()}.${logo.extension}`; await supabase.storageUpload('integralone-documents', logoPath, logo.content, logo.contentType, current.token); } if (body.removeLogo === true) logoPath = null; const updated = (await supabase.table(`organizations?id=eq.${q(organization.id)}`, { method: 'PATCH', token: current.token, prefer: 'return=representation', body: { display_name: body.displayName?.trim() || null, logo_path: logoPath, primary_color: body.primaryColor || currentBranding.primary_color, secondary_color: body.secondaryColor || currentBranding.secondary_color, institutional_data: body.institutionalData || currentBranding.institutional_data || {}, document_settings: body.documentSettings || currentBranding.document_settings || {}, updated_at: now() } }))[0]; if (!updated) return error(res, 404, 'Organização não encontrada.', requestId()); const versions = await supabase.table(`organization_branding_history?organization_id=eq.${q(organization.id)}&select=version&order=version.desc&limit=1`, { token: current.token }); await supabase.table('organization_branding_history', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { organization_id: organization.id, version: Number(versions[0]?.version || 0) + 1, display_name: updated.display_name, logo_path: updated.logo_path, primary_color: updated.primary_color, secondary_color: updated.secondary_color, institutional_data: updated.institutional_data, document_settings: updated.document_settings, changed_by: current.user.id } }); await auditBranding(current, organization.id); return json(res, 200, { branding: await branding(current, organization.id) }); } catch (cause) { return failure(res, cause); } },
  };
  async function auditBranding(current, organizationId) { await supabase.table('audit_events', { method: 'POST', token: current.token, prefer: 'return=minimal', body: { actor_user_id: current.user.id, organization_id: organizationId, event_type: 'organization_branding_updated', metadata_json: {} } }); }
}

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); }
export { createBrandingRoutes };
