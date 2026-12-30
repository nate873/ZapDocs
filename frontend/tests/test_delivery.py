"""Exercise the real Flask catch-all without loading credentials or clients."""
import ast
import os
import re
import unittest
from pathlib import Path
from xml.etree import ElementTree

from flask import Flask, abort, redirect, request, send_from_directory

root = Path(__file__).resolve().parents[2]
app = Flask(__name__, static_folder=str(root / "static"))
module = ast.parse((root / "app.py").read_text(encoding="utf-8-sig"))
handler = next(f for f in module.body if getattr(f, "name", "") == "serve_react")
exec(compile(ast.Module(body=[handler], type_ignores=[]), "app.py", "exec"))
client = app.test_client()


class Delivery(unittest.TestCase):
    def test_public(self):
        tree = ElementTree.parse(root / "static/sitemap.xml")
        for url in tree.iterfind(".//{*}loc"):
            path = url.text.removeprefix("https://zapdocs.app")
            with self.subTest(path=path), client.get(path) as response:
                self.assertEqual(response.status_code, 200)
                self.assertIn(b"<h1", response.data)
                self.assertIn(url.text.encode(), response.data)

    def test_crawlers(self):
        for agent in ("Googlebot", "bingbot", "OAI-SearchBot"):
            for path in ("/robots.txt", "/sitemap.xml", "/", "/pricing", "/resources"):
                with client.get(path, headers={"User-Agent": agent}) as response:
                    self.assertEqual(response.status_code, 200)
                    if path == "/robots.txt":
                        self.assertIn(b"User-agent: *", response.data)
                        self.assertNotIn(b"Disallow:", response.data)

    def test_private_entry(self):
        for path in ("/app", "/admin", "/beta", "/signup", "/free-trial"):
            with self.subTest(path=path), client.get(path) as response:
                self.assertEqual(response.status_code, 200)
                self.assertIn(b"noindex", response.data)
                self.assertIn(b'<div id="root"></div>', response.data)

    def test_invalid(self):
        for path in ("/invalid", "/api/invalid", "/tools/unknown", "/unknown.html", "/assets/unknown.js"):
            self.assertEqual(client.get(path).status_code, 404)

    def test_redirect(self):
        for path, target in [("/sitemap-loan-documents.xml", "/sitemap.xml"),
                             ("/sitemap-loan-document.xml", "/sitemap.xml"),
                             ("/pricing.html", "/pricing")]:
            response = client.get(path)
            self.assertEqual(response.status_code, 301)
            self.assertEqual(response.location, target)


if __name__ == "__main__":
    unittest.main()

