"""
Servidor local leve para o PWA AnkiTI Limeira 2026.
Quando voce estuda no PC via `python server.py`, cada resposta gravada no
navegador e sincronizada AUTOMATICAMENTE direto no arquivo `db/estudos.sqlite`
do repositorio!
"""
import http.server
import os
import socketserver

PORT = 8000
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(ROOT_DIR, "db", "estudos.sqlite")


class AnkiHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path == "/api/ping":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"status":"ok","auto_sync":true}')
            return
        super().do_GET()

    def do_POST(self):
        if self.path == "/api/sync-db":
            length = int(self.headers.get("Content-Length", "0"))
            data = self.rfile.read(length)
            # Basic SQLite magic header validation
            if not data.startswith(b"SQLite format 3\x00"):
                self.send_response(400)
                self.end_headers()
                self.wfile.write(b"Invalid SQLite payload")
                return
            os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
            tmp_path = DB_PATH + ".tmp"
            with open(tmp_path, "wb") as f:
                f.write(data)
            os.replace(tmp_path, DB_PATH)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"saved":true}')
            return
        self.send_response(404)
        self.end_headers()


if __name__ == "__main__":
    with socketserver.TCPServer(("", PORT), AnkiHandler) as httpd:
        print(f"AnkiTI Limeira 2026 rodando em http://localhost:{PORT}")
        print(f"Auto-sync ativo gravando diretamente em: {DB_PATH}")
        httpd.serve_forever()
