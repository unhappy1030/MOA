# 로컬 미리보기 (push 없이 수정사항 보기)

작업은 Pi에서 하고, 화면은 내 PC 브라우저로 봅니다. Pi에서 `web/` 폴더를 간단한 서버로 띄우고, SSH 터널로 PC의 `localhost:5500`에 연결합니다.

> 로그인·DB는 배포 사이트와 같은 Supabase를 씁니다. 미리보기에서 쓴 글도 실제 데이터에 남아요.

## 1. Pi에서 서버 켜기

```bash
cd ~/repo/MOA/web
python3 -m http.server 5500 --bind 127.0.0.1
```

> 파일을 자주 고칠 때는 캐시를 끈 서버를 쓰세요. 브라우저가 옛 JS 파일을 그대로 쓰면 '화면을 불러오지 못했어요'가 뜰 수 있어요.
> ```bash
> python3 -c "import http.server as h
> class H(h.SimpleHTTPRequestHandler):
>     def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
> h.ThreadingHTTPServer(('127.0.0.1',5500),H).serve_forever()"
> ```

- 켜 둔 터미널은 닫지 않습니다. 끌 때는 `Ctrl+C`.
- 이미 켜져 있는지 확인: `curl -sI http://127.0.0.1:5500 | head -1` → `HTTP/1.0 200 OK`면 켜져 있음.
- `--bind 127.0.0.1`이라 같은 와이파이의 다른 기기에서는 접속되지 않고, SSH 터널로만 볼 수 있어요.

## 2. PC에서 터널 열기

### 방법 A. 터미널 (PowerShell, macOS 터미널)

PC에서 새 터미널을 열고:

```bash
ssh -N -L 5500:127.0.0.1:5500 unhappy1030@<Pi 주소>
```

- `-L 5500:127.0.0.1:5500` — PC의 5500번 포트를 Pi의 5500번 포트로 연결
- `-N` — 명령은 실행하지 않고 터널만 유지 (창이 멈춘 것처럼 보이는 게 정상)
- 끌 때는 `Ctrl+C`
- 이미 쓰는 SSH 접속 명령이 있으면 거기에 `-L 5500:127.0.0.1:5500`만 붙여도 됩니다.

#### SSH config에 적어 두기 (매번 `-L` 안 치기)

config 파일 위치

| PC | 파일 |
|---|---|
| Windows | `C:\Users\<내 이름>\.ssh\config` (Git Bash에서는 `~/.ssh/config`) |
| macOS·Linux | `~/.ssh/config` |

Git Bash나 터미널에서 `code ~/.ssh/config`로 열면 편해요. 파일 이름은 확장자 없이 `config`입니다.

**이미 `ssh rasp5`처럼 접속하는 항목이 있으면** 그 블록에 `LocalForward` 한 줄만 추가합니다.

```
Host rasp5
  HostName <원래 적혀 있던 값 그대로>
  User <원래 적혀 있던 값 그대로>
  LocalForward 5501 127.0.0.1:5500
```

- `LocalForward <PC 포트> 127.0.0.1:<Pi 포트>` — PC에서 5500을 이미 쓰고 있어서 PC 쪽은 5501로 했어요. 브라우저는 `localhost:5501`로 엽니다.
- 들여쓰기는 스페이스 2칸. `Host` 줄 아래에 있어야 그 항목에 적용돼요.
- 이제 평소처럼 `ssh rasp5`로 접속하면 터널이 같이 열립니다. 터널만 필요하면 `ssh -N rasp5`.
- `ssh rasp5` 창을 두 개 열면 두 번째 창에 `bind ... Address already in use` 경고가 뜨는데, 첫 창의 터널이 이미 열려 있다는 뜻이라 무시해도 됩니다.

**항목이 없으면** 새로 만듭니다.

```
Host rasp5
  HostName <Pi 주소, 예: 192.168.35.17>
  User unhappy1030
  LocalForward 5501 127.0.0.1:5500
```

### 방법 B. VS Code Remote-SSH

VS Code로 Pi에 접속해 작업 중이라면 따로 할 일이 거의 없어요.

1. 아래쪽 패널의 **포트(Ports)** 탭을 엽니다.
2. 서버를 켜면 5500이 자동으로 나타나요. 안 보이면 **포트 전달(Forward a Port)** → `5500` 입력.

## 3. 브라우저에서 보기

PC 브라우저에서 **http://localhost:5500** 을 엽니다.

파일을 고친 뒤 새로고침하면 바로 반영돼요. 예전 화면이 남아 있으면 강력 새로고침(`Ctrl+Shift+R`, 맥 `Cmd+Shift+R`)을 하세요.

## 막혔을 때

| 증상                                                | 확인할 것                                                                                                              |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `bind: Address already in use` (PC)                 | PC에서 5500을 이미 쓰는 프로그램(Live Server 등)이 있어요. `-L 5501:127.0.0.1:5500`으로 바꾸고 `localhost:5501`로 접속 |
| 브라우저에서 연결 거부                              | Pi 서버가 켜져 있는지(1번), 터널 터미널이 열려 있는지 확인                                                             |
| `channel ... open failed: connect failed` (터널 창) | Pi 서버가 꺼져 있어요. 1번을 다시 실행                                                                                 |
| 화면이 예전 그대로                                  | 강력 새로고침. 그래도 같으면 브라우저 개발자 도구(F12) → Network → **Disable cache** 체크                              |
