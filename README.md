# 좀보이드 모드 런처

친구들과 Project Zomboid 모드를 같이 쓰기 위한 런처입니다. (Electron + React, Windows 대상)

- 모드팩(JSON) 불러오기 / 편집 / 저장
- 모드 설치 여부 확인, 스팀 워크숍 페이지 열기
- 게임 실행, 서버 직접 접속 (**실험적**)
- 호스트용: 모드팩을 서버 `.ini`에 반영, 서버 시작

> ⚠️ 아직 실제 좀보이드가 설치된 Windows에서 검증하지 못한 기능이 있습니다. 아래 [테스트 체크리스트](#테스트-체크리스트)를 따라 확인해 주세요.

## 설치 (친구들용)

1. [Releases](../../releases/latest)에서 `zomboid-launcher-x.y.z-setup.exe`를 받아 실행합니다.
2. 코드 서명이 없어서 **"Windows의 PC 보호"** 경고가 뜹니다. **추가 정보 → 실행**을 누르세요.
3. 이후 새 버전은 앱을 켤 때 자동으로 받아집니다.

## 모드팩 JSON 형식

```json
{
  "name": "우리 친구들 모드팩",
  "version": 1,
  "mods": [
    { "workshopId": "2392709985", "modIds": ["tsarslib"], "name": "표시용 이름" }
  ]
}
```

- `workshopId`: 워크숍 URL의 `id=` 숫자 (서버 `WorkshopItems=`에 들어감)
- `modIds`: 모드 ID 목록 (서버 `Mods=`에 들어감). 한 워크숍 아이템에 모드가 여러 개일 수 있습니다.
- 순서가 로드 순서입니다. 라이브러리 모드를 위에 두세요.
- 호스트가 이 파일을 https URL(예: GitHub raw)에 올리고, 친구들은 런처에 그 주소를 넣으면 됩니다. 앱의 **모드팩 편집기**로 만들고 저장할 수도 있습니다.

## 개발 / 테스트 실행

필요: Node.js 22 이상, Git

```bash
git clone https://github.com/neoguribot/zomboid-launcher.git
cd zomboid-launcher
npm install
npm run dev          # 개발 모드로 앱 실행 (코드 수정 시 자동 반영)
```

| 명령 | 설명 |
| --- | --- |
| `npm run typecheck` | 타입 검사 |
| `npm run build` | 타입 검사 + 번들 빌드 |
| `npm run build:unpack` | 설치 파일 없이 실행 가능한 폴더 생성 (`dist/win-unpacked`) |
| `npm run build:win` | Windows 설치 파일(`dist/*.exe`) 생성 |

설치 파일 동작까지 보려면 `npm run build:win`으로 만든 `.exe`를 설치해 실행하세요. 자동 업데이트는 설치된(패키징된) 앱에서만 동작하며 `npm run dev`에서는 꺼져 있습니다.

## 테스트 체크리스트

좀보이드가 설치된 Windows PC에서 확인합니다.

- [ ] **경로 탐지**: 앱을 켜면 "게임 폴더: ..."가 표시된다 (스팀 라이브러리가 다른 드라이브여도)
- [ ] **모드팩 불러오기**: 모드팩 URL(또는 `modpack.example.json`을 올린 주소)을 넣고 불러오면 목록이 뜬다
- [ ] **설치 여부**: 구독한 모드는 "설치됨", 아닌 모드는 "미설치"로 보이고 **스팀에서 구독** 버튼이 워크숍 페이지를 연다
- [ ] **편집기**: 워크숍 URL을 추가하면 이름이 채워진다. 구독/설치된 모드는 Mod ID도 자동으로 채워지는지 확인 (B41/B42 폴더 구조)
- [ ] **폴더에서 추가**: 편집기의 "폴더에서 추가"로 `workshop/content/108600` 또는 숫자 이름의 모드 폴더 하나를 고르면 이름과 Mod ID가 채워진다
- [ ] **JSON 저장/열기**: 저장한 파일을 다시 열면 같은 내용이다
- [ ] **게임 실행**: "좀보이드 실행"이 스팀으로 게임을 띄운다
- [ ] **서버 직접 접속 (실험적)**: 서버 IP/포트(/비밀번호)를 넣고 접속했을 때 바로 접속되는가? 안 되면 클립보드에 복사된 주소로 수동 접속. **결과(됨/안 됨, 게임 빌드)를 알려 주세요.** 시작 인자 `+connect`/`+password`의 동작은 문서로만 확인했고 직접 검증하지 못했습니다.
- [ ] **서버 반영 (호스트)**: 게임에서 호스트로 서버를 한 번 만든 뒤 "모드팩을 서버에 반영"을 누르면 `%USERPROFILE%\Zomboid\Server\<이름>.ini`의 `Mods=`, `WorkshopItems=` 두 줄만 바뀐다 (다른 설정 유지)
- [ ] **서버 시작**: "서버 시작"이 `StartServer64.bat`을 별도 콘솔로 띄운다
- [ ] **자동 업데이트**: 설치한 구버전 앱이 새 릴리스를 감지해 업데이트한다

## 릴리스 방법

```bash
# package.json 의 version 을 올린 뒤
git commit -am "v1.0.1"
git tag v1.0.1
git push origin main v1.0.1
```

태그를 푸시하면 GitHub Actions(`.github/workflows/release.yml`)가 Windows에서 빌드해 Release에 설치 파일과 `latest.yml`을 올립니다. 태그 없이 Actions 탭에서 수동 실행하면 릴리스 없이 설치 파일만 아티팩트로 남습니다.
