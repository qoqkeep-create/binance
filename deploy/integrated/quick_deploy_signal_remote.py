#!/usr/bin/env python3
"""Deploy the independent signal module on 8.216.45.0 (Japan).

Keep the existing MySQL/Redis containers. Back up with old applications online;
only stop them after backup validation and before pending migrations, then
restore the actual previous application release if activation fails.
"""
from __future__ import annotations

import fcntl
import gzip
import hashlib
import json
import os
import re
import shutil
import stat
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
    args = ["docker", "compose", "--project-name", PROJECT_NAME,
            "--env-file", str(ROOT / "server.env")]
    for file in files:
        args.extend(("-f", str(file)))
    return args + ["--profile", "pro"]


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


def check_signal_environment() -> None:
    path = ROOT / "server.env"
    if stat.S_IMODE(path.stat().st_mode) & 0o077:
        raise SystemExit("server.env 必须保持仅所有者可读写")
    values = dict(line.split("=", 1) for line in path.read_text().splitlines()
                  if "=" in line and not line.lstrip().startswith("#"))
    if values.get("SIGNAL_MODULE_ONLY", "").strip().lower() != "true":
        raise SystemExit("SIGNAL_MODULE_ONLY 必须已配置为 true")
    if not values.get("SIGNAL_API_KEY", "").strip():
        raise SystemExit("SIGNAL_API_KEY 未配置；请通过受限配置完成，不在部署输出生成密钥")


def old_compose(before: dict[str, dict]) -> tuple[list[Path], dict[str, str]]:
    images = {before[service]["Config"]["Image"] for service in SERVICES}
    if len(images) != 1:
        raise SystemExit("当前三个应用镜像不一致，停止发布")
    old_image = next(iter(images))
    old_release = old_image.rsplit(":", 1)[-1]
    if not re.fullmatch(r"integrated-signal-[0-9a-f]{7,40}", old_release):
        raise SystemExit("无法确认当前信号应用版本，停止发布")
    labels = before["api"]["Config"].get("Labels", {})
    files = [Path(item) for item in labels.get("com.docker.compose.project.config_files", "").split(",") if item]
    if not files or not all(path.is_file() for path in files):
        files = [ROOT / "releases" / old_release / "deploy/integrated/compose.signal.yaml"]
    if not all(path.is_file() and path.resolve().is_relative_to(ROOT / "releases") for path in files):
        raise SystemExit("找不到当前应用的旧 Compose 配置，停止发布")
    return files, dict(os.environ, INTEGRATED_RELEASE=old_release)


def app_run(files: list[Path], *args: str) -> list[str]:
    return compose(files) + ["run", "--rm", "--no-deps", "-e", "RUN_SCHEDULER_IN_WEB=false",
                             "--entrypoint", "python", "scheduler", *args]


def pending_migrations(files: list[Path], env: dict[str, str], log) -> list[str]:
    code = """import os, json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'riskon.settings')
import django; django.setup()
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
executor = MigrationExecutor(connection)
plan = executor.migration_plan(executor.loader.graph.leaf_nodes())
if any(backwards for migration, backwards in plan):
    raise RuntimeError('Backward migrations are not supported by deployment')
print(json.dumps([migration.app_label + '.' + migration.name for migration, backwards in plan]))
"""
    output = subprocess.check_output(app_run(files, "-c", code), env=env, stderr=log, text=True)
    plan = json.loads(output.strip().splitlines()[-1])
    if not isinstance(plan, list) or not all(isinstance(item, str) for item in plan):
        raise RuntimeError("Invalid migration plan")
    return plan


def backup_database(release_name: str, log) -> dict[str, object]:
    directory = ROOT / "backups" / release_name
    directory.mkdir(mode=0o700, parents=True, exist_ok=False)
    path = directory / "database.sql.gz"
    # The password is expanded only inside the existing MySQL container.
    dump = ["docker", "exec", f"{PROJECT_NAME}-mysql-1", "sh", "-c",
            'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -h 127.0.0.1 -uroot '
            '--single-transaction --quick --routines --events --triggers '
            '--set-gtid-purged=OFF --no-tablespaces --databases "$MYSQL_DATABASE"']
    process = subprocess.Popen(dump, stdout=subprocess.PIPE, stderr=log)
    try:
        with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as raw:
            with gzip.GzipFile(fileobj=raw, mode="wb", compresslevel=1) as compressed:
                if process.stdout is None:
                    raise RuntimeError("Database dump has no output")
                with process.stdout:
                    shutil.copyfileobj(process.stdout, compressed)
            raw.flush()
            os.fsync(raw.fileno())
        if process.wait() != 0 or path.stat().st_size <= 32:
            raise RuntimeError("Database backup failed; no migrations were applied")
        with gzip.open(path, "rb") as source:
            while source.read(1024 * 1024):
                pass
    except BaseException:
        process.kill()
        process.wait()
        path.unlink(missing_ok=True)
        raise
    result = {"path": str(path), "sha256": sha256(path), "bytes": path.stat().st_size}
    (directory / "backup.json").write_text(json.dumps(result, indent=2) + "\n")
    (directory / "backup.json").chmod(0o600)
    return result


def main() -> int:
    os.umask(0o077)
    incoming = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else None
    if incoming is None or incoming.parent != (ROOT / "incoming").resolve():
        raise SystemExit("usage: quick_deploy_signal_remote.py /opt/trade-tools-integrated/incoming/<release>")
    metadata = json.loads((incoming / "package.json").read_text())
    release_name = str(metadata["release"])
    if not re.fullmatch(r"integrated-signal-[0-9a-f]{7,40}", release_name) or incoming.name != release_name:
        raise SystemExit("上传目录与发布名称非法或不一致")
    release = ROOT / "releases" / release_name
    archive = incoming / f"{release_name}.tar.gz"
    if release.exists() or sha256(archive) != metadata["sha256"]:
        raise SystemExit("发布目录已存在或归档 SHA-256 不匹配，拒绝发布")

    with (ROOT / "integrated-release.lock").open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        check_signal_environment()
        before = {service: inspect(service) for service in ALL_SERVICES}
        for service, state in before.items():
            if state["State"].get("Health", {}).get("Status") != "healthy":
                raise SystemExit(f"当前 {service} 不健康，停止发布")
        old_files, old_env = old_compose(before)
        log_path = incoming / "quick-deploy.log"
        changed = activated = False
        backup = None
        migrations = []
        try:
            release.mkdir(mode=0o755)
            extract(archive, release)
            (release / "server.env").symlink_to(ROOT / "server.env")
            image = f"tradetools-integrated:{release_name}"
            files = [release / "deploy/integrated/compose.signal.yaml"]
            env = dict(os.environ, INTEGRATED_RELEASE=release_name)
            with log_path.open("w") as log:
                if subprocess.run(["docker", "image", "inspect", image], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode != 0:
                    print("8.216.45.0（日本服务器）：构建 signal 镜像", flush=True)
                    build = ["docker", "build", "-f", str(release / "deploy/integrated/Dockerfile"),
                             "-t", image, str(release)]
                    try:
                        command(["docker", "build", "--cache-from", before["api"]["Config"]["Image"],
                                 "-f", str(release / "deploy/integrated/Dockerfile"), "-t", image, str(release)], output=log)
                    except subprocess.CalledProcessError:
                        # A disk-full episode can corrupt the legacy builder cache; rebuild without it.
                        print("8.216.45.0（日本服务器）：镜像缓存恢复失败，改用无缓存构建", flush=True)
                        command(build, output=log)
                command(compose(files) + ["config", "--quiet"], env=env, output=log)
                command(app_run(files, "manage.py", "check"), env=env, output=log)
                command(app_run(files, "manage.py", "makemigrations", "--check", "--dry-run"), env=env, output=log)
                migrations = pending_migrations(files, env, log)
                if migrations:
                    print("8.216.45.0（日本服务器）：应用继续服务，在线一致性备份数据库并校验", flush=True)
                    backup = backup_database(release_name, log)
                    print("8.216.45.0（日本服务器）：备份校验成功，暂停三个应用并应用版本化迁移", flush=True)
                    changed = True
                    command(compose(old_files) + ["stop", "--timeout", "120", *SERVICES], env=old_env, output=log)
                    command(app_run(files, "manage.py", "migrate", "--noinput"), env=env, output=log)
                command(app_run(files, "manage.py", "migrate", "--check"), env=env, output=log)
                print("8.216.45.0（日本服务器）：切换 market/scheduler/api，保留 MySQL/Redis", flush=True)
                changed = True
                command(compose(files) + ["up", "-d", "--no-deps", "--no-build", "--pull", "never",
                                          "--wait", "--wait-timeout", "180", *SERVICES], env=env, output=log)
                after = {service: inspect(service) for service in ALL_SERVICES}
                for service, state in after.items():
                    if state["State"].get("Health", {}).get("Status") != "healthy":
                        raise RuntimeError(f"新 {service} 未通过健康检查")
                    if service in SERVICES and state["Config"]["Image"] != image:
                        raise RuntimeError(f"新 {service} 镜像不一致")
                    if service in INFRA and state["Id"] != before[service]["Id"]:
                        raise RuntimeError(f"基础设施容器被替换：{service}")
                next_link = ROOT / "current.signal-next"
                next_link.unlink(missing_ok=True)
                next_link.symlink_to(release)
                os.replace(next_link, ROOT / "current")
                activated = True
            result = {"target": "8.216.45.0（日本服务器）", "release": release_name,
                      "sourceCommit": metadata["sourceCommit"], "deployedAtUTC": datetime.now(timezone.utc).isoformat(),
                      "previousRelease": old_env["INTEGRATED_RELEASE"], "databaseBackup": backup,
                      "migrations": migrations, "isolatedTests": False, "services": list(ALL_SERVICES),
                      "infrastructureReplaced": False}
            (incoming / "quick-deploy-result.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
            print(json.dumps(result, ensure_ascii=False), flush=True)
        except BaseException:
            if changed and not activated:
                print("8.216.45.0（日本服务器）：恢复实际旧版本三个应用；保留已应用迁移，不恢复数据库", flush=True)
                with log_path.open("a") as log:
                    command(compose(old_files) + ["up", "-d", "--no-deps", "--no-build", "--pull", "never",
                                              "--wait", "--wait-timeout", "180", *SERVICES], env=old_env, output=log)
            if not activated and release.exists():
                shutil.rmtree(release)
            raise
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
