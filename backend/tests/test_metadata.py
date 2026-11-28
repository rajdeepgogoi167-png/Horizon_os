import socket
from unittest import TestCase
from unittest.mock import patch

from horizon_os.metadata import page_title


class MetadataTests(TestCase):
    def test_private_or_mixed_dns_is_rejected_before_connection(self):
        entries = [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, 443))
                   for ip in ("93.184.216.34", "192.168.1.1")]
        with patch("horizon_os.metadata.socket.getaddrinfo", return_value=entries), patch(
            "horizon_os.metadata.socket.create_connection"
        ) as connect:
            with self.assertRaisesRegex(ValueError, "public IP"):
                page_title("https://mixed.example/")
            connect.assert_not_called()

    def test_unsafe_url_never_resolves(self):
        with patch("horizon_os.metadata.socket.getaddrinfo") as resolve:
            for url in ("file:///tmp/test", "http://user:pass@example.test/", "https://example.test:8443/"):
                with self.subTest(url=url), self.assertRaises(ValueError):
                    page_title(url)
            resolve.assert_not_called()
