#!/usr/bin/env python3
"""《清场 CLEARFIELD》线上静态站点：HTTPS 静态文件服务器（仅用标准库，无第三方依赖）。

与《拾星》的 serve.py 同一范式：证书复用问安（素问）在 /home/ubuntu/suwen/certs 下的
wenpingan.online 证书（证书与端口无关，https://wenpingan.online:37823/ 直接绿锁）。

环境变量：
  PORT        监听端口（默认 37823；需在腾讯云控制台防火墙放行后才能公网访问）
  TLS_CERT    PEM 证书链路径
  TLS_KEY     私钥路径
  ROOT        站点根目录（默认本文件所在目录）
"""
import http.server
import os
import ssl
import sys
import mimetypes

ROOT = os.environ.get('ROOT') or os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get('PORT', '37823'))
CERT = os.environ.get('TLS_CERT', '/home/ubuntu/suwen/certs/wenpingan.online_bundle.crt')
KEY = os.environ.get('TLS_KEY', '/home/ubuntu/suwen/certs/wenpingan.online.key')

mimetypes.add_type('image/webp', '.webp')
mimetypes.add_type('application/manifest+json', '.webmanifest')

# 不缓存的入口文件：页面 / manifest / 图标（改版即时生效）
FRESH = ('/', '/index.html', '/boss_face.js', '/manifest.webmanifest',
         '/icon-180.png', '/icon-192.png', '/icon-512.png')


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def end_headers(self):
        path = self.path.split('?', 1)[0]
        if path in FRESH:
            self.send_header('Cache-Control', 'no-cache')
        else:
            self.send_header('Cache-Control', 'public, max-age=604800')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write('%s - %s\n' % (self.address_string(), fmt % args))


def main():
    for p in (CERT, KEY):
        if not os.path.isfile(p):
            sys.exit('TLS file not found: ' + p)

    handler = lambda *a, **kw: Handler(*a, directory=ROOT, **kw)  # noqa: E731
    httpd = http.server.ThreadingHTTPServer(('0.0.0.0', PORT), handler)
    httpd.daemon_threads = True

    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    ctx.load_cert_chain(certfile=CERT, keyfile=KEY)
    httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)

    print('qingchang serving %s on https://0.0.0.0:%d' % (ROOT, PORT), flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
