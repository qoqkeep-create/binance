#!/usr/bin/env python3
"""Remote half of quick_deploy_signal.py; runs on 8.216.45.0 (Japan).

Signal-module deployment: only market + scheduler + mysql + redis containers.
Reuses the fixed external data volumes so K-line history survives the switch.
"""

from __future__ import annotations

import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath


ROOT = Path("/opt/trade-tools-integrated")
SERVICES = ("market", "scheduler", "api")
INFRA = ("mysql", "redis")
ALL_SERVICES = SERVICES + INFRA
PROJECT_NAME = "tradetools-signal"
OLD_PROJECT_CONTAINERS = (
    "integrated-quick-3953705-market-1",
    "integrated-quick-3953705-scheduler-1",
    "integrated-quick-3953705-redis-1",
    "integrated-quick-3953705-mysql-1",
)


def command(args: list[str], *, env: dict[str, str] | None = None, output=None) -> None:
    subprocess.run(args, check=True, env=env, stdout=output, stderr=subprocess.STDOUT if output else None)


def inspect(service: str) -> dict:
    return json.loads(subprocess.check_output(["docker", "inspect", f"{PROJECT_NAME}-{service}-1"]))[0]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def compose(files: list[Path]) -> list[str]:
    args = [
        "docker",
        "compose",
        "--project-name",
        PROJECT_NAME,
        "--env-file",
        str(ROOT / "server.env"),
    ]
    for file in files:
        args.extend(("-f", str(file)))
    args.extend(("--profile", "pro"))
    return args


def extract(archive: Path, destination: Path) -> None:
    with tarfile.open(archive) as source:
        for member in source.getmembers():
            path = PurePosixPath(member.name)
            if not member.isfile() and not member.isdir():
                raise RuntimeError(f"unsupported archive member: {member.name}")
            if path.is_absolute() or ".." in path.parts:
                raise RuntimeError(f"unsafe archive member: {member.name}")
        for member in source.getmembers():
            target = destination / member.name
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
                os.chmod(target, member.mode & 0o777)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            payload = source.extractfile(member)
            if payload is None:
                raise RuntimeError(f"missing archive payload: {member.name}")
            with payload, target.open("wb") as output:
                shutil.copyfileobj(payload, output)
            os.chmod(target, member.mode & 0o777)


def add_signal_mode_flag() -> None:
    env_path = ROOT / "server.env"
    text = env_path.read_text()
    if re.search(r"^SIGNAL_MODULE_ONLY=", text, re.MULTILINE):
        if not re.search(r"^SIGNAL_MODULE_ONLY=true", text, re.MULTILINE):
            raise SystemExit("SIGNAL_MODULE_ONLY 已存在但不是 true，停止快速发布")
        return
    with env_path.open("a") as stream:
        stream.write("\nSIGNAL_MODULE_ONLY=true\n")
    print("8.216.45.0（日本服务器）：server.env 已追加 SIGNAL_MODULE_ONLY=true", flush=True)


def ensure_signal_api_key() -> None:
    """配置写入密钥缺失时生成一次；首尔 nginx 反代注入同名头。"""
    import secrets

    env_path = ROOT / "server.env"
    text = env_path.read_text()
    if re.search(r"^SIGNAL_API_KEY=", text, re.MULTILINE):
        return
    key = secrets.token_urlsafe(32)
    with env_path.open("a") as stream:
        stream.write(f"\nSIGNAL_API_KEY={key}\n")
    print(f"8.216.45.0（日本服务器）：已生成 SIGNAL_API_KEY={key}，请同步到首尔 nginx", flush=True)


def main() -> int:
    incoming = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else None
    if incoming is None or incoming.parent != (ROOT / "incoming").resolve():
        raise SystemExit("usage: quick_deploy_signal_remote.py /opt/trade-tools-integrated/incoming/<release>")

    metadata = json.loads((incoming / "package.json").read_text())
    release_name = str(metadata["release"])
    if not re.fullmatch(r"integrated-signal-[0-9a-f]{7,40}", release_name):
        raise SystemExit(f"非法快速发布名称：{release_name}")
    if incoming.name != release_name:
        raise SystemExit("上传目录与发布名称不一致")
    release = ROOT / "releases" / release_name
    archive = incoming / f"{release_name}.tar.gz"
    if release.exists():
        raise SystemExit(f"发布目录已存在，拒绝覆盖：{release}")
    if sha256(archive) != metadata["sha256"]:
        raise SystemExit("归档 SHA-256 不匹配，拒绝发布")

    lock_path = ROOT / "integrated-release.lock"
    with lock_path.open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        log_path = incoming / "quick-deploy.log"
        changed = False
        activated = False
        try:
            release.mkdir(mode=0o755)
            extract(archive, release)
            (release / "server.env").symlink_to(ROOT / "server.env")
            add_signal_mode_flag()
            ensure_signal_api_key()
            image = f"tradetools-integrated:{release_name}"
            with log_path.open("w") as log:
                if subprocess.run(["docker", "image", "inspect", image], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode != 0:
                    print("8.216.45.0（日本服务器）：构建 signal 镜像", flush=True)
                    command([
                        "docker", "build",
                        "-f", str(release / "deploy/integrated/Dockerfile"),
                        "-t", image, str(release),
                    ], output=log)
                files = [release / "deploy/integrated/compose.signal.yaml"]
                env = dict(os.environ, INTEGRATED_RELEASE=release_name)
                command(compose(files) + ["config", "--quiet"], env=env, output=log)
                print("8.216.45.0（日本服务器）：停旧容器并启动新 mysql/redis", flush=True)
                changed = True
                for old in OLD_PROJECT_CONTAINERS:
                    subprocess.run(["docker", "stop", "--time", "60", old], stdout=log, stderr=subprocess.STDOUT, check=False)
                command(compose(files) + ["up", "-d", "--no-deps", "--no-build", "--pull", "never", "--wait", "--wait-timeout", "180", *INFRA], env=env, output=log)
                checks = compose(files) + [
                    "run", "--rm", "--no-deps", "-e", "RUN_SCHEDULER_IN_WEB=false",
                    "--entrypoint", "sh", "scheduler", "-c",
                    "python manage.py check && "
                    "python manage.py makemigrations --check --dry-run && "
                    "python manage.py migrate --check",
                ]
                command(checks, env=env, output=log)
                print("8.216.45.0（日本服务器）：切换 market/scheduler 容器", flush=True)
                command(compose(files) + ["up", "-d", "--no-deps", "--no-build", "--pull", "never", "--wait", "--wait-timeout", "180", *SERVICES], env=env, output=log)

                for service in ALL_SERVICES:
                    state = inspect(service)
                    if state["State"].get("Health", {}).get("Status") != "healthy":
                        raise SystemExit(f"新 {service} 未通过健康检查")
                    if state["Config"]["Image"] != image and service not in INFRA:
                        raise SystemExit(f"新 {service} 镜像不一致")
                activated = True

            result = {
                "target": "8.216.45.0（日本服务器）",
                "release": release_name,
                "sourceCommit": metadata["sourceCommit"],
                "deployedAtUTC": datetime.now(timezone.utc).isoformat(),
                "databaseBackup": False,
                "isolatedTests": False,
                "services": list(ALL_SERVICES),
            }
            (incoming / "quick-deploy-result.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
            print(json.dumps(result, ensure_ascii=False), flush=True)
        except BaseException:
            if changed and not activated:
                print("8.216.45.0（日本服务器）：新服务未就绪，尝试恢复旧容器；不恢复数据库", flush=True)
                with log_path.open("a") as log:
                    for old in OLD_PROJECT_CONTAINERS:
                        subprocess.run(["docker", "start", old], stdout=log, stderr=subprocess.STDOUT, check=False)
            if not activated and release.exists():
                shutil.rmtree(release)
            raise
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
