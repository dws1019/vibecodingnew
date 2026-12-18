# DemoBoard

Next.js(App Router) + TypeScript + shadcn/ui로 만든 게시판 데모입니다.

## 기능
- 회원가입 / 로그인 / 로그아웃 (아이디 + 비밀번호만 사용)
  - 비밀번호는 bcrypt 해시로 저장, 로그인 상태는 httpOnly 쿠키 세션(7일)
- 게시판: 글 목록(검색, 10개씩 페이지), 글쓰기, 상세 보기(조회수), 수정·삭제(본인 글만)
- 댓글 작성 / 삭제(본인 댓글만)
- 모든 게시판 화면은 로그인이 필요합니다. 비로그인 시 로그인 화면으로 이동합니다.

## 실행
```bash
npm install
npm run dev      # http://localhost:3000
```

## 데이터
별도 DB 없이 `data/db.json` 파일에 저장합니다(처음 가입할 때 자동 생성, git에는 올라가지 않음).
초기화하려면 서버를 끄고 `data/db.json`을 지우면 됩니다.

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
  lib/db.ts, auth.ts              파일 저장소, 세션 처리
```
