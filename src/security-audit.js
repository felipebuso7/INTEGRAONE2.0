const labels = {
  active_organization_changed:'Usuário trocou de empresa',
  organization_created:'Empresa criada',
  organization_branding_updated:'Identidade visual alterada',
  password_changed:'Senha alterada',
  member_added:'Usuário associado',
  member_role_changed:'Perfil do usuário alterado',
  member_status_changed:'Status do usuário alterado',
  lead_converted_to_customer:'Lead convertido em cliente',
  gi_owner_provisioned:'Administrador global cadastrado',
  login_succeeded:'Usuário entrou no sistema',
  login_failed:'Falha de autenticação',
  session_revoked:'Sessão encerrada'
};

export function createAuditHandler({supabase,requireAuth,requireOrganization,error,failure,json,requestId}) {
  return async (req,res) => {
    const current=await requireAuth(req,res);
    if(!current)return;
    if(!['admin','manager','auditor'].includes(current.role))return error(res,403,'Seu perfil não pode consultar a auditoria interna.',requestId());
    const organization=await requireOrganization(current,res);
    if(!organization)return;
    const query=new URL(req.url,'http://localhost').searchParams;
    const data=Object.fromEntries(['from','to','event','category','severity','resource','outcome','origin','user','role','search','order']
      .map(key=>[key,(query.get(key)||'').trim().slice(0,120)]));
    const dates=['from','to'];
    if(dates.some(key=>data[key]&&(!/^\d{4}-\d{2}-\d{2}$/.test(data[key])||Number.isNaN(Date.parse(data[key]))))||
       (data.from&&data.to&&data.from>data.to))return error(res,400,'Informe um período válido.',requestId());
    if(query.has('organization')&&query.get('organization')!==organization.id)return error(res,403,'Selecione a empresa autorizada no cabeçalho.',requestId());
    const page=Number(query.get('page')||1);
    if(!Number.isSafeInteger(page)||page<1||page>100000)return error(res,400,'Página inválida.',requestId());
    try{
      const result=await supabase.rpc('read_security_audit',{filters:{...data,page}},current.token);
      const events=result.events.map(event=>({...event,label:labels[event.event_type]||event.event_type.replaceAll('_',' ')}));
      const orgLabel=organization.name||organization.legal_name||'Empresa ativa';
      return json(res,200,{...result,events,organization:orgLabel});
    }catch(cause){
      if(cause.details?.code==='42501')return error(res,403,'Acesso à auditoria indisponível para este perfil.',requestId());
      if(cause.details?.code==='PGRST202')return error(res,503,'A atualização do banco de auditoria ainda não foi aplicada.',requestId());
      return failure(res,cause);
    }
  };
}
