window.STAPEL_API = (function () {
  var lokal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (lokal) return new URLSearchParams(location.search).get('api') || location.origin;
  return location.protocol === 'https:' && location.hostname.endsWith('.workers.dev') ? location.origin : '';
})();
