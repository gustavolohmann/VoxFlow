(() => {
  const configuredBase = new URLSearchParams(location.search).get('api');
  const baseUrl = (configuredBase || localStorage.getItem('voxflow_api_url') || `${location.origin}/api/v1`).replace(/\/$/, '');
  async function request(path, options = {}) {
    let response;
    try { response = await fetch(`${baseUrl}${path}`, { ...options, signal: AbortSignal.timeout(130000) }); }
    catch { const wrapped = new Error('Não foi possível conectar à API. Confira se o backend está ativo e tente novamente.'); wrapped.code = 'NETWORK_ERROR'; throw wrapped; }
    const payload = await response.json().catch(() => null);
    if (!payload) throw new Error('A API retornou uma resposta inválida.');
    if (!response.ok) { const error = new Error(payload.error?.message || 'Não foi possível concluir a solicitação.'); error.code = payload.error?.code; error.status = response.status; throw error; }
    return payload.data;
  }
  window.VoxFlowApi = {
    status: () => request('/status'),
    createLiveSession: language => request('/realtime/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language }) })
  };
})();
