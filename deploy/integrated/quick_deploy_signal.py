#!/usr/bin/env python3
"""Fast, signal-module-only deployment for the Japan market probe server.

Targets 8.216.45.0 (Japan) with password SSH via an expect wrapper.  Skips the
api/worker services and the trading activity gate that the Seoul quick path
enforces; only market + scheduler + mysql + redis run here.  Data volumes are
reused by fixed external names, so switching releases keeps K-line data.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import stat
import subprocess
import tarfile
import tempfile
from pathlib import Path, PurePosixPath


DEFAULT_HOST = "8.216.45.0"
DEFAULT_SSH_USER = "root"
INCLUDED_PATHS = (
    "server",
    "deploy/integrated",
    ".dockerignore",
)
EXPECT_PASSWORD = "#Mimashi123"


def run(command: list[str], *, cwd: Path | None = None, capture: bool = False) -> str:
    result = subprocess.run(
        command,
        cwd=cwd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
    )
    return result.stdout if capture else ""


def archive_source(repo: Path, staging: Path) -> tuple[Path, dict[str, object]]:
    staging.mkdir(parents=True, exist_ok=True)
    commit = run(["git", "rev-parse", "HEAD"], cwd=repo, capture=True).strip()
    # 门禁仅覆盖本脚本交付路径；并发会话在其他文件（如 market_stream 测试）的
    # 进行中工作不阻塞，git archive 打包 HEAD 时天然排除未提交改动。
    delivery_paths = (
        "server/signal_engine",
        "server/riskon/settings.py",
        "server/riskon/urls_signal.py",
        "server/common/exceptions.py",
        "server/common/management/commands/rotate_encrypted_credentials.py",
        "server/market_stream/retention.py",
        "deploy/integrated",
        ".dockerignore",
    )
    dirty = run(["git", "status", "--porcelain", "--", *delivery_paths], cwd=repo, capture=True).strip()
    if dirty:
        raise SystemExit("交付路径有未提交改动；请先提交后再执行快速部署")
    short = commit[:7]
    release = f"integrated-signal-{short}"
    raw = subprocess.check_output(
        ["git", "archive", "--format=tar", commit, *INCLUDED_PATHS],
        cwd=repo,
    )
    archive = staging / f"{release}.tar.gz"
    with tarfile.open(fileobj=io.BytesIO(raw)) as source:
        members = source.getmembers()
        for member in members:
            path = PurePosixPath(member.name)
            if not member.isfile() and not member.isdir():
                raise SystemExit(f"源码归档包含不支持的条目：{member.name}")
            if path.is_absolute() or ".." in path.parts:
                raise SystemExit(f"源码归档路径非法：{member.name}")
        with tarfile.open(archive, "w:gz") as target:
            for member in members:
                payload = source.extractfile(member) if member.isfile() else None
                if payload is None:
                    target.addfile(member)
                else:
                    target.addfile(member, payload)
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    metadata = {
        "release": release,
        "sourceCommit": commit,
        "scope": "signal-module-japan",
        "sha256": digest,
        "archiveBytes": archive.stat().st_size,
        "includedPaths": list(INCLUDED_PATHS),
        "databaseBackup": False,
        "isolatedTests": False,
    }
    (staging / "package.json").write_text(json.dumps(metadata, indent=2) + "\n")
    return archive, metadata


def _expect_body(spawn_line: str) -> str:
    # spawn_line 为 expect spawn 的 Tcl 命令行；参数需用 Tcl 双引号包裹，
    # 否则 expect 将整行视为单一程序名。password 由 expect 自动应答；
    # Tcl 中单引号是普通字符，密码必须原样（不经过 shlex 加引号）。
    return (
        f"set timeout 300\n"
        f"spawn {spawn_line}\n"
        f"expect {{\n"
        f"    -re {{[Pp]assword:}} {{send \"{EXPECT_PASSWORD}\\r\"; exp_continue}}\n"
        f"    -re {{yes/no}} {{send yes\\r; exp_continue}}\n"
        f"    eof\n"
        f"}}\n"
    )


def jp_ssh(host: str, remote_command: str) -> None:
    remote = remote_command.replace("\\", "\\\\").replace('"', '\\"').replace("$", "\\$")
    spawn_line = f"ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20 {DEFAULT_SSH_USER}@{host} \"{remote}\""
    run(["expect", "-c", _expect_body(spawn_line)])


def shlex_quote(value: str) -> str:
    import shlex

    return shlex.quote(value)


def main() -> int:
    parser = argparse.ArgumentParser(description="快速发布信号模块到日本探测机，不备份数据库")
    parser.add_argument("--host", default=DEFAULT_HOST)
    parser.add_argument("--dry-run", action="store_true", help="只生成归档，不连接服务器")
    args = parser.parse_args()

    repo = Path(__file__).resolve().parents[2]
    remote_script = Path(__file__).with_name("quick_deploy_signal_remote.py")
    if not remote_script.is_file():
        raise SystemExit(f"缺少远端快速部署脚本：{remote_script}")

    with tempfile.TemporaryDirectory(prefix="trade-tools-signal-") as temp_dir:
        staging = Path(temp_dir)
        archive, metadata = archive_source(repo, staging)
        remote_incoming = f"/opt/trade-tools-integrated/incoming/{metadata['release']}"
        print(json.dumps({"target": f"{args.host}（日本服务器）", **metadata, "remoteIncoming": remote_incoming}, ensure_ascii=False))
        if args.dry_run:
            print("dry-run：未连接服务器，未执行部署")
            return 0

        mkdir_cmd = f"mkdir -p -m 700 {remote_incoming}"
        jp_ssh(args.host, mkdir_cmd)
        dest_escaped = remote_incoming.replace("\\", "\\\\").replace('"', '\\"').replace("$", "\\$")
        for src in (archive, staging / "package.json", remote_script):
            src_escaped = str(src).replace("\\", "\\\\").replace('"', '\\"').replace("$", "\\$")
            # 远端目标路径无空格，不加引号；Tcl 引号会被 expect 保留成字面字符导致远端路径失效。
            spawn_line = (
                f"scp -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20 "
                f"\"{src_escaped}\" {DEFAULT_SSH_USER}@{args.host}:{dest_escaped}/"
            )
            run(["expect", "-c", _expect_body(spawn_line)])
        jp_ssh(
            args.host,
            f"python3 {shlex_quote(remote_incoming + '/quick_deploy_signal_remote.py')} {shlex_quote(remote_incoming)}",
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
