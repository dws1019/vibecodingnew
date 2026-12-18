# DemoPort

서동욱(서울아산병원 윤리경영팀)의 개인 프로필 사이트입니다. 요구사항은 [prd.md](prd.md)에 있습니다.

## 실행
```bash
npm install
npm run dev   # http://localhost:3001
npm run build # 배포용 빌드 (정적 페이지)
```

## 내용 고치기
- 이름·소개·주요 업무·역량: `src/data/profile.ts`
- 프로젝트 목록: `src/data/projects.ts` (배열에 항목 추가, `link`·`repo`를 넣으면 버튼이 나타남)
- 색상: `src/app/globals.css`의 `:root`(밝은 화면), `.dark`(어두운 화면)
