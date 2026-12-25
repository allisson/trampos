"""Serve o jogo na porta 8000 (ou na indicada), pedindo ao navegador que confira cada arquivo.

Sem isso ele mistura arquivos novos e antigos depois de uma mudança, e o jogo não abre.
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class SemCacheVelho(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
print(f"Trampos em http://localhost:{porta}", flush=True)
try:
    ThreadingHTTPServer(("", porta), SemCacheVelho).serve_forever()
except KeyboardInterrupt:
    pass
