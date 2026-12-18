# DemoBoard

Next.js(App Router) + TypeScript + shadcn/ui로 만든 게시판 데모입니다.

## 기능
- 회원가입 / 로그인 / 로그아웃 (아이디 + 비밀번호만 사용)
  - 비밀번호는 bcrypt 해시로 저장, 로그인 상태는 httpOnly 쿠키 세션(7일)
- 게시판: 글 목록(검색, 10개씩 페이지), 글쓰기, 상세 보기(조회수), 수정·삭제(본인 글만)
- 댓글 작성 / 삭제(본인 댓글만)
- 모든 게시판 화면은 로그인이 필요합니다. 비로그인 시 로그인 화면으로 이동합니다.

## 데이터베이스 (Neon PostgreSQL)
데이터는 [Neon](https://neon.tech) PostgreSQL에 저장합니다.

1. `.env.example`을 복사해 `.env`를 만들고 `DATABASE_URL`에 Neon 접속 문자열을 넣습니다. (`.env`는 git에 올라가지 않습니다.)
2. 테이블을 만듭니다. 여러 번 실행해도 안전합니다.
   ```bash
   npm run db:setup
   ```

테이블: `users`, `sessions`, `posts`, `comments` (글을 지우면 댓글도 함께 삭제)

## 실행
```bash
npm install
npm run db:setup # 처음 한 번
npm run dev      # http://localhost:3000
```

## 폴더 구조
```
src/
  app/
    (auth)/login, (auth)/signup   로그인·회원가입 화면
    page.tsx                      글 목록
    posts/new                     글쓰기
    posts/[id]                    글 상세 + 댓글
    posts/[id]/edit               글 수정
    actions/auth.ts, posts.ts     서버 액션(가입·로그인, 글·댓글)
  components/                     화면 컴포넌트 (ui/ 는 shadcn/ui)
  lib/db.ts, auth.ts              Neon SQL 쿼리, 세션 처리
scripts/setup-db.mjs              테이블 생성 스크립트
```
