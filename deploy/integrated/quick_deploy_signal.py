#!/usr/bin/env python3
"""Deploy the independent Japan signal module from a clean committed source tree.

SSH credentials stay in a local ignored 0600 file or an existing SSH key.
The remote workflow preserves MySQL/Redis and backs up online before schema changes.
Long commands rely on SSH keepalives rather than an elapsed-time cutoff.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import stat
import shlex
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
    # All published components must come from the same reviewed commit.
    dirty = run(["git", "status", "--porcelain"], cwd=repo, capture=True).strip()
    if dirty:
        raise SystemExit("工作区有未提交改动；请先整合提交后再发布")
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
        "databaseBackup": "before-pending-migrations",
        "isolatedTests": False,
    }
    (staging / "package.json").write_text(json.dumps(metadata, indent=2) + "\n")
    return archive, metadata


EXPECT_SCRIPT = r"""
set timeout -1
log_user 0
spawn -noecho {*}$argv
expect {
    -re {[Pp]assword:} {send -- "$env(TRADETOOLS_JAPAN_SSH_PASSWORD)\r"; exp_continue}
    eof
}
set outcome [wait]
if {[lindex $outcome 2] != 0} {exit 1}
exit [lindex $outcome 3]
"""


def ssh_auth(repo: Path, password_file: Path | None, ssh_key: Path | None) -> dict[str, str] | None:
    if ssh_key is not None:
        if not ssh_key.expanduser().is_file():
            raise SystemExit("SSH 私钥文件不存在")
        return None
    if password_file is None:
        raise SystemExit("请提供现有 SSH 私钥或忽略且权限为 0600 的密码文件")
    path = password_file.expanduser().resolve(strict=True)
    info = path.stat()
    if not stat.S_ISREG(info.st_mode) or stat.S_IMODE(info.st_mode) != 0o600 or info.st_uid != os.getuid():
        raise SystemExit("SSH 密码文件必须属于当前用户且权限为 0600")
    ignored = subprocess.run(["git", "check-ignore", "--quiet", str(path)], cwd=repo)
    if ignored.returncode != 0:
        raise SystemExit("SSH 密码文件必须位于仓库忽略目录，不能纳入源码")
    password = path.read_text().rstrip("\r\n")
    if not password or "\n" in password or "\r" in password:
        raise SystemExit("SSH 密码文件必须包含一行有效凭证")
    return dict(os.environ, TRADETOOLS_JAPAN_SSH_PASSWORD=password)


def transport(command: list[str], auth_env: dict[str, str] | None) -> None:
    # Capture authenticated output: neither a remote error nor an SSH prompt
    # should echo credentials. Remote logs/results remain available on the host.
    if auth_env is None:
        subprocess.run(command, check=True)
    else:
        with tempfile.NamedTemporaryFile("w", prefix="signal-ssh-", suffix=".exp") as script:
            script.write(EXPECT_SCRIPT)
            script.flush()
            subprocess.run(["expect", script.name, *command], env=auth_env, check=True)


def ssh_options(ssh_key: Path | None) -> list[str]:
    options = ["-o", "StrictHostKeyChecking=yes", "-o", "ConnectTimeout=20",
               "-o", "ServerAliveInterval=30", "-o", "ServerAliveCountMax=6"]
    if ssh_key is not None:
        options += ["-i", str(ssh_key.expanduser()), "-o", "IdentitiesOnly=yes", "-o", "BatchMode=yes"]
    return options


def jp_ssh(host: str, remote_command: str, ssh_key: Path | None, auth_env: dict[str, str] | None) -> None:
    transport(["ssh", *ssh_options(ssh_key), f"{DEFAULT_SSH_USER}@{host}", remote_command], auth_env)


def main() -> int:
    parser = argparse.ArgumentParser(description="发布日本独立信号模块；迁移前受限备份数据库")
    parser.add_argument("--host", default=DEFAULT_HOST)
    auth = parser.add_mutually_exclusive_group()
    auth.add_argument("--ssh-key", type=Path, help="使用已有 SSH 私钥")
    auth.add_argument("--ssh-password-file", type=Path, help="忽略目录内的 0600 单行密码文件")
    parser.add_argument("--dry-run", action="store_true", help="只生成归档，不连接服务器")
    args = parser.parse_args()

    repo = Path(__file__).resolve().parents[2]
    if args.host != DEFAULT_HOST:
        raise SystemExit("日本信号部署仅允许目标 8.216.45.0（日本服务器）")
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

        password_file = args.ssh_password_file or repo / ".integration-runtime/credentials/japan-ssh-password"
        auth_env = ssh_auth(repo, password_file, args.ssh_key)
        mkdir_cmd = f"mkdir -p -m 700 {shlex.quote(remote_incoming)}"
        jp_ssh(args.host, mkdir_cmd, args.ssh_key, auth_env)
        for src in (archive, staging / "package.json", remote_script):
            transport(["scp", *ssh_options(args.ssh_key), str(src),
                       f"{DEFAULT_SSH_USER}@{args.host}:{remote_incoming}/"], auth_env)
        jp_ssh(args.host,
               f"python3 {shlex.quote(remote_incoming + '/quick_deploy_signal_remote.py')} {shlex.quote(remote_incoming)}",
               args.ssh_key, auth_env)
        print(f"8.216.45.0（日本服务器）：部署命令完成，结果见 {remote_incoming}/quick-deploy-result.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
