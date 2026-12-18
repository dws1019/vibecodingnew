// 사이트에 표시되는 문구는 이 파일만 고치면 반영된다.

export const profile = {
  name: "서동욱",
  organization: "서울아산병원",
  team: "윤리경영팀",
  position: "대리",
  email: "crys666@nate.com",
  tagline: "윤리경영을 데이터와 코드로 다루는 감사인",
  intro:
    "업무점검과 윤리감사로 조직의 리스크를 찾고, 데이터와 자동화 도구로 그 과정을 더 빠르고 정확하게 만듭니다.",
  about: [
    "서울아산병원 윤리경영팀에서 부서 업무점검, 윤리감사, 제도 개선 컨설팅을 맡고 있습니다.",
    "현장 면담과 자료 대조로 사실관계를 확인하는 감사 업무에, 데이터 분석과 AI·웹 개발을 더해 반복 업무를 줄이고 판단 근거를 더 탄탄하게 만드는 일에 관심이 많습니다.",
  ],
  updatedAt: "2026-12-18",
} as const;

export type WorkItem = {
  title: string;
  description: string;
  icon: "clipboard-check" | "shield-check" | "lightbulb";
};

export const work: WorkItem[] = [
  {
    title: "업무점검",
    description: "부서별 업무 프로세스와 규정 준수 여부를 점검하고 개선점을 찾습니다.",
    icon: "clipboard-check",
  },
  {
    title: "윤리감사",
    description:
      "이해상충, 부당이득, 법인카드·시간외근무 등 윤리 리스크를 데이터 기반으로 감사합니다.",
    icon: "shield-check",
  },
  {
    title: "컨설팅",
    description: "점검·감사 결과를 바탕으로 부서의 제도·프로세스 개선을 지원합니다.",
    icon: "lightbulb",
  },
];

export const skills: { group: string; items: string[] }[] = [
  {
    group: "업무 역량",
    items: ["업무점검", "윤리감사", "리스크 분석", "데이터 분석", "보고서 작성", "면담·사실관계 확인"],
  },
  {
    group: "기술 역량",
    items: ["Next.js", "TypeScript", "PostgreSQL", "Tailwind CSS", "shadcn/ui", "AI 활용"],
  },
];
