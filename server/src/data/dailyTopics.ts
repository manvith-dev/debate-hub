import type { DebateCategory } from "../models/debate.model.js";

interface DailyTopic {
  title: string;
  description: string;
  category: DebateCategory;
}

export const dailyTopics: DailyTopic[] = [
  {
    title: "Should college attendance be optional?",
    description:
      "Does mandatory attendance improve academic outcomes, or should students have greater control over how they learn?",
    category: "education",
  },
  {
    title: "Should AI-generated art be copyrightable?",
    description:
      "Should intellectual property protection extend to creative works produced using generative artificial intelligence?",
    category: "technology",
  },
  {
    title: "Should a four-day workweek become the standard?",
    description:
      "Would reducing the working week improve productivity and quality of life, or harm businesses and economic growth?",
    category: "economics",
  },
  {
    title: "Should social media require identity verification?",
    description:
      "Would mandatory identity verification reduce online abuse, or undermine privacy and freedom of expression?",
    category: "technology",
  },
  {
    title: "Are examinations an outdated evaluation method?",
    description:
      "Should traditional examinations remain the primary method of assessment, or be replaced by continuous evaluation?",
    category: "education",
  },
  {
    title: "Should private vehicles be restricted in major cities?",
    description:
      "Would restrictions reduce pollution and congestion, or unfairly limit personal mobility?",
    category: "environment",
  },
  {
    title: "Should voting be mandatory?",
    description:
      "Would compulsory voting strengthen democracy, or interfere with individual freedom?",
    category: "politics",
  },
  {
    title: "Should AI replace traditional classroom teachers?",
    description:
      "Can artificial intelligence deliver better educational outcomes, or is human interaction essential to learning?",
    category: "education",
  },
  {
    title: "Should space exploration receive more public funding?",
    description:
      "Do the scientific and technological benefits of space exploration justify its cost compared with other public priorities?",
    category: "science",
  },
  {
    title: "Should unpaid internships be banned?",
    description:
      "Do unpaid internships create valuable opportunities, or unfairly exploit students and early-career workers?",
    category: "economics",
  },
  {
    title: "Should smartphones be banned in classrooms?",
    description:
      "Do smartphones primarily distract students, or can they serve as valuable educational tools?",
    category: "education",
  },
  {
    title: "Should animal testing be completely banned?",
    description:
      "Can scientific research progress without animal experimentation, or does it remain necessary in some circumstances?",
    category: "ethics",
  },
  {
    title: "Should nuclear energy replace fossil fuels?",
    description:
      "Do the environmental and energy benefits of nuclear power outweigh its costs, risks and waste-management challenges?",
    category: "environment",
  },
  {
    title: "Should academic degrees matter less in recruitment?",
    description:
      "Should employers prioritise demonstrated skills and experience over formal educational qualifications?",
    category: "society",
  },
];
