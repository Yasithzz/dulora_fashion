import dns from 'node:dns';

// On some Windows computers Node finds only 127.0.0.1 as the DNS server, where nothing answers,
// so the Atlas address (mongodb+srv) cannot be looked up. Public DNS servers are used in that case.
if (dns.getServers().every((s) => s.startsWith('127.') || s === '::1' || s === '[::1]')) {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
}
