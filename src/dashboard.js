const q = (value) => encodeURIComponent(String(value));

function createDashboardRoutes({ supabase, requireAuth, requireOrganization, error, failure, requestId, permissions, json }) {
  const activeStatuses = {
    contracts: 'status=in.(active)',
    projects: 'status=in.(planned,in_progress,blocked)',
    implementations: 'status=in.(pending,in_progress,blocked,waiting_customer)',
    projectTasks: 'status=in.(todo,in_progress,blocked)',
    implementationTasks: 'status=in.(todo,in_progress,blocked)',
    documents: 'status=in.(draft,pending,rejected)',
    measurements: 'status=in.(draft,in_review,contested)',
    bulletins: 'status=in.(draft)'
  };

  async function rows(current, table, filters = [], select = '*') {
    const params = [`organization_id=eq.${q(current.organization.id)}`, ...filters, `select=${select}`];
    return supabase.table(`${table}?${params.join('&')}`, { token: current.token });
  }

  async function scopeFilters(current, table) {
    const role = current.role;
    if (role === 'consultant' || role === 'project_manager') {
      if (['implementations', 'implementationTasks'].includes(table)) return ['responsible_user_id=eq.' + q(current.user.id)];
      if (table === 'projectTasks') return ['responsible_user_id=eq.' + q(current.user.id)];
      if (table === 'projects') return ['responsible_user_id=eq.' + q(current.user.id)];
      if (table === 'events') return ['responsible_user_id=eq.' + q(current.user.id)];
    }
    if (role === 'client_viewer' || role === 'viewer') {
      const memberships = await rows(current, 'customer_portal_members', [`user_id=eq.${q(current.user.id)}`, 'status=eq.active'], 'customer_id');
      const ids = memberships.map((item) => item.customer_id).filter(Boolean);
      if (table === 'implementationDocuments') {
        if (!ids.length) return ['implementation_id=is.null'];
        const implementations = await rows(current, 'implementations', [`customer_id=in.(${ids.map(q).join(',')})`, 'status=neq.cancelled'], 'id');
        const implementationIds = implementations.map((item) => item.id).filter(Boolean);
        return implementationIds.length ? [`implementation_id=in.(${implementationIds.map(q).join(',')})`] : ['implementation_id=is.null'];
      }
      const column = table === 'customers' ? 'id' : 'customer_id';
      return ids.length ? [`${column}=in.(${ids.map(q).join(',')})`] : [`${column}=is.null`];
    }
    return [];
  }

  return {
    'GET /api/dashboard/summary': async (req, res) => {
      const current = await requireAuth(req, res); if (!current) return;
      const organization = await requireOrganization(current, res); if (!organization) return;
      const allowed = new Set(permissions[current.role] || []);
      try {
        const result = {};
        const get = async (key, table, filters = [], select = '*') => {
          if (!allowed.has(key.permission)) return;
          const scope = await scopeFilters(current, key.table || table);
          result[key.name] = await rows(current, table, [...filters, ...scope], select);
        };
        await get({ name: 'customers', permission: 'crm.customers.read', table: 'customers' }, 'customers', ['status=eq.active'], 'id,status');
        await get({ name: 'users', permission: 'members.manage', table: 'organization_members' }, 'organization_members', ['status=eq.active'], 'user_id,status');
        await get({ name: 'standards', permission: 'standards.read', table: 'standards' }, 'standards', ['status=eq.active'], 'id,status');
        await get({ name: 'contracts', permission: 'contracts.read', table: 'contracts' }, 'contracts', [activeStatuses.contracts], 'id,status,customer_id');
        await get({ name: 'projects', permission: 'projects.read', table: 'projects' }, 'projects', [activeStatuses.projects], 'id,status,customer_id,responsible_user_id,progress');
        await get({ name: 'implementations', permission: 'implementations.read', table: 'implementations' }, 'implementations', [activeStatuses.implementations], 'id,status,customer_id,responsible_user_id,progress');
        await get({ name: 'projectTasks', permission: 'projects.read', table: 'project_tasks' }, 'project_tasks', [activeStatuses.projectTasks], 'id,status,due_date,responsible_user_id');
        await get({ name: 'implementationTasks', permission: 'implementations.read', table: 'implementation_tasks' }, 'implementation_tasks', [activeStatuses.implementationTasks], 'id,status,due_date,responsible_user_id');
        await get({ name: 'documents', permission: 'documents.read', table: 'documents' }, 'documents', [activeStatuses.documents], 'id,status,customer_id,updated_at');
        await get({ name: 'implementationDocuments', permission: 'implementations.read', table: 'implementationDocuments' }, 'implementation_documents', ['status=in.(pending,rejected,submitted,under_review)'], 'id,status,implementation_id,due_date');
        await get({ name: 'measurements', permission: 'measurements.read', table: 'measurement_competencies' }, 'measurement_competencies', [activeStatuses.measurements], 'id,status,customer_id,competence_month');
        await get({ name: 'bulletins', permission: 'measurements.read', table: 'measurement_bulletins' }, 'measurement_bulletins', [activeStatuses.bulletins], 'id,status');
        await get({ name: 'services', permission: 'catalog.services.read', table: 'services' }, 'services', ['status=eq.active'], 'id,status');
        await get({ name: 'events', permission: 'agenda.read', table: 'calendar_events' }, 'calendar_events', ['status=not.in.(cancelled,archived)'], 'id,status,starts_at');
        const leads = allowed.has('crm.leads.read') ? await rows(current, 'leads', ['status=neq.archived'], 'id,status,stage,next_follow_up,assigned_to') : [];
        result.leads = leads;
        result.followUpsOverdue = leads.filter((lead) => lead.next_follow_up && new Date(lead.next_follow_up).getTime() < Date.now());
        result.leadsByStage = leads.reduce((acc, lead) => { const stage = lead.stage || 'sem_etapa'; acc[stage] = (acc[stage] || 0) + 1; return acc; }, {});
        const now = new Date().toISOString().slice(0, 10);
        const overdue = (rowsValue) => rowsValue.filter((item) => item.due_date && item.due_date < now);
        result.overdueTasks = [...overdue(result.projectTasks || []), ...overdue(result.implementationTasks || [])];
        result.scope = { organizationId: organization.id, role: current.role, source: 'Supabase autorizado', generatedAt: new Date().toISOString() };
        return json(res, 200, result);
      } catch (cause) { return failure(res, cause); }
    }
  };
}

export { createDashboardRoutes };
