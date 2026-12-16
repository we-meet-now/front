# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
# front

## Windows 로컬 개발 환경

### 사전 준비

- Windows 10/11
- Node.js 22 LTS (22.12 이상 권장; Node.js 20은 20.19 이상)
- npm은 Node.js 설치에 포함됩니다.

### 설치 및 실행

PowerShell에서 프로젝트 폴더로 이동한 뒤 lockfile에 고정된 의존성을 설치합니다.

```powershell
cd front
node --version
npm --version
npm ci
```

앱의 서버 연동 기능을 사용하려면 프로젝트 루트에 `.env.local` 파일을 만들고, 팀에서 제공한 개발 환경 값을 설정하세요. 아래 변수는 모두 `src/api/config.ts`에서 읽습니다.

```dotenv
VITE_BASE_URL=<AI API 주소>
VITE_AUTH_URL=<인증 API 주소>
VITE_WS_URL=<WebSocket 주소>
VITE_CHAT_URL=<채팅 API 주소>
VITE_AI_URL=<AI 추천 API 주소>
VITE_KAKAO_JS_KEY=<카카오 JavaScript 키>
```

값은 실제 프로젝트 개발 환경에 맞는 것으로 대체해야 합니다. 이 저장소에는 서버 주소와 키가 포함되어 있지 않으므로 담당자에게 확인하세요. `.env.local`은 Git에서 제외되지만, 환경 변수 값이나 키를 저장소에 커밋하지 마세요. 카카오 지도 기능을 사용할 경우 카카오 콘솔의 허용 도메인에 `http://localhost:5173`도 등록해야 합니다.

개발 서버를 실행합니다.

```powershell
npm run dev
```

Windows 전용 환경변수를 사용하려면 프로젝트 루트에 `.env.windows`를 만들고 다음과 같이 실행합니다.
이 옵션을 사용하면 `.env`와 `.env.local` 등 다른 Vite 환경 파일은 읽지 않습니다.

```powershell
npm run dev -- --windows
npm run build -- --windows
```

`npm run dev --windows`와 `npm run build --windows`도 사용할 수 있지만, 최신 npm에서는 알 수 없는 옵션이라는 경고가 표시될 수 있습니다. 옵션을 생략하면 기존 Vite 환경 파일 로딩 방식이 유지됩니다. `.env.windows`는 Git에서 제외됩니다.

브라우저에서 [http://localhost:5173](http://localhost:5173)을 엽니다. 포트 5173은 고정되어 있어 이미 사용 중이면 기존 프로세스를 종료한 뒤 다시 실행하세요.

### 빌드 및 코드 검사

```powershell
npm run build
npm run lint
```

`npm run build`는 TypeScript 검사와 프로덕션 빌드를 수행합니다. `npm run lint`는 ESLint 검사를 수행합니다.

### 문제 해결

- `npm ci`에서 `EPERM` 또는 `Access is denied`가 발생하면 현재 Windows 계정에 프로젝트 폴더 쓰기 권한이 있는지 확인하세요. 쓰기 권한이 있는 사용자 폴더 아래로 저장소를 복사하거나 다시 clone한 후 재시도합니다.
- 브라우저 콘솔에 `환경변수 ...가 비어 있습니다`가 표시되면 `.env.local`의 값과 변수 이름을 확인하고 개발 서버를 재시작하세요.
- 포트 5173을 사용할 수 없다는 오류가 나면 해당 포트를 쓰는 프로세스를 종료한 후 다시 실행하세요.


### 백엔드 개발자 로컬(windows) 수행 가이드

#### .env.windows
```
VITE_BASE_URL={{.env참조}}
VITE_AUTH_URL=http://localhost:6112
VITE_WS_URL=http://localhost:6113/message/ws-chat
VITE_CHAT_URL=http://localhost:6113
VITE_AI_URL=http://localhost:7111

VITE_KAKAO_JS_KEY={{.env참조}}
```

```powershell
npm run dev -- --windows
npm run build -- --windows
```