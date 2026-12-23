(() => {
  const $ = selector => document.querySelector(selector);
  const notice = $('#notice'), startButton = $('#startLive'), stopButton = $('#stopLive'), state = $('#liveState'), transcript = $('#liveTranscript');
  let peer = null, dataChannel = null, audioContext = null, streams = [], committed = '', partialByItem = new Map(), sessionStartedAt = null;
  let apiConfigured = false, browserRecognition = null, browserFallback = false;

  function setNotice(message, type = 'error') { notice.textContent = message; notice.className = `notice ${type}`; notice.hidden = false; }
  function setState(message, active = false) { state.classList.toggle('recording', active); state.querySelector('span').textContent = message; }
  function renderTranscript(partial = '') { transcript.replaceChildren(); if (!committed && !partial) { const empty = document.createElement('span'); empty.className = 'transcript-placeholder'; empty.textContent = 'O texto reconhecido vai aparecer aqui.'; transcript.append(empty); return; } transcript.append(document.createTextNode(committed)); if (partial) { const current = document.createElement('span'); current.className = 'partial-transcript'; current.textContent = partial; transcript.append(current); } transcript.scrollTop = transcript.scrollHeight; }
  function startBrowserFallback(mode) {
    if (mode === 'both') { setNotice('Sem OpenAI, o reconhecimento nativo só aceita o microfone. Para transcrever o áudio da aba/tela, ative OpenAI Realtime e configure a chave.'); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setNotice('Este navegador não oferece reconhecimento de fala. Tente Chrome ou Edge, ou ative OpenAI Realtime.'); return; }
    const recognition = new Recognition();
    const selected = $('#language').value;
    const locale = { pt: 'pt-BR', en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', ja: 'ja-JP' };
    recognition.lang = locale[selected] || navigator.language || 'pt-BR';
    recognition.continuous = true; recognition.interimResults = true; recognition.maxAlternatives = 1;
    browserRecognition = recognition; browserFallback = true; sessionStartedAt = Date.now(); committed = ''; renderTranscript();
    recognition.onresult = event => {
      let partial = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index], text = result[0]?.transcript || '';
        if (result.isFinal) committed += `${committed ? '\n' : ''}${text.trim()}`; else partial += text;
      }
      renderTranscript(partial);
    };
    recognition.onerror = event => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      setNotice(`O reconhecimento do navegador parou: ${event.error}.`);
      stopCapture(false);
    };
    recognition.onend = () => {
      if (browserFallback) { try { recognition.start(); } catch { /* A próxima finalização pode tentar novamente. */ } }
    };
    try {
      recognition.start();
      stopButton.disabled = false; startButton.disabled = true;
      setState('Reconhecimento do navegador · só microfone', true);
      setNotice('OpenAI está desligada. O reconhecimento do navegador pode depender de um serviço online e varia por navegador.', 'success');
      $('#privacyNote').textContent = 'Modo navegador: o áudio não passa pela API OpenAI. O navegador pode usar seu próprio serviço de reconhecimento. Só o microfone é aceito neste modo.';
    } catch (error) { browserFallback = false; browserRecognition = null; setNotice(error.message || 'Não foi possível iniciar o reconhecimento do navegador.'); }
  }
  function onRealtimeEvent(event) {
    if (event.type === 'conversation.item.input_audio_transcription.delta') {
      partialByItem.set(event.item_id, (partialByItem.get(event.item_id) || '') + (event.delta || ''));
      renderTranscript([...partialByItem.values()].join(' '));
    } else if (event.type === 'conversation.item.input_audio_transcription.completed') {
      const finalText = (event.transcript || '').trim();
      partialByItem.delete(event.item_id);
      if (finalText) committed += `${committed ? '\n' : ''}${finalText}`;
      renderTranscript([...partialByItem.values()].join(' '));
    } else if (event.type === 'error') {
      setNotice(event.error?.message || 'A sessão de transcrição encontrou um erro.');
      stopCapture(false);
    }
  }
  async function captureStreams(mode) {
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    streams.push(microphone);
    const inputs = [microphone];
    if (mode === 'both') {
      const shared = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true, systemAudio: 'include' });
      streams.push(shared);
      shared.getVideoTracks().forEach(track => { track.enabled = false; });
      if (!shared.getAudioTracks().length) throw new Error('O compartilhamento não trouxe áudio. Escolha uma aba com áudio e marque “Compartilhar áudio” no navegador.');
      inputs.push(new MediaStream(shared.getAudioTracks()));
    }
    audioContext = new AudioContext();
    if (audioContext.state === 'suspended') await audioContext.resume();
    const destination = audioContext.createMediaStreamDestination();
    inputs.forEach(stream => audioContext.createMediaStreamSource(stream).connect(destination));
    return destination.stream;
  }
  async function startCapture() {
    if (!navigator.mediaDevices) return setNotice('Este navegador não oferece captura ao vivo. Use Chrome ou Edge em localhost.');
    startButton.disabled = true; notice.hidden = true; committed = ''; partialByItem.clear(); renderTranscript(); setState('Solicitando permissões…');
    const mode = document.querySelector('input[name="captureMode"]:checked').value;
    if (!$('#useOpenAI').checked) { startBrowserFallback(mode); if (!browserFallback) startButton.disabled = false; return; }
    if (!apiConfigured) { startButton.disabled = false; setNotice('OpenAI Realtime não está configurada. Desmarque essa opção para usar o reconhecimento do navegador.'); return; }
    if (!navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) { startButton.disabled = false; return setNotice('Este navegador não oferece conexão de áudio ao vivo necessária para OpenAI Realtime.'); }
    try {
      const media = await captureStreams(mode);
      const session = await VoxFlowApi.createLiveSession($('#language').value);
      peer = new RTCPeerConnection();
      peer.addTrack(media.getAudioTracks()[0], media);
      dataChannel = peer.createDataChannel('oai-events');
      dataChannel.addEventListener('message', message => { try { onRealtimeEvent(JSON.parse(message.data)); } catch { /* Ignore eventos não JSON. */ } });
      peer.addEventListener('connectionstatechange', () => {
        if (peer?.connectionState === 'connected') setState(mode === 'both' ? 'Captando microfone e áudio compartilhado' : 'Captando microfone', true);
        if (peer?.connectionState === 'failed') { setNotice('A conexão de áudio caiu. Encerre a captura e tente iniciar novamente.'); stopCapture(false); }
      });
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await new Promise((resolve, reject) => {
        if (peer.iceGatheringState === 'complete') return resolve();
        const timer = setTimeout(() => reject(new Error('A conexão de áudio demorou demais para iniciar.')), 12000);
        peer.addEventListener('icegatheringstatechange', () => { if (peer?.iceGatheringState === 'complete') { clearTimeout(timer); resolve(); } });
      });
      const answer = await fetch('https://api.openai.com/v1/realtime/calls', { method: 'POST', headers: { Authorization: `Bearer ${session.value}`, 'Content-Type': 'application/sdp' }, body: peer.localDescription.sdp });
      if (!answer.ok) { const details = await answer.text(); throw new Error(`O serviço de transcrição recusou a conexão (${answer.status}). ${details.slice(0, 220)}`); }
      await peer.setRemoteDescription({ type: 'answer', sdp: await answer.text() });
      sessionStartedAt = Date.now(); stopButton.disabled = false;
      $('#privacyNote').textContent = 'A sessão usa OpenAI Realtime. O áudio é enviado durante a captura; o VoxFlow guarda apenas o texto no histórico local.';
    } catch (error) {
      setNotice(error.message || 'Não foi possível iniciar a captura.');
      stopCapture(false);
    } finally { startButton.disabled = false; }
  }
  function saveTranscript() {
    if (!committed.trim()) return;
    const history = readHistory();
    history.unshift({ id: crypto.randomUUID(), name: `Captura ao vivo · ${new Date(sessionStartedAt || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, date: new Date().toISOString(), text: committed.trim(), language: $('#language').value || null });
    localStorage.setItem('voxflow_history', JSON.stringify(history.slice(0, 20)));
    renderHistory();
  }
  function stopCapture(save = true) {
    if (save) saveTranscript();
    browserFallback = false;
    if (browserRecognition) { const recognition = browserRecognition; browserRecognition = null; recognition.onend = null; try { recognition.stop(); } catch { /* A captura já pode ter sido encerrada pelo navegador. */ } }
    streams.forEach(stream => stream.getTracks().forEach(track => track.stop())); streams = [];
    if (peer) { peer.close(); peer = null; } dataChannel = null;
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; }
    stopButton.disabled = true; startButton.disabled = false; setState('Captura desligada'); sessionStartedAt = null;
  }
  function readHistory() { try { return JSON.parse(localStorage.getItem('voxflow_history') || '[]'); } catch { return []; } }
  function renderHistory() {
    const items = readHistory(), list = $('#historyList'); $('#clearHistory').hidden = !items.length;
    if (!items.length) { list.innerHTML = '<div class="empty-history"><span>◷</span><p>Suas transcrições aparecerão aqui.</p></div>'; return; }
    list.replaceChildren();
    items.forEach(item => { const row = document.createElement('div'); row.className = 'history-item'; const symbol = document.createElement('span'); symbol.className = 'audio-symbol'; symbol.textContent = '♫'; const info = document.createElement('div'); info.className = 'history-info'; const title = document.createElement('strong'); title.textContent = item.name; const meta = document.createElement('small'); meta.textContent = `${new Date(item.date).toLocaleString('pt-BR')} · ${item.text.length.toLocaleString('pt-BR')} caracteres`; info.append(title, meta); const open = document.createElement('button'); open.textContent = 'Ver texto →'; open.addEventListener('click', () => { committed = item.text; renderTranscript(); transcript.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); row.append(symbol, info, open); list.append(row); });
  }
  async function checkStatus() { try { const result = await VoxFlowApi.status(); apiConfigured = Boolean(result.transcriptionConfigured); $('#apiStatus').className = `api-status ${apiConfigured ? 'ready' : ''}`; $('#apiStatus').innerHTML = `<i></i> ${apiConfigured ? 'OpenAI opcional' : 'Modo navegador'}`; $('#useOpenAI').disabled = !apiConfigured; if (!apiConfigured) setNotice('OpenAI está desligada. O paliativo usa o reconhecimento de fala do navegador e aceita somente o microfone.', 'success'); } catch { apiConfigured = false; $('#apiStatus').className = 'api-status'; $('#apiStatus').innerHTML = '<i></i> Modo navegador'; $('#useOpenAI').disabled = true; setNotice('Backend indisponível. O reconhecimento do navegador ainda pode funcionar pelo microfone.'); } }
  startButton.addEventListener('click', startCapture); stopButton.addEventListener('click', () => stopCapture(true));
  $('#clearHistory').addEventListener('click', () => { localStorage.removeItem('voxflow_history'); renderHistory(); });
  $('.theme-button').addEventListener('click', () => { document.body.classList.toggle('light'); localStorage.setItem('voxflow_theme', document.body.classList.contains('light') ? 'light' : 'dark'); });
  if (localStorage.getItem('voxflow_theme') === 'light') document.body.classList.add('light');
  renderHistory(); checkStatus();
})();
