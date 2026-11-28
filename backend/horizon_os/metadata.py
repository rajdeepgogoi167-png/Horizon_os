from html.parser import HTMLParser
from http.client import HTTPConnection, HTTPException as BadHTTPResponse
from ipaddress import ip_address
import socket
import ssl
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .accounts import SessionIdentity, rate_limit, same_origin

router = APIRouter(prefix="/api/v1/links")


class Address(BaseModel):
    url: str = Field(max_length=2000)


class LinkTitle(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_title = False
        self.parts = []

    def handle_starttag(self, tag, _attrs):
        if tag == "title":
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.parts.append(data)


def page_title(url: str) -> str:
    address = urlsplit(url)
    if address.scheme not in {"https", "http"} or not address.hostname or address.username or address.password:
        raise ValueError("Use a public HTTP or HTTPS URL")
    secure = address.scheme == "https"
    port = 443 if secure else 80
    if address.port not in {None, port}:
        raise ValueError("Only standard web ports are supported")
    hostname = address.hostname.encode("idna").decode("ascii")
    records = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    addresses = {ip_address(entry[4][0]) for entry in records}
    if not addresses or any(not ip.is_global or ip.is_multicast or ip.is_reserved or getattr(ip, "is_site_local", False) for ip in addresses):
        raise ValueError("Only public IP addresses are supported")
    resolved = str(min(addresses, key=lambda ip: (ip.version, int(ip))))
    connection = HTTPConnection(hostname, port, timeout=5)

    def connect():
        sock = socket.create_connection((resolved, port), timeout=5)
        if secure:
            try:
                sock = ssl.create_default_context().wrap_socket(sock, server_hostname=hostname)
            except BaseException:
                sock.close()
                raise
        connection.sock = sock

    connection.connect = connect
    target = address.path or "/"
    if address.query:
        target += "?" + address.query
    try:
        connection.request("GET", target, headers={"Accept": "text/html", "Accept-Encoding": "identity", "User-Agent": "HorizonOS metadata/0.4"})
        response = connection.getresponse()
        if response.status != 200 or "text/html" not in (response.getheader("Content-Type") or "").lower():
            return ""
        parser = LinkTitle()
        parser.feed(response.read(96_000).decode("utf-8", errors="replace"))
        return " ".join(" ".join(parser.parts).split())[:140]
    finally:
        connection.close()


@router.post("/title", dependencies=[Depends(same_origin), Depends(rate_limit)])
def title(body: Address, _identity: SessionIdentity) -> dict[str, str]:
    try:
        return {"title": page_title(body.url)}
    except (OSError, ValueError, BadHTTPResponse) as error:
        raise HTTPException(422, "A title could not be fetched from that public page") from error
