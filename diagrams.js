// Mini-diagramas SVG didaticos de memorizacao visual exibidos no verso do flashcard
window.STUDY_DIAGRAMS = {
  uml_diagram: {
    title: "Mapa Visual UML — Setas & Losangos que mais caem",
    svg: `<svg viewBox="0 0 560 150" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="10" width="260" height="60" rx="10" fill="rgba(37,99,235,0.14)" stroke="#38bdf8"/>
      <text x="138" y="29" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">&lt;&lt;include&gt;&gt; (OBRIGATÓRIO)</text>
      <rect x="20" y="38" width="76" height="24" rx="12" fill="#1e3a8a"/><text x="58" y="54" text-anchor="middle" fill="#fff" font-size="10">Caso Base</text>
      <line x1="98" y1="50" x2="174" y2="50" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5,3"/>
      <polygon points="178,50 169,45 169,55" fill="#38bdf8"/>
      <rect x="180" y="38" width="76" height="24" rx="12" fill="#0369a1"/><text x="218" y="54" text-anchor="middle" fill="#fff" font-size="10">Incluído</text>

      <rect x="292" y="10" width="260" height="60" rx="10" fill="rgba(168,85,247,0.14)" stroke="#c084fc"/>
      <text x="422" y="29" text-anchor="middle" fill="#c084fc" font-size="11" font-weight="700">&lt;&lt;extend&gt;&gt; (OPCIONAL)</text>
      <rect x="304" y="38" width="76" height="24" rx="12" fill="#581c87"/><text x="342" y="54" text-anchor="middle" fill="#fff" font-size="10">Caso Base</text>
      <line x1="386" y1="50" x2="462" y2="50" stroke="#c084fc" stroke-width="2" stroke-dasharray="5,3"/>
      <polygon points="382,50 391,45 391,55" fill="#c084fc"/>
      <rect x="464" y="38" width="76" height="24" rx="12" fill="#7e22ce"/><text x="502" y="54" text-anchor="middle" fill="#fff" font-size="10">Extensão</text>

      <rect x="8" y="82" width="544" height="58" rx="10" fill="rgba(16,185,129,0.10)" stroke="#34d399"/>
      <text x="280" y="102" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">DIAGRAMA DE CLASSES: Losango SEMPRE no TODO</text>
      <text x="148" y="125" text-anchor="middle" fill="#e2e8f0" font-size="11">◇ Agregação = Losango VAZIO (parte sobrevive)</text>
      <text x="415" y="125" text-anchor="middle" fill="#e2e8f0" font-size="11">◆ Composição = Losango CHEIO (destruição junta)</text>
    </svg>`
  },
  sql_joins: {
    title: "Mapa Visual SQL — JOINs, WHERE vs HAVING e Normalização",
    svg: `<svg viewBox="0 0 560 140" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(20,14)">
        <circle cx="48" cy="48" r="34" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/>
        <circle cx="84" cy="48" r="34" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2"/>
        <text x="66" y="104" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-weight="700">INNER JOIN (Interseção)</text>
      </g>
      <g transform="translate(190,14)">
        <circle cx="48" cy="48" r="34" fill="rgba(16,185,129,0.45)" stroke="#34d399" stroke-width="2"/>
        <circle cx="84" cy="48" r="34" fill="rgba(16,185,129,0.10)" stroke="#34d399" stroke-width="2"/>
        <text x="66" y="104" text-anchor="middle" fill="#34d399" font-size="10.5" font-weight="700">LEFT JOIN (Tudo à Esq.)</text>
      </g>
      <rect x="348" y="16" width="200" height="106" rx="10" fill="rgba(245,158,11,0.12)" stroke="#fbbf24"/>
      <text x="448" y="38" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">REGRAS DE OURO SQL</text>
      <text x="360" y="58" fill="#e2e8f0" font-size="10">• WHERE = linhas | HAVING = grupos</text>
      <text x="360" y="75" fill="#e2e8f0" font-size="10">• 1FN Atômico | 2FN Parcial | 3FN Trans.</text>
      <text x="360" y="92" fill="#e2e8f0" font-size="10">• COUNT(*) conta NULL; COUNT(c) não</text>
      <text x="360" y="109" fill="#e2e8f0" font-size="10">• UNION (únicos) vs UNION ALL (tudo)</text>
    </svg>`
  },
  sql_acid: {
    title: "Propriedades ACID em Transações de Banco de Dados",
    svg: `<svg viewBox="0 0 560 115" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="14" width="128" height="88" rx="10" fill="rgba(239,68,68,0.15)" stroke="#f87171"/>
      <text x="74" y="42" text-anchor="middle" fill="#f87171" font-size="18" font-weight="800">A</text>
      <text x="74" y="62" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">Atomicidade</text>
      <text x="74" y="82" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Tudo ou nada</text>

      <rect x="148" y="14" width="128" height="88" rx="10" fill="rgba(59,130,246,0.15)" stroke="#60a5fa"/>
      <text x="212" y="42" text-anchor="middle" fill="#60a5fa" font-size="18" font-weight="800">C</text>
      <text x="212" y="62" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">Consistência</text>
      <text x="212" y="82" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Regras válidas</text>

      <rect x="286" y="14" width="128" height="88" rx="10" fill="rgba(245,158,11,0.15)" stroke="#fbbf24"/>
      <text x="350" y="42" text-anchor="middle" fill="#fbbf24" font-size="18" font-weight="800">I</text>
      <text x="350" y="62" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">Isolamento</text>
      <text x="350" y="82" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Sem interferência</text>

      <rect x="424" y="14" width="128" height="88" rx="10" fill="rgba(16,185,129,0.15)" stroke="#34d399"/>
      <text x="488" y="42" text-anchor="middle" fill="#34d399" font-size="18" font-weight="800">D</text>
      <text x="488" y="62" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">Durabilidade</text>
      <text x="488" y="82" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Persiste pós-COMMIT</text>
    </svg>`
  },
  backup_types: {
    title: "Restauração de Backup — Full vs Diferencial vs Incremental",
    svg: `<svg viewBox="0 0 560 120" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="12" width="170" height="96" rx="10" fill="rgba(59,130,246,0.14)" stroke="#60a5fa"/>
      <text x="95" y="34" text-anchor="middle" fill="#60a5fa" font-size="12" font-weight="700">FULL (Completo)</text>
      <text x="95" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Gravação: Mais lenta</text>
      <text x="95" y="74" text-anchor="middle" fill="#34d399" font-size="10" font-weight="700">Restaura: Só 1 arquivo</text>
      <text x="95" y="94" text-anchor="middle" fill="#94a3b8" font-size="9.5">Regra 3-2-1</text>

      <rect x="195" y="12" width="170" height="96" rx="10" fill="rgba(245,158,11,0.14)" stroke="#fbbf24"/>
      <text x="280" y="34" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="700">DIFERENCIAL</text>
      <text x="280" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Desde último FULL</text>
      <text x="280" y="74" text-anchor="middle" fill="#34d399" font-size="10" font-weight="700">Restaura: FULL + Últ. Dif</text>
      <text x="280" y="94" text-anchor="middle" fill="#94a3b8" font-size="9.5">Apenas 2 etapas</text>

      <rect x="380" y="12" width="170" height="96" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="465" y="34" text-anchor="middle" fill="#34d399" font-size="12" font-weight="700">INCREMENTAL</text>
      <text x="465" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Gravação: + rápida</text>
      <text x="465" y="74" text-anchor="middle" fill="#f87171" font-size="10" font-weight="700">Restaura: FULL + TODOS</text>
      <text x="465" y="94" text-anchor="middle" fill="#94a3b8" font-size="9.5">Cadeia completa</text>
    </svg>`
  },
  ports: {
    title: "Portas TCP/UDP Campeãs da AVANÇASP",
    svg: `<svg viewBox="0 0 560 116" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="10" width="102" height="44" rx="8" fill="rgba(56,189,248,0.15)" stroke="#38bdf8"/><text x="59" y="29" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">FTP 20/21</text><text x="59" y="45" text-anchor="middle" fill="#cbd5e1" font-size="9">Arquivos</text>
      <rect x="118" y="10" width="102" height="44" rx="8" fill="rgba(16,185,129,0.15)" stroke="#34d399"/><text x="169" y="29" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">SSH 22</text><text x="169" y="45" text-anchor="middle" fill="#cbd5e1" font-size="9">Seguro (Telnet 23)</text>
      <rect x="228" y="10" width="102" height="44" rx="8" fill="rgba(245,158,11,0.15)" stroke="#fbbf24"/><text x="279" y="29" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">SMTP 25</text><text x="279" y="45" text-anchor="middle" fill="#cbd5e1" font-size="9">Envio E-mail</text>
      <rect x="338" y="10" width="102" height="44" rx="8" fill="rgba(168,85,247,0.15)" stroke="#c084fc"/><text x="389" y="29" text-anchor="middle" fill="#c084fc" font-size="11" font-weight="700">DNS 53</text><text x="389" y="45" text-anchor="middle" fill="#cbd5e1" font-size="9">Nome → IP</text>
      <rect x="448" y="10" width="104" height="44" rx="8" fill="rgba(239,68,68,0.15)" stroke="#f87171"/><text x="500" y="29" text-anchor="middle" fill="#f87171" font-size="11" font-weight="700">DHCP 67/68</text><text x="500" y="45" text-anchor="middle" fill="#cbd5e1" font-size="9">IP Automático</text>

      <rect x="8" y="62" width="130" height="44" rx="8" fill="rgba(59,130,246,0.15)" stroke="#60a5fa"/><text x="73" y="81" text-anchor="middle" fill="#60a5fa" font-size="11" font-weight="700">HTTP 80 / HTTPS 443</text><text x="73" y="97" text-anchor="middle" fill="#cbd5e1" font-size="9">Web / Web TLS</text>
      <rect x="148" y="62" width="130" height="44" rx="8" fill="rgba(245,158,11,0.15)" stroke="#fbbf24"/><text x="213" y="81" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">POP3 110 / IMAP 143</text><text x="213" y="97" text-anchor="middle" fill="#cbd5e1" font-size="9">Receber E-mail</text>
      <rect x="288" y="62" width="128" height="44" rx="8" fill="rgba(16,185,129,0.15)" stroke="#34d399"/><text x="352" y="81" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">SNMP 161/162</text><text x="352" y="97" text-anchor="middle" fill="#cbd5e1" font-size="9">Gerência de Rede</text>
      <rect x="426" y="62" width="126" height="44" rx="8" fill="rgba(56,189,248,0.15)" stroke="#38bdf8"/><text x="489" y="81" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">TCP Handshake</text><text x="489" y="97" text-anchor="middle" fill="#cbd5e1" font-size="9">SYN → SYN-ACK → ACK</text>
    </svg>`
  },
  osi_layers: {
    title: "Camadas OSI / TCP-IP e Equipamentos",
    svg: `<svg viewBox="0 0 560 112" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="12" width="128" height="88" rx="10" fill="rgba(100,116,139,0.22)" stroke="#94a3b8"/>
      <text x="74" y="34" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">L1 — FÍSICA</text>
      <text x="74" y="56" text-anchor="middle" fill="#cbd5e1" font-size="10">Hub · Repetidor</text>
      <text x="74" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">Bits / Cabos</text>

      <rect x="148" y="12" width="128" height="88" rx="10" fill="rgba(56,189,248,0.15)" stroke="#38bdf8"/>
      <text x="212" y="34" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">L2 — ENLACE</text>
      <text x="212" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Switch · VLAN 802.1Q</text>
      <text x="212" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">MAC / Quadros</text>

      <rect x="286" y="12" width="128" height="88" rx="10" fill="rgba(16,185,129,0.15)" stroke="#34d399"/>
      <text x="350" y="34" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">L3 — REDE</text>
      <text x="350" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Roteador · IP · ICMP</text>
      <text x="350" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">ARP (IP→MAC)</text>

      <rect x="424" y="12" width="128" height="88" rx="10" fill="rgba(168,85,247,0.15)" stroke="#c084fc"/>
      <text x="488" y="34" text-anchor="middle" fill="#c084fc" font-size="11" font-weight="700">L4 — TRANSP.</text>
      <text x="488" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">TCP (confiável)</text>
      <text x="488" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">UDP (rápido)</text>
    </svg>`
  },
  cloud_models: {
    title: "Escadinha da Nuvem (NIST): O que VOCÊ gerencia",
    svg: `<svg viewBox="0 0 560 118" xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="12" width="168" height="94" rx="10" fill="rgba(59,130,246,0.15)" stroke="#60a5fa"/>
      <text x="96" y="34" text-anchor="middle" fill="#60a5fa" font-size="13" font-weight="800">IaaS</text>
      <text x="96" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Cliente: SO + App + Dados</text>
      <text x="96" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">Provedor: Infra / VMs</text>
      <text x="96" y="94" text-anchor="middle" fill="#38bdf8" font-size="9">Ex.: EC2, Azure VMs</text>

      <rect x="196" y="12" width="168" height="94" rx="10" fill="rgba(16,185,129,0.15)" stroke="#34d399"/>
      <text x="280" y="34" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">PaaS</text>
      <text x="280" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Cliente: App + Dados</text>
      <text x="280" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">Provedor: Infra + SO + Runtime</text>
      <text x="280" y="94" text-anchor="middle" fill="#34d399" font-size="9">Ex.: App Engine, App Service</text>

      <rect x="380" y="12" width="168" height="94" rx="10" fill="rgba(168,85,247,0.15)" stroke="#c084fc"/>
      <text x="464" y="34" text-anchor="middle" fill="#c084fc" font-size="13" font-weight="800">SaaS</text>
      <text x="464" y="56" text-anchor="middle" fill="#e2e8f0" font-size="10">Cliente: Só usa + Dados</text>
      <text x="464" y="76" text-anchor="middle" fill="#94a3b8" font-size="9.5">Provedor: Tudo gerenciado</text>
      <text x="464" y="94" text-anchor="middle" fill="#c084fc" font-size="9">Ex.: M365, Google Workspace</text>
    </svg>`
  },
  docker_vs_vm: {
    title: "Containers (Docker) vs Máquinas Virtuais (VMs)",
    svg: `<svg viewBox="0 0 560 116" xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="10" width="260" height="96" rx="10" fill="rgba(245,158,11,0.12)" stroke="#fbbf24"/>
      <text x="142" y="30" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="700">MÁQUINA VIRTUAL (VM)</text>
      <text x="142" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10">App + Bins + GUEST OS COMPLETO</text>
      <text x="142" y="70" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Hypervisor (Tipo 1 Bare-metal / Tipo 2 Hosted)</text>
      <text x="142" y="90" text-anchor="middle" fill="#94a3b8" font-size="9.5">Mais pesada · Isolamento de kernel próprio</text>

      <rect x="288" y="10" width="260" height="96" rx="10" fill="rgba(56,189,248,0.14)" stroke="#38bdf8"/>
      <text x="418" y="30" text-anchor="middle" fill="#38bdf8" font-size="11.5" font-weight="700">CONTAINER (DOCKER / K8s)</text>
      <text x="418" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10">App + Bins (Compartilha KERNEL do Host)</text>
      <text x="418" y="70" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Dockerfile → Imagem (Classe) → Container (Objeto)</text>
      <text x="418" y="90" text-anchor="middle" fill="#34d399" font-size="9.5">Ultraleve · Sobe em segundos · K8s orquestra</text>
    </svg>`
  },
  lgpd_roles: {
    title: "LGPD (Lei 13.709/2018) — Figuras e Pegadinhas no Poder Público",
    svg: `<svg viewBox="0 0 560 118" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="12" width="170" height="54" rx="8" fill="rgba(59,130,246,0.16)" stroke="#60a5fa"/>
      <text x="95" y="32" text-anchor="middle" fill="#60a5fa" font-size="11" font-weight="700">CONTROLADOR</text>
      <text x="95" y="50" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Toma as DECISÕES (Prefeitura)</text>

      <rect x="195" y="12" width="170" height="54" rx="8" fill="rgba(16,185,129,0.16)" stroke="#34d399"/>
      <text x="280" y="32" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">OPERADOR</text>
      <text x="280" y="50" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Trata EM NOME do controlador</text>

      <rect x="380" y="12" width="170" height="54" rx="8" fill="rgba(168,85,247,0.16)" stroke="#c084fc"/>
      <text x="465" y="32" text-anchor="middle" fill="#c084fc" font-size="11" font-weight="700">ENCARREGADO (DPO)</text>
      <text x="465" y="50" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Canal: Titular ↔ ANPD (Obrigatório!)</text>

      <rect x="10" y="74" width="540" height="34" rx="8" fill="rgba(239,68,68,0.14)" stroke="#f87171"/>
      <text x="280" y="95" text-anchor="middle" fill="#fca5a5" font-size="10" font-weight="700">PEGADINHA: CPF NÃO é dado sensível! | Poder Público NÃO leva multa pecuniária da ANPD (art. 52 §3º)!</text>
    </svg>`
  },
  security_cid: {
    title: "Segurança da Informação — CID, Assinatura Digital e RPO/RTO",
    svg: `<svg viewBox="0 0 560 116" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="96" rx="10" fill="rgba(56,189,248,0.13)" stroke="#38bdf8"/>
      <text x="142" y="30" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">ASSINATURA DIGITAL (Chave PRIVADA)</text>
      <text x="142" y="50" text-anchor="middle" fill="#34d399" font-size="10">✓ Autenticidade · ✓ Integridade · ✓ Não Repúdio</text>
      <text x="142" y="70" text-anchor="middle" fill="#f87171" font-size="10.5" font-weight="700">✗ NÃO GARANTE CONFIDENCIALIDADE!</text>
      <text x="142" y="90" text-anchor="middle" fill="#94a3b8" font-size="9.5">Certificado X.509 contém a CHAVE PÚBLICA</text>

      <rect x="286" y="10" width="264" height="96" rx="10" fill="rgba(245,158,11,0.13)" stroke="#fbbf24"/>
      <text x="418" y="30" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">PERÍMETRO &amp; CONTINUIDADE</text>
      <text x="418" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">IDS = Detecta (avisa) | IPS = Previne (bloqueia)</text>
      <text x="418" y="70" text-anchor="middle" fill="#e2e8f0" font-size="10">RPO = Perda de dados | RTO = Tempo fora do ar</text>
      <text x="418" y="90" text-anchor="middle" fill="#94a3b8" font-size="9.5">MFA = Categorias distintas (Saber + Ter + Ser)</text>
    </svg>`
  },
  itil_incident: {
    title: "ITIL 4 — Incidente vs Problema e Escada de Acordos",
    svg: `<svg viewBox="0 0 560 112" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="92" rx="10" fill="rgba(16,185,129,0.13)" stroke="#34d399"/>
      <text x="142" y="31" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">INCIDENTE vs PROBLEMA</text>
      <text x="142" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10">Incidente → Restaurar o serviço RÁPIDO</text>
      <text x="142" y="70" text-anchor="middle" fill="#e2e8f0" font-size="10">Problema → Investigar CAUSA-RAIZ</text>
      <text x="142" y="88" text-anchor="middle" fill="#94a3b8" font-size="9.5">Mudança Padrão = baixo risco + pré-autorizada</text>

      <rect x="286" y="10" width="264" height="92" rx="10" fill="rgba(59,130,246,0.13)" stroke="#60a5fa"/>
      <text x="418" y="31" text-anchor="middle" fill="#60a5fa" font-size="11" font-weight="700">ACORDOS DE SERVIÇO</text>
      <text x="418" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10">SLA: Cliente ↔ TI</text>
      <text x="418" y="70" text-anchor="middle" fill="#e2e8f0" font-size="10">OLA: Equipe de TI ↔ Equipe de TI</text>
      <text x="418" y="88" text-anchor="middle" fill="#e2e8f0" font-size="10">UC: TI ↔ Fornecedor Externo</text>
    </svg>`
  },
  cobit_domains: {
    title: "COBIT (Governança vs Gestão) & Matriz RACI",
    svg: `<svg viewBox="0 0 560 112" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="92" rx="10" fill="rgba(168,85,247,0.14)" stroke="#c084fc"/>
      <text x="142" y="31" text-anchor="middle" fill="#c084fc" font-size="11" font-weight="700">5 DOMÍNIOS DO COBIT</text>
      <text x="142" y="54" text-anchor="middle" fill="#fde047" font-size="10.5" font-weight="700">Governança (1): EDM</text>
      <text x="142" y="74" text-anchor="middle" fill="#e2e8f0" font-size="10.5">Gestão (4): APO · BAI · DSS · MEA</text>
      <text x="142" y="92" text-anchor="middle" fill="#94a3b8" font-size="9">PDTI = Alinhamento Estratégico TI ↔ Negócio</text>

      <rect x="286" y="10" width="264" height="92" rx="10" fill="rgba(56,189,248,0.14)" stroke="#38bdf8"/>
      <text x="418" y="31" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">MATRIZ RACI &amp; PROJETOS</text>
      <text x="418" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10">R = Executa | A = Aprova (APENAS 1 "A"!)</text>
      <text x="418" y="70" text-anchor="middle" fill="#e2e8f0" font-size="10">C = Consultado | I = Informado</text>
      <text x="418" y="88" text-anchor="middle" fill="#94a3b8" font-size="9.5">Caminho Crítico = + longo, folga ZERO</text>
    </svg>`
  },
  logic_table: {
    title: "Regras de Ouro de Lógica Proposicional (AVANÇASP)",
    svg: `<svg viewBox="0 0 560 112" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="92" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="142" y="30" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">CONDICIONAL (P → Q)</text>
      <text x="142" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10.5">Negação (MANÉ): P ∧ ¬Q</text>
      <text x="142" y="70" text-anchor="middle" fill="#e2e8f0" font-size="10.5">Equiv. 1 (Contrapositiva): ¬Q → ¬P</text>
      <text x="142" y="88" text-anchor="middle" fill="#e2e8f0" font-size="10.5">Equiv. 2 (Disjuntiva): ¬P ∨ Q</text>

      <rect x="286" y="10" width="264" height="92" rx="10" fill="rgba(245,158,11,0.14)" stroke="#fbbf24"/>
      <text x="418" y="30" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">CASOS ÚNICOS &amp; QUANTIFICADORES</text>
      <text x="418" y="52" text-anchor="middle" fill="#e2e8f0" font-size="10">E (∧): só V+V = V | OU (∨): só F+F = F</text>
      <text x="418" y="70" text-anchor="middle" fill="#e2e8f0" font-size="10">¬(TODO A é B) ≡ Algum A NÃO é B</text>
      <text x="418" y="88" text-anchor="middle" fill="#e2e8f0" font-size="10">¬(NENHUM A é B) ≡ Algum A é B</text>
    </svg>`
  },
  crase: {
    title: "Cola Visual de Crase & Regência (AVANÇASP)",
    svg: `<svg viewBox="0 0 560 108" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="88" rx="10" fill="rgba(239,68,68,0.14)" stroke="#f87171"/>
      <text x="142" y="30" text-anchor="middle" fill="#f87171" font-size="11" font-weight="700">CRASE PROIBIDA</text>
      <text x="142" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">✗ Antes de verbo / masculino / repetidas</text>
      <text x="142" y="68" text-anchor="middle" fill="#e2e8f0" font-size="10">✗ "a" singular + palavra no PLURAL</text>
      <text x="142" y="86" text-anchor="middle" fill="#e2e8f0" font-size="10">✗ Pronomes (V. Sa., todos, ela)</text>

      <rect x="286" y="10" width="264" height="88" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="418" y="30" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">FACULTATIVA: "ATÉ MINHA MARIA"</text>
      <text x="418" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">✓ Após ATÉ · Possessivo fem. sing. · Nome fem.</text>
      <text x="418" y="68" text-anchor="middle" fill="#fde047" font-size="10">OBRIGATÓRIA: Horas exatas (às 9h)</text>
      <text x="418" y="86" text-anchor="middle" fill="#cbd5e1" font-size="9.5">CUJO nunca admite artigo depois!</text>
    </svg>`
  },
  redacao_oficial: {
    title: "Redação Oficial — Manual PR (3ª Edição)",
    svg: `<svg viewBox="0 0 560 104" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="540" height="84" rx="10" fill="rgba(168,85,247,0.14)" stroke="#c084fc"/>
      <text x="280" y="31" text-anchor="middle" fill="#c084fc" font-size="11.5" font-weight="700">PADRÃO OFÍCIO &amp; PRONOMES DE TRATAMENTO</text>
      <text x="280" y="51" text-anchor="middle" fill="#fde047" font-size="10.5" font-weight="700">Concordância SEMPRE na 3ª PESSOA (nunca vós!)</text>
      <text x="280" y="69" text-anchor="middle" fill="#e2e8f0" font-size="10">VOSSA = com quem falo | SUA = de quem falo | Prefeito = V. Exa.</text>
      <text x="280" y="85" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Fechos: Respeitosamente (superior) · Atenciosamente (mesma/inferior)</text>
    </svg>`
  },
  linux_win: {
    title: "Linux (Permissões Octais) & Windows Server (SMB vs NTFS)",
    svg: `<svg viewBox="0 0 560 108" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="88" rx="10" fill="rgba(56,189,248,0.14)" stroke="#38bdf8"/>
      <text x="142" y="30" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">LINUX: r=4 · w=2 · x=1</text>
      <text x="142" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">chmod 750 = rwx r-x --- (Dono/Grupo/Outros)</text>
      <text x="142" y="68" text-anchor="middle" fill="#e2e8f0" font-size="10">/etc (configs) · /etc/shadow (hashes) · root=UID 0</text>
      <text x="142" y="86" text-anchor="middle" fill="#94a3b8" font-size="9.5">chmod = permissão | chown = dono</text>

      <rect x="286" y="10" width="264" height="88" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="418" y="30" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">WINDOWS SERVER &amp; AD DS</text>
      <text x="418" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">Rede (SMB + NTFS) = Vence MAIS RESTRITIVA</text>
      <text x="418" y="68" text-anchor="middle" fill="#fde047" font-size="10">DENY sempre vence ALLOW!</text>
      <text x="418" y="86" text-anchor="middle" fill="#94a3b8" font-size="9.5">AD DS = Domínio, Kerberos/LDAP, OUs e GPOs</text>
    </svg>`
  },
  concordancia_pt: {
    title: "Mapa Visual de Concordância (Anti-Erro AVANÇASP)",
    svg: `<svg viewBox="0 0 560 116" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="96" rx="10" fill="rgba(239,68,68,0.14)" stroke="#f87171"/>
      <text x="142" y="30" text-anchor="middle" fill="#f87171" font-size="11" font-weight="700">SEMPRE NO SINGULAR (Impessoais)</text>
      <text x="142" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">✓ Deve HAVER vagas (auxiliar contagiado!)</text>
      <text x="142" y="68" text-anchor="middle" fill="#e2e8f0" font-size="10">✓ FAZ dois anos · HOUVE falhas</text>
      <text x="142" y="88" text-anchor="middle" fill="#fde047" font-size="10">✓ VTI + SE: Trata-se DE / Precisa-se DE</text>

      <rect x="286" y="10" width="264" height="96" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="418" y="30" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">CONCORDAM NORMALMENTE</text>
      <text x="418" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">✓ Devem EXISTIR vagas · Alugam-se casas</text>
      <text x="418" y="68" text-anchor="middle" fill="#e2e8f0" font-size="10">✓ Anexo / Mesmo / Próprio / Quite / Obrigado</text>
      <text x="418" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Invariáveis: meio (um pouco), menos, alerta</text>
    </svg>`
  },
  sintaxe_pt: {
    title: "Mapa Visual de Sintaxe, Pontuação e Próclise",
    svg: `<svg viewBox="0 0 560 118" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="98" rx="10" fill="rgba(168,85,247,0.14)" stroke="#c084fc"/>
      <text x="142" y="30" text-anchor="middle" fill="#c084fc" font-size="11" font-weight="700">ADJUNTO vs COMPLEMENTO NOMINAL</text>
      <text x="142" y="50" text-anchor="middle" fill="#e2e8f0" font-size="10">Adjetivo/Advérbio → SEMPRE Compl. Nominal</text>
      <text x="142" y="68" text-anchor="middle" fill="#e2e8f0" font-size="10">Abstrato + AGENTE = Adjunto Adnominal</text>
      <text x="142" y="86" text-anchor="middle" fill="#fde047" font-size="10">Abstrato + PACIENTE = Compl. Nominal</text>

      <rect x="286" y="10" width="264" height="98" rx="10" fill="rgba(56,189,248,0.14)" stroke="#38bdf8"/>
      <text x="418" y="30" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">VÍRGULA &amp; PRÓCLISE</text>
      <text x="418" y="50" text-anchor="middle" fill="#f87171" font-size="10" font-weight="700">✗ NUNCA vírgula entre Sujeito e Verbo!</text>
      <text x="418" y="68" text-anchor="middle" fill="#e2e8f0" font-size="10">Adjetiva: SEM vírg. (parte) | COM (todos)</text>
      <text x="418" y="86" text-anchor="middle" fill="#34d399" font-size="10">Ontem me disse ✓ | Ontem, disse-me ✓</text>
    </svg>`
  },
  figuras_pt: {
    title: "Mapa Visual das Figuras de Linguagem (AVANÇASP)",
    svg: `<svg viewBox="0 0 560 114" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="174" height="94" rx="10" fill="rgba(56,189,248,0.14)" stroke="#38bdf8"/>
      <text x="97" y="30" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-weight="700">PALAVRAS</text>
      <text x="97" y="50" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Metáfora: comparação</text>
      <text x="97" y="68" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Metonímia: ler Machado</text>
      <text x="97" y="86" text-anchor="middle" fill="#fde047" font-size="9.5">Catacrese: pé da mesa</text>

      <rect x="193" y="10" width="174" height="94" rx="10" fill="rgba(168,85,247,0.14)" stroke="#c084fc"/>
      <text x="280" y="30" text-anchor="middle" fill="#c084fc" font-size="10.5" font-weight="700">PENSAMENTO</text>
      <text x="280" y="50" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Eufemismo: suavizar</text>
      <text x="280" y="68" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Antítese ≠ Paradoxo</text>
      <text x="280" y="86" text-anchor="middle" fill="#fde047" font-size="9.5">Sinestesia: 5 sentidos</text>

      <rect x="376" y="10" width="174" height="94" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="463" y="30" text-anchor="middle" fill="#34d399" font-size="10.5" font-weight="700">SINTAXE</text>
      <text x="463" y="50" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Elipse: termo oculto</text>
      <text x="463" y="68" text-anchor="middle" fill="#e2e8f0" font-size="9.5">Zeugma: já citado antes</text>
      <text x="463" y="86" text-anchor="middle" fill="#fde047" font-size="9.5">Anáfora: repete início</text>
    </svg>`
  },
  ortografia_pt: {
    title: "Ortografia, 4 Porquês & Acentos Diferenciais",
    svg: `<svg viewBox="0 0 560 116" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="10" width="264" height="96" rx="10" fill="rgba(245,158,11,0.14)" stroke="#fbbf24"/>
      <text x="142" y="30" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">OS 4 PORQUÊS</text>
      <text x="142" y="49" text-anchor="middle" fill="#e2e8f0" font-size="9.8">por que = por qual motivo / pelo qual</text>
      <text x="142" y="66" text-anchor="middle" fill="#e2e8f0" font-size="9.8">porque = pois (explicação)</text>
      <text x="142" y="83" text-anchor="middle" fill="#e2e8f0" font-size="9.8">por quê = fim de frase | o porquê = subst.</text>

      <rect x="286" y="10" width="264" height="96" rx="10" fill="rgba(16,185,129,0.14)" stroke="#34d399"/>
      <text x="418" y="30" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">ACENTOS &amp; PARES CAMPEÕES</text>
      <text x="418" y="49" text-anchor="middle" fill="#e2e8f0" font-size="9.8">Ele contém (sing.) / Eles contêm (plural)</text>
      <text x="418" y="66" text-anchor="middle" fill="#e2e8f0" font-size="9.8">Mal↔Bem · Mau↔Bom · A fim de = para</text>
      <text x="418" y="83" text-anchor="middle" fill="#fde047" font-size="9.8">Pôde (passado) · Pôr (verbo) · Têm/Vêm</text>
    </svg>`
  }
};
