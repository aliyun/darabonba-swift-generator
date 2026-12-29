"""Exercise the generated ECS package after release metadata changes."""
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
env = dict(os.environ, NO_PROXY="127.0.0.1,localhost", no_proxy="127.0.0.1,localhost")


def run(*args, cwd=None):
    subprocess.run(list(map(str, args)), cwd=cwd, env=env, check=True)


def check(version, *args):
    env["ECS_EXPECTED_PV"] = version
    run("node", here / "header.js", *sys.argv[1:], *args)


with tempfile.TemporaryDirectory() as folder:
    temp = Path(folder)
    product = temp / "product"
    shutil.copytree(here.parent / "output/pop-ecs", product,
                    ignore=shutil.ignore_patterns("vendor", "bin", "obj", ".build", ".git"))

    probe = temp / "swift-probe"
    shutil.copytree(here / "swift-probe", probe, ignore=shutil.ignore_patterns(".build", "Package.resolved"))
    manifest = probe / "Package.swift"
    manifest.write_text(manifest.read_text().replace("../../output/pop-ecs", "../product")
                        .replace('package: "pop-ecs"', 'package: "product"'))
    resource = product / "Sources/AlibabacloudEcs20140526/sdk-version.txt"
    for version in ("5.11.8", "5.12.0"):
        resource.write_text(version + "\n")
        run("swift", "build", "--package-path", probe)
        for mode in ("provided", "local", "disabled"):
            env["ECS_TEST_MODE"] = mode
            check(version, probe / ".build/debug/Probe")
    env["ECS_TEST_MODE"] = "provided"
    shutil.copy2(probe / ".build/debug/Probe", temp / "standalone")
    check("u", temp / "standalone")
