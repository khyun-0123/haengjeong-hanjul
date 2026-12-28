"""비밀값·금지 파일 검사. 값은 출력하지 않고 파일과 줄 번호만 알린다.
기본: 스테이징된 파일 / --all: 추적 파일(저장소가 없으면 폴더 전체) / --selfcheck"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BANNED = re.compile(r"(^|/)\.env(\..+)?$|\.(db|sqlite3?|pem|key)$", re.I)
SECRET = re.compile(
    r"gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-[\w-]{20,}|AKIA[0-9A-Z]{16}"
    r"|AIza[\w-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY|[A-Za-z]:[\\/]Users[\\/]\w+|/(?:home|Users)/\w+/"
)


def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True)


def main():
    if "--selfcheck" in sys.argv:
        ok = SECRET.search("ghp_" + "a" * 36) and BANNED.search("x/.env") and not SECRET.search("안녕하세요")
        print("자기 검사 통과" if ok else "자기 검사 실패")
        return 0 if ok else 1
    every = "--all" in sys.argv
    r = git("ls-files", "-z") if every else git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z")
    in_repo = r.returncode == 0
    if in_repo:
        names = [n for n in r.stdout.decode("utf-8").split("\0") if n]
    elif every:
        names = [p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file()]
    else:
        print("Git 저장소가 아닙니다. --all을 쓰세요.")
        return 1
    bad = 0
    for n in names:
        if BANNED.search(n):
            print(f"금지 파일: {n}")
            bad += 1
            continue
        if in_repo and not every:
            data = git("show", f":{n}").stdout
        else:
            path = ROOT / n
            data = path.read_bytes() if path.exists() else b""
        if b"\0" in data[:8000]:
            continue
        for i, line in enumerate(data.decode("utf-8", "replace").splitlines(), 1):
            if SECRET.search(line):
                print(f"비밀값 의심: {n}:{i}")
                bad += 1
    print(f"검사 {len(names)}개, 문제 {bad}건")
    return 1 if bad else 0


sys.exit(main())
