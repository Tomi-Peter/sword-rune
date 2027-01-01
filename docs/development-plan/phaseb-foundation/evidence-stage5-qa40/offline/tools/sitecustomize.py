"""Offline guard for the verification Python processes.

Python's site module imports `sitecustomize` automatically when this directory is on PYTHONPATH.
Every DNS lookup / TCP connect that is not loopback (127.0.0.1 / ::1 / localhost) or a local
AF_UNIX socket is refused and logged to $OFFLINE_GUARD_LOG. The gate itself only talks to
127.0.0.1 servers it starts on ephemeral ports, so a clean log proves zero external network calls.
"""
import os
import socket

_LOG = os.environ.get("OFFLINE_GUARD_LOG", "")
_ALLOWED_HOSTS = {"127.0.0.1", "localhost", "::1", "", None}


def _record(msg):
    if _LOG:
        try:
            with open(_LOG, "a") as fh:
                fh.write(msg + "\n")
        except Exception:
            pass


def _host_allowed(host):
    if isinstance(host, bytes):
        try:
            host = host.decode()
        except Exception:
            return False
    return host in _ALLOWED_HOSTS


_orig_getaddrinfo = socket.getaddrinfo
_orig_connect = socket.socket.connect
_orig_connect_ex = socket.socket.connect_ex


def _guarded_getaddrinfo(host, port, *args, **kwargs):
    if not _host_allowed(host):
        _record("BLOCKED getaddrinfo %r:%r" % (host, port))
        raise socket.gaierror(socket.EAI_NONAME, "offline guard: external DNS blocked for %r" % (host,))
    return _orig_getaddrinfo(host, port, *args, **kwargs)


def _check_addr(sock, address):
    fam = sock.family
    if fam == socket.AF_UNIX:
        return
    if isinstance(address, tuple):
        host = address[0]
        if not _host_allowed(host):
            _record("BLOCKED connect %r" % (address,))
            raise OSError("offline guard: external connect blocked to %r" % (address,))


def _guarded_connect(self, address):
    _check_addr(self, address)
    return _orig_connect(self, address)


def _guarded_connect_ex(self, address):
    _check_addr(self, address)
    return _orig_connect_ex(self, address)


socket.getaddrinfo = _guarded_getaddrinfo
socket.socket.connect = _guarded_connect
socket.socket.connect_ex = _guarded_connect_ex
