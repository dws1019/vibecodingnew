// 새 프로젝트는 이 배열에 항목을 하나 추가하면 된다.

export type Project = {
  title: string;
  description: string;
  tech: string[];
  link?: string; // 배포 URL
  repo?: string; // GitHub URL
};

export const projects: Project[] = [
  {
    title: "DemoBoard",
    description:
      "아이디·비밀번호로 가입하고 글과 댓글을 쓰는 게시판입니다. 검색, 페이지 나눔, 조회수, 본인 글만 수정·삭제 기능을 갖췄습니다.",
    tech: ["Next.js", "TypeScript", "shadcn/ui", "Neon PostgreSQL"],
  },
  {
    title: "DemoPort",
    description: "지금 보고 계신 개인 프로필 사이트입니다. 문구와 프로젝트를 데이터 파일로 관리합니다.",
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "shadcn/ui"],
    link: "https://demoport-nu.vercel.app",
    repo: "https://github.com/dws1019/vibecodingnew/tree/feature/demoport/DemoPort",
  },
];
