import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]
PAGES_ORIGIN = "https://strunibb.github.io"
SITES = {
    "struny-songs": "gh-pages",
    "boi": "main",
    "akkordi_guitarpro": "main",
    "probnoe": "main",
    "struny-metronome": "main",
    "struny-roulette": "main",
}
UNINDEXED = ("probnoe", "student-info", "schedule", "hub")


def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def copy_public_files(repo, destination):
    def public_only(member, extraction_path):
        parts = PurePosixPath(member.name).parts
        if parts[0] == "admin" or any(p.startswith(".") for p in parts):
            return None
        if parts[-1] in {"CNAME", "README.md", "AGENTS.md"}:
            return None
        return tarfile.data_filter(member, extraction_path)

    with TemporaryDirectory() as work:
        archive = Path(work) / "site.tar"
        run("git", "-C", str(repo), "archive", "-o", str(archive), "HEAD")
        with tarfile.open(archive) as source:
            source.extractall(destination, filter=public_only)


def rewrite_links(site, origin):
    directory_map = {"struny-school": "", **{name: name + "/" for name in SITES}}
    link_map = {f"{PAGES_ORIGIN}/{name}/": f"{origin}/{path}" for name, path in directory_map.items()}
    # Next generates the links in the main app from NEXT_PUBLIC_RESOURCE_ORIGIN.
    # Static entry pages and the older hub index still contain the original absolute URLs.
    paths = [path for path in site.rglob("*.html") if "_next" not in path.relative_to(site).parts]
    paths.append(site / "hub" / "app.js")
    for path in paths:
        original = path.read_text(encoding="utf-8")
        updated = original
        for old_url, new_url in link_map.items():
            updated = updated.replace(old_url, new_url)
        if updated != original:
            path.write_text(updated, encoding="utf-8")


def add_search_metadata(site, origin):
    indexable = ("/", *(f"/{name}/" for name in SITES if name not in UNINDEXED))
    for relative in indexable[1:]:
        path = site / relative.strip("/") / "index.html"
        html = path.read_text(encoding="utf-8")
        title = re.search(r"<title>(.*?)</title>", html, flags=re.I | re.S)
        description = re.search(r'<meta name="description" content="([^"]*)"', html, flags=re.I)
        if not title or not description:
            raise RuntimeError(f"Missing SEO title or description in {path}")
        url = origin + relative
        metadata = (
            f'<link rel="canonical" href="{url}">\n'
            f'  <meta property="og:url" content="{url}">\n'
            f'  <meta property="og:type" content="website">\n'
            f'  <meta property="og:title" content="{title[1].replace(chr(34), "&quot;")}">\n'
            f'  <meta property="og:description" content="{description[1]}">\n'
        )
        path.write_text(html.replace("</head>", metadata + "</head>", 1), encoding="utf-8")

    for route in UNINDEXED:
        path = site / route / "index.html"
        html = path.read_text(encoding="utf-8")
        tag = '<meta name="robots" content="noindex">'
        path.write_text(html.replace("</head>", tag + "</head>", 1), encoding="utf-8")

    (site / "robots.txt").write_text(
        f"User-agent: *\nDisallow: /admin/\nSitemap: {origin}/sitemap.xml\n", encoding="utf-8"
    )
    sitemap = ElementTree.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for route in indexable:
        ElementTree.SubElement(ElementTree.SubElement(sitemap, "url"), "loc").text = origin + route
    ElementTree.ElementTree(sitemap).write(site / "sitemap.xml", encoding="utf-8", xml_declaration=True)


def resource_manifest(directory):
    return {
        str(path.relative_to(directory)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in sorted(directory.rglob("*"))
        if path.is_file()
    }


def main():
    parser = argparse.ArgumentParser(description="Собрать статический релиз школы для HandyHost")
    parser.add_argument("--origin", default="https://strunib.ru")
    parser.add_argument("--sources", type=Path, help="Локальные клоны дополнительных проектов")
    parser.add_argument("--output", type=Path, required=True, help="Новая папка для релиза")
    options = parser.parse_args()
    origin = options.origin.rstrip("/")
    if not re.fullmatch(r"https://[a-z0-9.-]+", origin) or not urlsplit(origin).hostname:
        parser.error("--origin должен быть HTTPS-адресом без пути")
    output = options.output.resolve()
    if output.exists():
        parser.error("--output должен указывать на новую папку")
    if output == ROOT / "out" or ROOT / "out" in output.parents:
        parser.error("--output не должен находиться внутри папки сборки Next.js")
    output.parent.mkdir(parents=True, exist_ok=True)

    build_env = dict(
        os.environ, STATIC_EXPORT="true", GITHUB_PAGES="false",
        SITE_URL=origin + "/", NEXT_PUBLIC_RESOURCE_ORIGIN=origin, NEXT_TELEMETRY_DISABLED="1",
    )
    run("npm", "run", "build:static", cwd=ROOT, env=build_env)
    with TemporaryDirectory(prefix="school-release-", dir=output.parent) as temp:
        bundle = Path(temp) / "bundle"
        site = bundle / "site"
        shutil.copytree(ROOT / "out", site)
        source_revisions = {"struny-school": subprocess.check_output(
            ("git", "rev-parse", "HEAD"), cwd=ROOT, text=True
        ).strip()}
        for name, branch in SITES.items():
            repo = options.sources / name if options.sources else Path(temp) / name
            if not options.sources:
                run("git", "clone", "--quiet", "--depth", "1", "--branch", branch,
                    f"https://github.com/strunibb/{name}.git", str(repo))
            source_revisions[name] = subprocess.check_output(
                ("git", "-C", str(repo), "rev-parse", "HEAD"), text=True
            ).strip()
            copy_public_files(repo, site / name)
        rewrite_links(site, origin)
        add_search_metadata(site, origin)
        manifest = {"origin": origin, "sources": source_revisions, "sha256": resource_manifest(site)}
        (bundle / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        bundle.rename(output)
    print(f"Готов релиз: {output} ({len(manifest['sha256'])} файлов)")


if __name__ == "__main__":
    main()
